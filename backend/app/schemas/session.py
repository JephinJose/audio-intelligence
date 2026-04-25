from datetime import datetime

from pydantic import BaseModel


class SegmentSchema(BaseModel):
    id: int
    start_seconds: float
    end_seconds: float
    speaker_label: str
    text: str
    sentiment: str
    sentiment_score: float
    word_count: int

    model_config = {"from_attributes": True}


class SessionSummary(BaseModel):
    id: int
    original_filename: str
    file_size_bytes: int
    duration_seconds: float | None
    status: str
    language: str | None
    num_speakers: int
    overall_sentiment: str | None
    diarization_method: str
    created_at: datetime
    completed_at: datetime | None

    model_config = {"from_attributes": True}


class SessionDetail(SessionSummary):
    transcript_plain: str | None
    summary: str | None
    action_items: list[str]
    decisions: list[str]
    topics: list[str]
    follow_up_email: str | None
    error_message: str | None
    segments: list[SegmentSchema]

    model_config = {"from_attributes": True}
