import json
import logging

import httpx

from app.config import settings
from app.services.diarization import DiarizedSegment

logger = logging.getLogger(__name__)

PROMPT = """\
Classify the sentiment of this speech segment as positive, neutral, or negative.
Return JSON only: {{"sentiment": "positive"|"neutral"|"negative", "score": 0.0-1.0}}
where score is confidence (0.5 = neutral, 1.0 = strongly positive/negative).

Text: {text}"""


async def score_segments(segments: list[DiarizedSegment]) -> list[tuple[str, float]]:
    results: list[tuple[str, float]] = []

    async with httpx.AsyncClient(timeout=60.0) as client:
        for i in range(0, len(segments), 5):
            batch = segments[i : i + 5]
            for seg in batch:
                if len(seg.text.split()) < 3:
                    results.append(("neutral", 0.5))
                    continue
                prompt = PROMPT.format(text=seg.text[:300])
                try:
                    r = await client.post(
                        f"{settings.ollama_base_url}/api/generate",
                        json={"model": settings.ollama_model, "prompt": prompt, "stream": False},
                    )
                    r.raise_for_status()
                    raw = r.json().get("response", "").strip()
                    if raw.startswith("```"):
                        raw = raw.split("```")[1].lstrip("json").strip()
                    data = json.loads(raw)
                    sentiment = data.get("sentiment", "neutral")
                    score = float(data.get("score", 0.5))
                    if sentiment not in ("positive", "neutral", "negative"):
                        sentiment = "neutral"
                    results.append((sentiment, max(0.0, min(1.0, score))))
                except Exception as e:
                    logger.warning("Sentiment scoring failed for segment: %s", e)
                    results.append(("neutral", 0.5))

    return results
