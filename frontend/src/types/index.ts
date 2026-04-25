export type SessionStatus = "uploaded" | "transcribing" | "analyzing" | "completed" | "failed";
export type Sentiment = "positive" | "neutral" | "negative";

export interface Segment {
  id: number;
  start_seconds: number;
  end_seconds: number;
  speaker_label: string;
  text: string;
  sentiment: Sentiment;
  sentiment_score: number;
  word_count: number;
}

export interface SessionSummary {
  id: number;
  original_filename: string;
  file_size_bytes: number;
  duration_seconds: number | null;
  status: SessionStatus;
  language: string | null;
  num_speakers: number;
  overall_sentiment: Sentiment | null;
  diarization_method: string;
  created_at: string;
  completed_at: string | null;
}

export interface SessionDetail extends SessionSummary {
  transcript_plain: string | null;
  summary: string | null;
  action_items: string[];
  decisions: string[];
  topics: string[];
  follow_up_email: string | null;
  error_message: string | null;
  segments: Segment[];
}
