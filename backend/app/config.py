from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite+aiosqlite:///./audio.db"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2"
    upload_dir: str = "./uploads"
    whisper_model: str = "base"
    hf_token: str = ""  # HuggingFace token for pyannote diarization (optional)
    cors_origins: list[str] = ["http://localhost:3003", "http://localhost:5173"]
    log_level: str = "INFO"


settings = Settings()
