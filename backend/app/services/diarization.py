import logging
from dataclasses import dataclass

from app.config import settings
from app.services.transcription import TranscriptSegment

logger = logging.getLogger(__name__)


@dataclass
class DiarizedSegment:
    start: float
    end: float
    text: str
    speaker: str


def _assign_by_time_overlap(
    transcript_segs: list[TranscriptSegment],
    diarization_turns: list[tuple[float, float, str]],  # (start, end, speaker)
) -> list[DiarizedSegment]:
    result = []
    for seg in transcript_segs:
        best_speaker = "Speaker 1"
        best_overlap = 0.0
        for d_start, d_end, speaker in diarization_turns:
            overlap = max(0.0, min(seg.end, d_end) - max(seg.start, d_start))
            if overlap > best_overlap:
                best_overlap = overlap
                best_speaker = speaker
        result.append(DiarizedSegment(start=seg.start, end=seg.end, text=seg.text, speaker=best_speaker))
    return result


def _estimated_diarization(segments: list[TranscriptSegment]) -> tuple[list[DiarizedSegment], int, str]:
    result = []
    speaker_idx = 0
    block_start = 0.0
    block_duration = 30.0

    for seg in segments:
        if seg.start >= block_start + block_duration:
            speaker_idx = (speaker_idx + 1) % 2
            block_start = seg.start
        label = f"Speaker {speaker_idx + 1}"
        result.append(DiarizedSegment(start=seg.start, end=seg.end, text=seg.text, speaker=label))

    num_speakers = len({s.speaker for s in result})
    return result, num_speakers, "estimated"


def diarize(audio_path: str, segments: list[TranscriptSegment]) -> tuple[list[DiarizedSegment], int, str]:
    if not settings.hf_token:
        logger.warning("HF_TOKEN not set — using estimated diarization (alternating speakers every 30s)")
        return _estimated_diarization(segments)

    try:
        from pyannote.audio import Pipeline
        import torch

        logger.info("Loading pyannote diarization pipeline…")
        pipeline = Pipeline.from_pretrained(
            "pyannote/speaker-diarization-3.1",
            use_auth_token=settings.hf_token,
        )
        diarization = pipeline(audio_path)

        turns: list[tuple[float, float, str]] = []
        speaker_map: dict[str, str] = {}
        counter = 1
        for turn, _, speaker in diarization.itertracks(yield_label=True):
            if speaker not in speaker_map:
                speaker_map[speaker] = f"Speaker {counter}"
                counter += 1
            turns.append((turn.start, turn.end, speaker_map[speaker]))

        diarized = _assign_by_time_overlap(segments, turns)
        num_speakers = len(speaker_map)
        logger.info("Pyannote diarization: %d speakers detected", num_speakers)
        return diarized, num_speakers, "pyannote"

    except Exception as e:
        logger.warning("Pyannote diarization failed (%s) — falling back to estimated", e)
        return _estimated_diarization(segments)
