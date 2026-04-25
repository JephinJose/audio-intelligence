import logging
import os
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import settings
from app.database import get_db
from app.models.session import AudioSession, Segment, SessionStatus
from app.schemas.session import SessionDetail, SessionSummary

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/sessions", tags=["sessions"])

SUPPORTED_EXTS = {"mp3", "wav", "m4a", "ogg", "flac", "webm", "mp4"}


async def process_audio(session_id: int) -> None:
    from app.database import AsyncSessionLocal
    from app.services.analysis import analyze_meeting
    from app.services.diarization import diarize
    from app.services.sentiment import score_segments
    from app.services.transcription import transcribe

    async with AsyncSessionLocal() as db:
        session = await db.get(AudioSession, session_id)
        if not session:
            return

        audio_path = os.path.join(settings.upload_dir, session.filename)

        try:
            session.status = SessionStatus.transcribing
            await db.commit()

            segs, language, duration = transcribe(audio_path)
            session.language = language
            session.duration_seconds = duration
            await db.commit()

            diarized, num_speakers, method = diarize(audio_path, segs)
            session.num_speakers = num_speakers
            session.diarization_method = method
            await db.commit()

            sentiments = await score_segments(diarized)

            for seg, (sentiment, score) in zip(diarized, sentiments):
                db.add(Segment(
                    session_id=session_id,
                    start_seconds=seg.start,
                    end_seconds=seg.end,
                    speaker_label=seg.speaker,
                    text=seg.text,
                    sentiment=sentiment,
                    sentiment_score=score,
                    word_count=len(seg.text.split()),
                ))
            await db.commit()

            session.status = SessionStatus.analyzing
            await db.commit()

            transcript_plain = " ".join(s.text for s in diarized)
            session.transcript_plain = transcript_plain

            analysis = await analyze_meeting(transcript_plain)
            session.summary = analysis["summary"]
            session.action_items = analysis["action_items"]
            session.decisions = analysis["decisions"]
            session.topics = analysis["topics"]
            session.overall_sentiment = analysis["overall_sentiment"]
            session.follow_up_email = analysis["follow_up_email"]
            session.status = SessionStatus.completed
            session.completed_at = datetime.now(timezone.utc)

        except Exception as e:
            logger.exception("Processing failed for session %d", session_id)
            session.status = SessionStatus.failed
            session.error_message = str(e)
            try:
                os.unlink(audio_path)
            except OSError:
                pass

        await db.commit()


@router.post("/upload", response_model=SessionSummary, status_code=201)
async def upload(
    file: UploadFile = File(...),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db),
):
    ext = (file.filename or "").rsplit(".", 1)[-1].lower()
    if ext not in SUPPORTED_EXTS:
        raise HTTPException(400, f"Unsupported format '{ext}'. Supported: {SUPPORTED_EXTS}")

    os.makedirs(settings.upload_dir, exist_ok=True)
    stored_name = f"{uuid.uuid4()}.{ext}"
    dest = os.path.join(settings.upload_dir, stored_name)

    content = await file.read()
    with open(dest, "wb") as f:
        f.write(content)

    session = AudioSession(
        filename=stored_name,
        original_filename=file.filename or stored_name,
        file_size_bytes=len(content),
        status=SessionStatus.uploaded,
        whisper_model=settings.whisper_model,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)

    background_tasks.add_task(process_audio, session.id)
    return session


@router.get("", response_model=list[SessionSummary])
async def list_sessions(
    limit: int = 50, offset: int = 0, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(AudioSession).order_by(AudioSession.created_at.desc()).limit(limit).offset(offset)
    )
    return result.scalars().all()


@router.get("/{session_id}", response_model=SessionDetail)
async def get_session(session_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(AudioSession)
        .options(selectinload(AudioSession.segments))
        .where(AudioSession.id == session_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(404, f"Session {session_id} not found")
    return session


@router.get("/{session_id}/transcript")
async def get_transcript(session_id: int, db: AsyncSession = Depends(get_db)):
    session = await db.get(AudioSession, session_id)
    if not session:
        raise HTTPException(404, "Session not found")
    return {"session_id": session_id, "transcript": session.transcript_plain or ""}


@router.get("/{session_id}/email")
async def get_email(session_id: int, db: AsyncSession = Depends(get_db)):
    session = await db.get(AudioSession, session_id)
    if not session:
        raise HTTPException(404, "Session not found")
    if not session.follow_up_email:
        raise HTTPException(404, "Follow-up email not yet generated")
    return {"session_id": session_id, "email": session.follow_up_email}


@router.delete("/{session_id}", status_code=204)
async def delete_session(session_id: int, db: AsyncSession = Depends(get_db)):
    session = await db.get(AudioSession, session_id)
    if not session:
        raise HTTPException(404, "Session not found")
    audio_path = os.path.join(settings.upload_dir, session.filename)
    try:
        os.unlink(audio_path)
    except OSError:
        pass
    await db.delete(session)
    await db.commit()
