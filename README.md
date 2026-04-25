# Audio Intelligence

![Dashboard](screenshots/dashboard.png)

A local platform for deep audio analysis. Upload a meeting recording or any audio file and get back a full transcript with speaker attribution, sentiment scores per utterance, a meeting summary, action items, and a topic breakdown — all powered by Whisper and a local LLM via Ollama.

No audio leaves your machine.

## What it produces

For each audio file you upload:
- **Transcript** — word-accurate, time-stamped, speaker-labeled
- **Speaker diarization** — identifies who spoke when (uses pyannote if you have an HF token, falls back to estimated alternating speakers)
- **Sentiment analysis** — positive / neutral / negative score for each spoken segment
- **Meeting summary** — concise paragraph written by the LLM
- **Action items** — extracted list of tasks and owners
- **Topics** — key themes discussed

## Prerequisites

- Docker and Docker Compose
- [Ollama](https://ollama.com) running on the host

```bash
ollama pull llama3.2
ollama serve
```

The Whisper `base` model is downloaded automatically on first use.

For accurate speaker diarization (optional): get a [Hugging Face token](https://huggingface.co/settings/tokens), accept the pyannote model license at `pyannote/speaker-diarization-3.1`, then set `HF_TOKEN` in `docker-compose.yml`.

## Getting started

```bash
docker-compose up --build
```

- Dashboard: `http://localhost:3003`
- API: `http://localhost:8003`
- API docs: `http://localhost:8003/docs`

## Usage

### Upload an audio file

```bash
curl -X POST http://localhost:8003/sessions \
  -F "file=@standup.mp3"
```

Processing happens in the background. Poll `/sessions/{id}` until `status` is `completed`.

### Get results

```bash
curl http://localhost:8003/sessions/{id}
```

The response includes the full transcript with per-segment speaker labels and sentiment, plus the LLM-generated summary, action items, and topics.

### List all sessions

```bash
curl http://localhost:8003/sessions
```

## Supported audio formats

`mp3`, `wav`, `m4a`, `ogg`, `flac`, `webm`, `mp4`

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/sessions` | Upload audio and start analysis |
| `GET` | `/sessions` | List all sessions |
| `GET` | `/sessions/{id}` | Get session details and analysis results |
| `DELETE` | `/sessions/{id}` | Delete a session and its audio file |
| `GET` | `/health` | Server, Ollama, and Whisper status |

## Configuration

Edit `docker-compose.yml` to change:

| Variable | Default | Description |
|----------|---------|-------------|
| `OLLAMA_MODEL` | `llama3.2` | LLM used for summarization and analysis |
| `WHISPER_MODEL` | `base` | Whisper model size (`tiny`, `base`, `small`, `medium`, `large`) |
| `HF_TOKEN` | — | Hugging Face token for speaker diarization |

Larger Whisper models give better accuracy but are slower. `base` is a good starting point for most recordings.
