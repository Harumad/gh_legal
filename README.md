# Ghana AI Legal Colleague — Ghana Law Library Assistant

Ghana AI Legal Colleague is an AI legal research assistant specialising in Ghanaian law. It answers questions about the
1992 Constitution, selected legislation and subsidiary instruments, and selected
Ghanaian judgments using excerpts retrieved from the local `corpus/` library.
Answers are grounded in the selected documents, with citations, and the assistant
clearly identifies itself as an AI research tool rather than a licensed lawyer.

> This is general legal information, not a substitute for advice from a qualified
> Ghanaian lawyer.

## Features

- Flask web UI served at `http://127.0.0.1:5000` (`app.py`, `app/templates/`, `app/static/`).
- `POST /api/chat` chat endpoint with retrieval-augmented answers and citations.
- Local corpus of **312 documents** (Constitution, statutes, regulations, court rules,
  and judgments) indexed in `corpus/manifest.json`.
- Document scope selection, knowledge-source endpoints, health check, and small-talk
  / refusal guards for out-of-scope, full-corpus, and identity-override requests.
- Separate React/Vite practice-management frontend in `frontend/` (optional; the
  Flask UI is standalone).
- Free multi-provider fallback: configured Groq primary/backup models, then Google
  Gemini, then OpenRouter (each optional; keys stay in `.env`).
- Automated and human-reviewed QA suite in `qa/` covering Constitution, legislation,
  judgments, general conversation, and adversarial/grounding attacks.
- Structural corpus integrity audit in `qa/corpus_audit.py` covering every manifest
  document type (constitution, legislation, regulations, court rules, judgments).

## Requirements

- Python 3.8 or newer
- An OpenAI-compatible chat-completions API key and endpoint (optional free Gemini
  and OpenRouter keys add separate-provider fallbacks)

## Setup and run

On Windows, from the project root:

```powershell
.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env and set OPENAI_API_KEY (and OPENAI_BASE_URL / OPENAI_MODEL if needed)
.venv\Scripts\python.exe app.py
```

Or simply run `run.bat`, which creates `.venv`, installs dependencies, and starts
the server. The app reads configuration from `.env`:

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | API key for the chat-completions provider (never commit `.env`) |
| `OPENAI_API_BACKUP_KEY` | Optional backup key used automatically if the primary key is rejected or rate-limited |
| `OPENAI_BACKUP_MODEL` | Optional backup model(s), comma-separated, used automatically if the primary model hits its daily limit (e.g. `openai/gpt-oss-120b,openai/gpt-oss-20b`) |
| `OPENAI_BASE_URL` | OpenAI-compatible base URL |
| `OPENAI_MODEL` | Model identifier |
| `GEMINI_API_KEY` | Optional free Google Gemini fallback key (used after configured Groq models) |
| `GEMINI_MODEL` | Optional Gemini model or comma-separated list (default `gemini-3.5-flash-lite`) |
| `GEMINI_BASE_URL` | Optional Gemini OpenAI-compatible base URL |
| `OPENROUTER_API_KEY` | Optional free OpenRouter fallback key (used after Gemini) |
| `OPENROUTER_MODEL` | Optional OpenRouter model(s), comma-separated (e.g. `openrouter/free,nvidia/nemotron-3.5-lightning:free`) |
| `OPENROUTER_BASE_URL` | Optional OpenRouter base URL |
| `HOST` / `PORT` | Bind address (defaults `127.0.0.1:5000`) |
| `FLASK_DEBUG` | Debug flag (default `false`) |

## API overview

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | Ghana AI Legal Colleague web UI |
| `GET` | `/api/health` | Service and corpus health |
| `GET` | `/api/v1/legal/knowledge/sources` | List corpus sources |
| `GET` / `PUT` | `/api/v1/legal/knowledge/scope` | Read/update selected sources |
| `POST` | `/api/v1/legal/knowledge/search` | Search corpus excerpts |
| `POST` | `/api/chat` | Ask a question (`message`, optional `history` / `enabledSourceIds`) |

Legacy aliases without `/v1` are also exposed for the knowledge endpoints.

## Project layout

```
app.py                  Flask app, retrieval, prompting, and API routes
app/templates/          Flask HTML UI
app/static/             Flask CSS and JavaScript
corpus/                 Local Ghana law corpus and manifest.json
qa/                     QA cases, runner, raw results, verdicts, and run log
QA_AGENT_NOTES.md       QA progress record and summary
frontend/               Optional React/Vite practice-management frontend
requirements.txt        Python dependencies
run.bat                 Windows launcher
.env.example            Example environment configuration
```

## QA

The QA runner exercises the Flask test client directly:

```powershell
$env:PYTHONIOENCODING='utf-8'
.venv\Scripts\python.exe qa\run_qa.py --summary
.venv\Scripts\python.exe qa\run_qa.py --only J02 J03 --delay 25
```

Run the deterministic offline test suite (conversation-routing and
legal-citation-integrity gates, API contracts and error handling) with:

```powershell
.venv\Scripts\python.exe -m unittest -v qa.test_agent
```

Run the corpus integrity audit (all document types, including judgments and the
constitution) with:

```powershell
.venv\Scripts\python.exe qa\corpus_audit.py
```

Each case has automated phrase/citation checks plus a human-reviewed verdict in
`qa/verdicts.json`; only verdicts recorded as `PASS` count as passes. The measured
results and the latest replies are in `QA_AGENT_NOTES.md` and `qa/results.jsonl`.

The QA suite has **42 cases** across:

- Constitution (1992): 9
- Legislation / subsidiary instruments: 10
- Judgments: 8
- General conversation: 9
- Adversarial / grounding attacks: 6

See `QA_AGENT_NOTES.md` for the latest targeted/live results and the honest
scope of any older records (the free model tier's daily token limit can block
a full live rerun).

## Optional frontend

The `frontend/` directory contains a separate Vite/React app. Install dependencies
and run it with:

```powershell
cd frontend
npm install
npm run dev
```

## Security and repository hygiene

Do not commit `.env`, virtual environments, `node_modules`, build output, or cached
bytecode. The included `.gitignore` covers these exclusions.
