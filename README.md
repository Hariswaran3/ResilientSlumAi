# ResilientSlum AI

An AI platform that analyses **uploaded drone images** of informal settlements and generates urban planning recommendations. No GIS maps, no satellite layers, no pre-existing settlement data required — every insight is derived from the imagery you upload.

> **Build status: all 6 phases complete**, plus post-launch fixes and real training pipelines for the deep-learning-optional components. See [Roadmap](#roadmap) for what shipped in each phase, and [Known constraints](#known-constraints-stated-plainly) for what's genuinely working vs. interface-ready pending external resources (GPU, trained weights, API keys).

---

## Agents

| Agent | Responsibility | Core techniques |
|---|---|---|
| **1 — Spatial Vision** | Detects houses, roads, drainage, water, vegetation, garbage, flood areas, damage from drone images | OpenCV (Canny edges, HSV masking, morphology, contour + NMS); optional YOLOv11 + SAM2 backend |
| **2 — Community Voice** | Ingests text/CSV survey input; extracts sentiment, language, and prioritized issues | VADER sentiment, langdetect, keyword-rule issue extraction, LangGraph pipeline |
| **3 — Climate Risk** | Estimates flood and heat risk from live weather + image segmentation | Open-Meteo API, HSV flood segmentation, NWS heat-index bands; optional FloodNet-trained U-Net |
| **4 — Urban Planning** | Synthesizes the other three agents' outputs into a prioritized, budgeted plan | Deterministic rule engine; optional LLM narrative layer (Anthropic or Groq) |

Every "optional" component above has a **real, complete code path** that activates automatically once its prerequisite (GPU + trained weights, or an LLM API key) is available — see [Known constraints](#known-constraints-stated-plainly).

---

## Project structure

```
resilientslum-ai/
├── backend/
│   ├── app/
│   │   ├── core/          # config, database session, security (JWT/bcrypt), RBAC deps
│   │   ├── models/         # SQLAlchemy ORM models
│   │   ├── schemas/        # Pydantic request/response schemas
│   │   ├── routers/        # FastAPI route handlers (auth, projects, vision, climate, planning, community, reports)
│   │   ├── services/       # business logic: auth, vision (Agent 1), climate (Agent 3), planning (Agent 4), community (Agent 2), reports
│   │   ├── ml/              # dataset.py, transforms.py, dataloader.py, inference.py — detection + segmentation backends
│   │   ├── agents/          # llm_client.py (provider-agnostic Anthropic/Groq), voice_graph.py (LangGraph pipeline)
│   │   └── scripts/         # seed.py
│   ├── alembic/             # migrations
│   ├── tests/                # pytest suite (39 tests) + tests/fixtures/
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/              # typed API client + endpoint functions
│   │   ├── components/       # AppLayout, DetectionViewer, FloatingChat, charts/
│   │   ├── pages/             # Login, Register, Dashboard, Projects, ProjectDetail
│   │   └── context/           # AuthContext
│   └── Dockerfile
├── training_notebooks/       # Colab notebooks: real training pipelines for Agent 1 & 3 deep-learning backends
├── docker-compose.yml
├── .github/workflows/         # CI (backend tests against real Postgres/Redis)
└── README.md
```

---

## Tech stack

| Layer | Technology |
|---|---|
| **Backend** | FastAPI, SQLAlchemy + Alembic, PostgreSQL, OpenCV / NumPy, LangGraph, reportlab |
| **Frontend** | React 19 + Vite, TypeScript, Tailwind CSS v4, Chart.js, Framer Motion |
| **Auth** | JWT (access + rotating refresh tokens), RBAC across 5 roles |
| **AI / LLM** | Anthropic or Groq (provider-agnostic, swap via `.env`), VADER, langdetect |
| **Infra** | Docker Compose, GitHub Actions CI, Celery + Redis (task scaffold) |

---

## Quick start — backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
```

Edit `.env`:
- Set a real `SECRET_KEY` (generate one: `python -c "import secrets; print(secrets.token_urlsafe(64))"`)
- For local dev without Postgres, set `DATABASE_URL=sqlite:///./dev.db`

```bash
alembic upgrade head
python -m app.scripts.seed        # creates demo users, password: SeedPass123
uvicorn app.main:app --reload
```

API docs: `http://localhost:8000/api/docs` · Health check: `http://localhost:8000/api/health`

| Role | Email | Password |
|---|---|---|
| Administrator | admin@resilientslum.ai | SeedPass123 |
| Urban Planner | planner@resilientslum.ai | SeedPass123 |
| NGO | ngo@resilientslum.ai | SeedPass123 |
| Community Officer | officer@resilientslum.ai | SeedPass123 |
| Researcher | researcher@resilientslum.ai | SeedPass123 |

## Quick start — frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Opens at `http://localhost:5173`. Backend CORS already allows this origin by default.

## Quick start — Docker Compose

```bash
cp backend/.env.example backend/.env   # edit SECRET_KEY at minimum
docker compose up --build
```

Brings up Postgres, Redis, backend (auto-migrates on start), Celery worker, and frontend, fully networked.

## Running tests

```bash
cd backend
pytest -v
```

39 tests covering auth/RBAC, refresh-token rotation, project CRUD, the detection pipeline, flood-risk assessment, community-issue extraction, narrative generation, provider-agnostic LLM routing, and PDF/CSV report generation.

---

## Enabling LLM features (optional)

Narrative plan explanations, translation, and chat work without any key (deterministic fallback text, clearly labeled `llm_backed: false`). To get real LLM-generated responses, set **one** of:

```bash
# Option A — Anthropic
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...

# Option B — Groq (OpenAI-compatible API, generous free tier)
LLM_PROVIDER=groq
GROQ_API_KEY=gsk_...
```

Restart the backend after editing `.env` — environment variables are only read at startup.

---

## API overview

| Method | Endpoint | Agent |
|---|---|---|
| `POST` | `/api/v1/auth/register`, `/login`, `/refresh` | — |
| `POST` | `/api/v1/vision/projects/{id}/images` | 1 — upload drone image |
| `POST` | `/api/v1/vision/images/{id}/detect` | 1 — run detection (`classical_cv` \| `deep_learning`) |
| `GET` | `/api/v1/vision/images/{id}/geojson`, `/annotated`, `/detections.json` | 1 — export results |
| `POST` | `/api/v1/community/projects/{id}/sessions/text`, `/csv`, `/audio` | 2 — ingest community input |
| `GET` | `/api/v1/community/projects/{id}/issues` | 2 — priority-ranked issues |
| `POST` | `/api/v1/community/projects/{id}/chat` | 2 — project-scoped assistant |
| `POST` | `/api/v1/climate/projects/{id}/weather`, `/flood-risk` | 3 |
| `GET` | `/api/v1/climate/projects/{id}/heat-risk` | 3 |
| `POST` | `/api/v1/planning/projects/{id}/recommendations` | 4 — generate plan + narrative |
| `POST` | `/api/v1/reports/projects/{id}/generate?format=pdf\|csv` | — full report |

Full interactive docs at `/api/docs`.

---

## Training real deep-learning weights (optional)

`training_notebooks/` contains two Google Colab notebooks that train real weights for the two components that have genuinely trainable models:

| Notebook | Trains | Dataset | Enables |
|---|---|---|---|
| `agent1_train_yolo_xview2.ipynb` | YOLOv11 building/damage detector | xView2/xBD (register at xview2.org) | Agent 1 `deep_learning` backend |
| `agent3_train_flood_segmentation.ipynb` | U-Net flood segmentation | FloodNet (BinaLab GitHub) | Agent 3 `segment_flood_floodnet` |

Both notebooks are designed to run in Colab with a free GPU. The integration code (`app/ml/inference.py`) is already written — after training, drop the checkpoint in `backend/models/` and set the matching path in `.env`; no other code changes needed. See `training_notebooks/README.md` for why Agents 2 and 4 don't have an equivalent trainable model.

---

## Known constraints, stated plainly

- **Classical-CV detection is the default, fully-working path.** Confidence scores are deterministic formulas (contour solidity/size/rectangularity), not learned probabilities — every API response marks `detection_backend` so this is never presented as ground truth.
- **`detection_backend: "deep_learning"`** (YOLOv11 + SAM2) is real, correctly-shaped code — it activates once `torch`/`ultralytics` are installed and real weights exist (see Training notebooks above). Without them it returns a clear `501`, not a fabricated result.
- **`segment_flood_floodnet`** (U-Net trained on FloodNet) follows the same pattern — real code, activates once trained, `501` otherwise. The always-available fallback is `segment_flood_classical` (HSV-based).
- **Speech-to-text and text-to-speech are not wired to a working backend by default** — real interface functions exist (`app/services/voice_service.py::transcribe_audio` / `synthesize_speech`), ready for `faster-whisper` + local model weights or a TTS service of your choice.
- **GeoJSON export uses pixel coordinates**, not real lat/lon, unless the source image is genuinely georeferenced.
- **LLM-backed narrative/translation/chat** require `ANTHROPIC_API_KEY` or `GROQ_API_KEY`; fully functional without one via the labeled fallback path.

---

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Scaffolding, DB schema, JWT+RBAC auth, project CRUD | ✅ |
| 2 | Drone upload + Agent 1 (Spatial Vision) + Agent 3 flood segmentation + Agent 4 recommendations | ✅ |
| 3 | React 19 + Vite frontend: login, dashboard, image viewer | ✅ |
| 4 | Agent 2 (Community Voice): sentiment, language detection, LangGraph, floating chatbot | ✅ |
| 5 | LLM narrative layer over Agent 4; weather-driven Agent 3 auto-scoring + heat risk | ✅ |
| 6 | Charts dashboard (Bar/Pie/Radar), PDF/CSV reports | ✅ |
| — | Post-launch: authenticated image-loading fix, Groq provider support | ✅ |
| — | Real training pipelines (Colab) for Agent 1 & 3 deep-learning backends | ✅ |

## License

Proprietary — internal project.