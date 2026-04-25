import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.routers import sessions

logging.basicConfig(
    level=getattr(logging, settings.log_level),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    import os
    os.makedirs(settings.upload_dir, exist_ok=True)
    logger.info("Initialising database…")
    await init_db()
    logger.info("Ready. Upload dir: %s | Whisper model: %s", settings.upload_dir, settings.whisper_model)
    yield


app = FastAPI(
    title="Audio Intelligence API",
    description="Transcription, diarization, sentiment analysis, and meeting intelligence",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(sessions.router)


@app.get("/health")
async def health():
    import httpx
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            r = await client.get(f"{settings.ollama_base_url}/api/tags")
            ollama_ok = r.status_code == 200
    except Exception:
        ollama_ok = False

    return {
        "status": "ok",
        "ollama": "reachable" if ollama_ok else "unreachable",
        "whisper_model": settings.whisper_model,
        "diarization": "pyannote" if settings.hf_token else "estimated (set HF_TOKEN for speaker diarization)",
    }
