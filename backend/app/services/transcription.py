import logging
import os
from dataclasses import dataclass

from app.config import settings

logger = logging.getLogger(__name__)


@dataclass
class TranscriptSegment:
    start: float
    end: float
    text: str


def transcribe(audio_path: str) -> tuple[list[TranscriptSegment], str, float]:
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        raise RuntimeError("faster-whisper not installed. Run: pip install faster-whisper")

    logger.info("Loading Whisper model '%s'…", settings.whisper_model)
    model = WhisperModel(settings.whisper_model, device="cpu", compute_type="int8")

    segments_iter, info = model.transcribe(audio_path, beam_size=5, vad_filter=True)

    segments: list[TranscriptSegment] = []
    for seg in segments_iter:
        segments.append(TranscriptSegment(start=seg.start, end=seg.end, text=seg.text.strip()))

    duration = info.duration
    language = info.language
    logger.info("Transcription complete: %d segments, lang=%s, duration=%.1fs", len(segments), language, duration)
    return segments, language, duration
