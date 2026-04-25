import json
import logging

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


async def _ollama(prompt: str, client: httpx.AsyncClient) -> str:
    try:
        r = await client.post(
            f"{settings.ollama_base_url}/api/generate",
            json={"model": settings.ollama_model, "prompt": prompt, "stream": False},
        )
        r.raise_for_status()
        raw = r.json().get("response", "").strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1].lstrip("json").strip()
        return raw
    except Exception as e:
        logger.warning("Ollama call failed: %s", e)
        return ""


async def analyze_meeting(transcript: str) -> dict:
    short = transcript[:8000]

    async with httpx.AsyncClient(timeout=120.0) as client:
        summary_raw = await _ollama(
            f"Summarize this meeting transcript in 3-5 sentences. Be concise and factual.\n\nTranscript:\n{short}\n\nSummary:",
            client,
        )

        items_raw = await _ollama(
            f'Extract all action items from this transcript. Return JSON: {{"action_items": ["item1", "item2"]}}\n\nTranscript:\n{short}',
            client,
        )

        decisions_raw = await _ollama(
            f'Extract all decisions made in this meeting. Return JSON: {{"decisions": ["decision1"]}}\n\nTranscript:\n{short}',
            client,
        )

        topics_raw = await _ollama(
            f'List the main topics discussed. Return JSON: {{"topics": ["topic1", "topic2"]}}\n\nTranscript:\n{short}',
            client,
        )

        sentiment_raw = await _ollama(
            f'What is the overall sentiment of this meeting? Return JSON: {{"sentiment": "positive"|"neutral"|"negative"|"mixed"}}\n\nTranscript:\n{short}',
            client,
        )

        email_raw = await _ollama(
            f"Write a professional follow-up email summarizing this meeting. Include: subject line, greeting, key points, action items, and closing.\n\nTranscript:\n{short}\n\nEmail:",
            client,
        )

    def parse_list(raw: str, key: str) -> list[str]:
        try:
            data = json.loads(raw)
            return [str(x) for x in data.get(key, [])]
        except Exception:
            return []

    def parse_str(raw: str, key: str, fallback: str = "neutral") -> str:
        try:
            data = json.loads(raw)
            return str(data.get(key, fallback))
        except Exception:
            return fallback

    return {
        "summary": summary_raw or "Summary not available.",
        "action_items": parse_list(items_raw, "action_items"),
        "decisions": parse_list(decisions_raw, "decisions"),
        "topics": parse_list(topics_raw, "topics"),
        "overall_sentiment": parse_str(sentiment_raw, "sentiment", "neutral"),
        "follow_up_email": email_raw or "Email not available.",
    }
