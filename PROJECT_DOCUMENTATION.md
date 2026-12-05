# BOI Tech Academy — Full Project Documentation

> **Working title:** `my-academy` (published as a fork/branch of **MiroFish**)
> **One-line summary:** An AI-first education platform that turns a topic into a
> complete, taught course — research, textbook, quizzes, live classroom, grading,
> payments and parent/partner reporting — with a swarm-intelligence simulation
> engine (MiroFish) underneath.
> **Document type:** Technical + product documentation
> **Audience:** Developers, operators, investors, and technical partners.

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [What This Project Actually Is](#2-what-this-project-actually-is)
3. [The Problem It Solves](#3-the-problem-it-solves)
4. [High-Level Architecture](#4-high-level-architecture)
5. [Technology Stack](#5-technology-stack)
6. [Repository Layout](#6-repository-layout)
7. [Core Subsystems](#7-core-subsystems)
8. [Feature Catalogue (by role)](#8-feature-catalogue-by-role)
9. [Data Model (PostgreSQL)](#9-data-model-postgresql)
10. [API Surface](#10-api-surface)
11. [Third-Party Integrations](#11-third-party-integrations)
12. [Configuration & Environment Variables](#12-configuration--environment-variables)
13. [Running Locally](#13-running-locally)
14. [Production Deployment](#14-production-deployment)
15. [Testing & Verification](#15-testing--verification)
16. [Security, Privacy & Risks](#16-security-privacy--risks)
17. [Roadmap & Known Gaps](#17-roadmap--known-gaps)
18. [Glossary](#18-glossary)

---

## 1. Executive Summary

**BOI Tech Academy** is a working, end-to-end software platform for running a
modern software/creative-skills school. It is not a slide deck and not a mockup —
the repository contains a production deployment path, a real PostgreSQL schema, a
working payments integration (Paystack), four distinct user roles, live video
classrooms, AI-generated curricula and textbooks, automated WhatsApp engagement,
and a swarm-intelligence simulation engine inherited from the **MiroFish**
open-source project.

The platform's core insight is **AI leverage on labour cost**. Traditionally, a
digital academy's biggest cost and bottleneck is *human authoring and delivery*:
writing curricula, producing textbooks, preparing slides, setting quizzes,
grading, chasing absent students, and reporting to parents/sponsors. BOI Tech
Academy automates the majority of that pipeline:

```
Topic  ->  Deep Web Research  ->  Structured Curriculum  ->  Illustrated Textbook (PDF)
       ->  Voice Narration (MP3)  ->  Quiz  ->  Assignment  ->  Live Class  ->  Grading
       ->  Progress Report  ->  Parent / Sponsor Dashboard
```

A single operator can therefore spin up a new course track in minutes-to-hours
instead of weeks, at a fraction of the authoring cost — and reuse the same engine
across dozens of tracks.

**What is in the box:**

| Layer | What ships today |
|---|---|
| Student experience | Registration + Paystack payment, personalised roadmap, weekly timetable, student dashboard, live classroom, AI tutor Q&A, textbooks library, quizzes, certificates |
| Teacher experience | Gated live classroom, lesson video sync, assignments, quizzes, timetable publishing, PDF textbook builder |
| Admin experience | Command room: people, classes, content, sponsors, payouts, per-course pricing, role permissions |
| Sponsor/Parent experience | Sponsor codes with agreed fee pricing; parents monitor their child by tracking number |
| AI engines | Deep-research -> course generation; illustrated PDF; TTS narration; classroom tutor; quiz/assignment/timetable drafting |
| Simulation engine | MiroFish multi-agent prediction engine (graph build, environment setup, OASIS simulation, report, interaction) |
| Infrastructure | Flask microservices unified by a single-port production server, PostgreSQL, Docker, Railway-ready CI |

> **Bottom line:** this is a *runnable business*, not a *prototype*.

---

## 2. What This Project Actually Is

The repository is best understood as **two products fused into one stack**.

### 2.1 MiroFish — the swarm-intelligence engine (inherited backbone)

MiroFish is an open-source "simple and universal swarm-intelligence engine,
predicting anything." From real-world seed material (news, policy drafts,
financial signals, even novels) it builds a high-fidelity parallel digital world
where thousands of LLM agents with independent personalities, long-term memory
and behavioural logic interact and socially evolve. Operators inject variables
from a "God's-eye view" and deduce future trajectories.

Its pipeline (as documented in the repo):

1. **Graph build** — seed extraction, persona/memory injection, GraphRAG.
2. **Environment setup** — entity/relation extraction, persona generation, config agents.
3. **Simulation** — dual-platform parallel run, dynamic temporal memory.
4. **Report generation** — a ReportAgent with a rich toolset interacts with the post-simulation world.
5. **Deep interaction** — chat with any agent in the simulated world.

The simulation engine is powered by **OASIS (Open Agent Social Interaction
Simulations)** from the CAMEL-AI team; **Zep Cloud** provides the memory graph.
MiroFish has received strategic support from Shanda Group.

### 2.2 BOI Tech Academy — the education platform (the business built on top)

This is the part the project owner built out: a full **academy operating system**
("BOI RSU") with student management, career roadmaps, AI course generation,
live classrooms, payments, sponsor/parent portals, and an admin command room.
It repurposes and extends the MiroFish frontend and service architecture and
adds an entire education domain.

These are not two separate demos — they share one Flask app factory, one
service container, one frontend SPA (Vue Router), and one PostgreSQL database.

---

## 3. The Problem It Solves

| Pain in traditional digital academies | How BOI Tech Academy solves it |
|---|---|
| Curriculum authoring is slow & expensive | 5-phase AI research -> structured course generation in minutes |
| Textbooks cost money & time to produce | Illustrated + simple PDF textbooks generated on demand, cached |
| Teachers are the bottleneck for scale | AI tutor answers student questions grounded in the lesson video/screen |
| Quizzes & assignments need preparation | Teacher drafts via AI, then reviews and publishes |
| Grade/attendance tracking is manual | Automated attendance, quiz scores, assignment records in PostgreSQL |
| Students drop off silently | Scheduled WhatsApp check-ins, motivation, absent-student nudges |
| Parents/sponsors lack visibility | Partner & parent portals with live cohort activity |
| Multi-party fee deals are error-prone | Sponsor codes auto-apply agreed fees from a `partner_fees` table |
| Content is disconnected from delivery | One pipeline: research -> textbook -> class -> quiz -> grade -> report |

---

## 4. High-Level Architecture

The system is a **single-page frontend** talking to **three Flask backends**
that are unified in production behind **one port**.

```
                        ┌─────────────────────────────────────────────┐
                        │            BROWSER (Vue 3 SPA)               │
                        │  Vue Router · TailwindCSS · Three.js · D3    │
                        │  Pages: Tour · Registration · Dashboard ·    │
                        │  Classroom · Roadmap · Admin/Teacher/Partner │
                        └───────────────┬─────────────────────────────┘
                                        │  fetch / EventSource (SSE)
              ┌─────────────────────────┼───────────────────────────────┐
              │                         │                               │
   (dev: Vite proxy)        (prod: deploy_server.py on ONE port)
              │                         │
   ┌──────────▼──────────┐   ┌──────────▼───────────┐   ┌──────────────▼────────┐
   │  run.py  (:5001)     │   │ api_server.py (:5055)│   │ partner_auth.py (:5056)│
   │  Main MiroFish app   │   │ Classroom / AI /     │   │ Parent + Partner logins│
   │  create_app()        │   │ Payments / Textbooks │   │ (PBKDF2-SHA256)        │
   │  service container   │   │ SSE broadcast hub    │   │                        │
   └──────────┬───────────┘   └──────────┬───────────┘   └──────────┬─────────────┘
              │                          │                          │
              └──────────────┬───────────┴──────────────┬───────────┘
                             │                          │
                    ┌────────▼────────┐        ┌────────▼─────────┐
                    │  PostgreSQL     │        │  External APIs   │
                    │  (pgdb pooled)  │        │  NVIDIA · Apify  │
                    └─────────────────┘        │  Deepgram · Zep  │
                                               │  Paystack · ...  │
                                               └──────────────────┘
```

**Request routing in production** is handled by a tiny WSGI `PrefixDispatcher`
inside `deploy_server.py`. It forwards each request's `PATH_INFO` unchanged to
the correct backend (exactly like the Vite dev proxy), falls back to the main
app for `/api/*` and `/health`, and serves the built frontend (`frontend/dist`)
for everything else with an `index.html` fallback for Vue Router history mode.

**Real-time updates** use **Server-Sent Events (SSE)** — no extra broker needed.
`api_server.py` keeps one broadcast hub (`/api/stream`) and pushes events
(`attendance`, `quiz`, `classroom_*`, `timetable`, `progress`, ...) to every
connected browser. The frontend `aiClient.subscribe()` reconnects with
exponential backoff.

The service layer inside the main app uses a **dependency-injection container**
(`app/services/container.py`): `Service` base class, lazy singletons, and
domain services (`BoiRsuService`, `GraphService`, `SimulationService`,
`ReportService`, `YouTubeService`).

---

## 5. Technology Stack

### Frontend
| Concern | Choice |
|---|---|
| Framework | **Vue 3** (`^3.5`) with `<script setup>` SFCs |
| Routing | **vue-router 4** (history mode, aliases, scroll behaviour) |
| Build tool | **Vite 7** (`@vitejs/plugin-vue`) |
| Styling | **TailwindCSS 3** + PostCSS + Autoprefixer + custom CSS assets |
| Visualisation | **Three.js** (3D canvases), **D3** (data views), **GSAP** (animated tour) |
| HTTP | Native `fetch` (boi-school `aiClient.js`) + **Axios** (legacy ontology/simulation layer) |
| Motion assets | **Remotion** (`opolo-splash/`) for the splash animation render |

### Backend
| Concern | Choice |
|---|---|
| Language | **Python 3.11** (3.11–3.12 supported) |
| Web framework | **Flask 3** + **flask-cors** |
| Server (prod) | Werkzeug `run_simple` via `deploy_server.py` |
| Database | **PostgreSQL** via **psycopg2-binary** (pooled, chain-style client in `pgdb.py`) |
| LLM calls | **OpenAI SDK** (OpenAI-compatible endpoints), `google-genai` |
| Simulation | **camel-oasis 0.2.5**, **camel-ai 0.2.78** |
| Memory graph | **zep-cloud 3.13.0** |
| PDF / docs | **PyMuPDF**, **reportlab**, **fpdf**/**fpdf2**, **pillow**, **qrcode** |
| Data/utils | **pydantic 2**, **python-dotenv**, **requests**, **schedule**, **colorama**, **chardet**, **charset-normalizer** |
| Research/scrape | **apify-client** |

### AI / External Services
| Service | Role |
|---|---|
| **NVIDIA NIM (GLM-5.2 / Nemotron)** | Primary LLM for research synthesis, course generation |
| **Google Gemini** | Fallback AI provider |
| **Apify** | Google Search + Web Scraper for deep research |
| **Deepgram Aura-2** | Text-to-speech narration |
| **Tavily** | Learning-resource / web search |
| **YouTube API** | Course video recommendations |
| **Zep Cloud** | Agent long-term memory graph |
| **Paystack** | Card payments + verification |

### Infrastructure
- **Docker** multi-stage image (Node build stage + Python runtime).
- **Railway**-ready single service, one port (`PORT` env).
- **GitHub Actions** workflow for the Docker image.
- **uv** for Python dependency management (`backend/pyproject.toml`, `uv.lock`).

---

## 6. Repository Layout

> Paths below are relative to the repository root (the inner `Miro-Fish-main/`
> folder that contains `README.md`).

```
Miro-Fish-main/
├── README.md / README-EN.md        # MiroFish overview (中文 / English)
├── Dockerfile                      # Multi-stage prod image (frontend build + Python)
├── docker-compose.yml              # Image-based compose (MiroFish image)
├── package.json                    # Root scripts: setup:all, dev, backend, frontend, build
├── .env.example                    # NVIDIA / Zep / LLM-boost defaults
│
├── backend/
│   ├── run.py                      # Main entrypoint -> create_app() on :5001
│   ├── deploy_server.py            # PROD single-port server (frontend + 3 backends)
│   ├── requirements.txt            # Python deps
│   ├── pyproject.toml / uv.lock    # uv dependency manifest + lock
│   ├── POSTGRES_SCHEMA.sql         # Full DB schema (auto-applied on startup)
│   ├── migrate_json_students.py    # JSON -> Postgres student migration
│   ├── verify_services.py          # Service-layer smoke tests
│   ├── *_REPORT.md / PHASE_3_*.md  # Architecture/status docs
│   │
│   └── app/
│       ├── __init__.py             # Flask app factory + service container + blueprints
│       ├── config.py               # Central config (all API keys from one .env)
│       ├── boi_rsu.py              # Unified import adapter for the boi-rsu module
│       ├── api/                    # Blueprints: graph, simulation, report,
│       │                           #   youtube_mirror_fish, boirsu(_v2), courses
│       ├── services/               # DI container + domain services
│       │   ├── container.py        # Service base + ServiceContainer (lazy singletons)
│       │   ├── boirsu_service.py   # BoiRsuService (students, courses, payments...)
│       │   ├── domain_services.py  # Graph / Simulation / Report / YouTube stubs
│       │   ├── graph_builder.py    # Knowledge-graph build
│       │   ├── simulation_*.py     # OASIS simulation manager/runner/IPC/config
│       │   ├── report_agent.py     # ReportAgent
│       │   ├── oasis_profile_generator.py
│       │   ├── zep_*.py            # Zep memory tools/entity reader/updater
│       │   └── text_processor.py, ontology_generator.py
│       ├── utils/                  # llm_client, file_parser, retry, logger, zep_paging
│       │
│       └── boi-rsu/                # THE ACADEMY ENGINE (self-contained folder)
│           ├── boirsu.py           # Student mgmt, roadmaps, quizzes, textbooks,
│           │                       #   payments, WhatsApp, scheduler, certificates
│           ├── api_server.py       # Realtime API :5055 (classroom/AI/payments/SSE)
│           ├── partner_auth.py     # Partner + parent auth :5056
│           ├── ai_learning_system_v4 (14).py  # Research -> course -> PDF -> voice
│           ├── integrated_learning_system.py  # Unified v5 CLI entry
│           ├── ai_bridge.py        # Non-interactive bridge used by api_server
│           ├── textbook_ai.py / textbook_v2.py # AI textbook builders
│           ├── lesson1.py          # ReportLab + FLUX illustrated PDFs
│           ├── lesson2.py          # FPDF2 simple PDFs + BOI curriculum
│           ├── flashcard.py, topic_library.py, youtube.py, roadmap_helper.py
│           ├── pgdb.py             # Pooled PostgreSQL client + schema bootstrap
│           ├── AI-TUTOR/           # Standalone AI tutor (client, server, screen watcher)
│           ├── tests/              # Pytest suite for the boi-rsu engine
│           └── *.md                # INTEGRATED_SYSTEM_README, INTEGRATION_MAP,
│                                   #   QUICK_REFERENCE, TEST_RESULTS
│
└── frontend/
    ├── index.html, vite.config.js  # Vite + dev proxy rules (ports 5001 / 5055)
    ├── tailwind.config.js, postcss.config.js
    ├── package.json
    └── src/
        ├── main.js, App.vue
        ├── router/index.js         # All routes (tour, dashboard, classroom, portals)
        ├── api/                    # Legacy axios layer (graph/simulation/report)
        ├── components/             # AcademyNav, Step1..Step5, GraphPanel, SchoolTour...
        ├── constants/              # academy.js (nav URLs), courses.js (catalogue)
        ├── assets/                 # tailwind.css, workspace.css, boi-page.css, images
        ├── lib/pgdb.js             # Browser Postgres helper
        ├── store/pendingUpload.js
        └── views/                  # Home, BoiAcademy (tour), BoiRsuPage, Classroom,
                                    #   Membership, Internet, Workspace, Partners,
                                    #   Roadmap, Login, SimulationView, ReportView...
            └── school-portal/      # AdminPage, TeacherPage, PartnerPage,
                                    #   AdminGate, TeacherClassroomGate, schoolAuth.js, useAdminData.js
    └── boi-school/                 # Student-facing SFCs
        ├── studentdashboard.vue    # The student dashboard (large, data-rich)
        ├── registration.vue        # Multi-step enrolment + Paystack checkout
        ├── roadmap.vue             # Career roadmap / study plan
        ├── classroom.vue           # Live classroom (video + chat + presence)
        └── aiClient.js             # Fetch wrapper: null-on-failure, SSE subscribe
```

---

## 7. Core Subsystems

### 7.1 MiroFish Swarm-Intelligence Engine

The original engine: build a knowledge graph from seed material, generate agent
personas, configure the simulation environment, run a dual-platform (e.g.
Twitter/Reddit-style) OASIS simulation, then have a ReportAgent produce a
prediction report. Files live under `backend/app/services/` (`graph_builder.py`,
`ontology_generator.py`, `simulation_*.py`, `oasis_profile_generator.py`,
`report_agent.py`, `zep_*.py`) with API blueprints in `backend/app/api/`
(`graph.py`, `simulation.py`, `report.py`, `youtube_mirror_fish.py`).

### 7.2 BOI RSU Academy Engine (`boirsu.py`)

A ~3,500-line operational backbone that acts as a *lightweight backend for an
online learning platform*. Responsibilities:

- **Student management** — `load_students`, `save_students`, `enroll_student`,
  `get_student`, `get_student_by_phone`, `update_student`, `get_class_group`.
- **Career roadmaps** — built-in roadmaps for Frontend, Backend, Data Science,
  Cybersecurity, Mobile, UI/UX (title, duration, month plan, topics, project),
  with an external fallback via `roadmap_helper`.
- **Quiz generation** — topic banks (e.g. HTML5, Python Basics) plus a generic
  generator; each question has options, the correct answer, and an explanation.
- **Textbooks & certificates** — per-month PDF textbooks and certificate PDFs
  (with QR codes).
- **Attendance, assignments, quizzes** — records + scoring.
- **WhatsApp automation** — post-class notes/quiz/assignment delivery, absent
  nudges, weekly progress reports, random motivation, morning check-ins.
- **Payments** — Paystack enrolment link creation + verification, and textbook
  purchase verification (with price/amount checks).
- **Admin reporting** — daily summary (totals, new today, per-path counts,
  estimated monthly revenue) delivered via WhatsApp.
- **Scheduler** — background loop for recurring jobs.
- **AI integration** — finds and launches the AI learning script; fetches
  YouTube recommendations; builds topic strings from the roadmap.

### 7.3 AI Learning System v4 — the content factory

Located at `backend/app/boi-rsu/ai_learning_system_v4 (14).py`. It performs the
research → course → output pipeline:

1. **Phase 1 – Research:** 5 targeted Google searches on different angles.
2. **Phase 2 – Scrape:** Apify extracts full text from 10+ high-quality sources.
3. **Phase 3 – Synthesis:** GLM-5.2 merges everything into one master document.
4. **Phase 4 – Structure:** outline of 8–15 sections.
5. **Phase 5 – Content:** ~500–840 words per section, with examples and Nigerian
   context (Jumia, Paystack, Flagos/Lagos references, etc.).
6. **Phase 6 – PDF:** simple (FPDF2) and/or illustrated (ReportLab + FLUX.1-dev).
7. **Phase 7 – Voice:** Deepgram narration (MP3).

It also builds **student timetables** (`build_student_timetable`), generates
**W3Schools-style post-class textbooks** (`generate_w3_textbook`, with a
deterministic `_fallback_w3_textbook` when no model is available), and drafts
**classroom quizzes/assignments/timetables** used by the teacher tools.

### 7.4 Integrated Learning System v5 (`integrated_learning_system.py`)

A single CLI entry point that unifies three original scripts so an operator runs
**one command** instead of three:

```bash
python integrated_learning_system.py "Machine Learning Basics" --pdf-style both
```

Unifies: `ai_learning_system_v4 (14).py` (research + structure),
`lesson1.py` (illustrated PDFs), and `lesson2.py` (simple PDFs + BOI curriculum).
It adds a PDF selector (`simple` / `illustrated` / `both`), a voice on/off flag,
a shared image cache, AI-provider fallbacks, and fast/full modes.

### 7.5 Realtime API Server (`api_server.py`, port 5055)

The busiest service. It bridges `boirsu.py` (records/career paths) and the AI
learning engine to the Vue frontend, and owns the **SSE broadcast hub**.
Responsibilities include:

- **Classroom** — `state`, `join`, `ping` (presence/heartbeat), `say` (chat),
  `voice-request` / `voice-permission` (mic gating), chat on/off, `live`
  (teacher go-live switch), `leave`, `signal` (WebRTC relay), `lesson`
  (co-sync a lesson video across the cohort), `assignment`, `quiz`, `timetable`.
- **AI bridge** (`/api/ai/*`) — status, course create/poll, library, videos,
  classroom Q&A (`classroom/ask`, grounded in lesson/transcript/screen snapshot),
  quiz generation, assignment drafts, timetable drafts.
- **Textbooks** — list/get/generate, job polling, teacher PDF upload, PDF serving,
  and per-textbook pricing/access settings.
- **Students & learning** — roster, records, enroll, attendance, assignment.
- **Payments** — `paystack/verify` and `paystack/verify-textbook`.
- **Auth** — `student/google-check`, `student/login`, `student/set-password`.
- **Timetable & progress** — weekly timetable per career path, live progress maps.

### 7.6 Partner & Parent Auth (`partner_auth.py`, port 5056)

Two partner types, one auth service, sharing the same PostgreSQL tables and the
same **PBKDF2-SHA256** password scheme (120k iterations, 16-byte salt, hex) as
the rest of the app:

- **Parent partners** log in with their child's **student tracking number**
  (e.g. `STU0001`) and see *only* that student's activity.
- **Real partners** log in with an admin-generated email + password and see the
  full sponsor dashboard (sponsored students + teacher-management data).

### 7.7 Production Deploy Server (`deploy_server.py`)

The single-port production entrypoint described in [§4](#4-high-level-architecture).
It mounts three Flask apps behind a WSGI prefix dispatcher, serves the built SPA,
and exposes `/healthz`. It recreates, inside one process, exactly the routing the
Vite dev proxy provides across three ports in development.

### 7.8 Frontend SPA (Vue 3)

`frontend/src/router/index.js` is the map of the product. Key routes:

| Route | Page | Purpose |
|---|---|---|
| `/` , `/academy` (+aliases) | `BoiAcademy.vue` | Animated marketing tour (splash, boardroom, work-space, community, hub floor, apply) |
| `/registration` | `boi-school/registration.vue` | Multi-step enrolment + Paystack checkout / bank slip |
| `/dashboard`, `/studentdashboard` | `boi-school/studentdashboard.vue` | Student dashboard (courses, textbooks, quizzes, timetable, AI) |
| `/roadmap` | `boi-school/roadmap.vue` | Career roadmap / study plan |
| `/classroom`, `/classroom/student`, `/classroom/teacher` | `Classroom.vue` / gate | Live class (video, chat, presence, WebRTC) |
| `/school/admin`, `/admin` | `school-portal/AdminGate.vue` → `AdminPage.vue` | Admin command room — **gated**: sign in as an admin first (default `admin` / `Admin@123`, single-device session) |
| `/school/teacher`, `/teacher` | `school-portal/TeacherPage.vue` | Teacher tools |
| `/school/partner`, `/partner` | `school-portal/PartnerPage.vue` | Sponsor/parent monitoring |
| `/simulation/:id`, `/report/:id`, `/interaction/:id` | MiroFish views | Simulation / report / agent interaction |
| `/membership`, `/internet`, `/workspace`, `/tech-team`, `/partners` | Marketing pages | Brand/nav destinations |
| `/:pathMatch(.*)*` | redirect -> `/` | Catch-all (no blank pages) |

---

## 8. Feature Catalogue (by role)

### 8.1 Prospective Student
- Animated **marketing tour** with splash video and section stops (Boardroom,
  Work-space, Community, Hub Floor, Apply).
- **Course catalogue of 21 tracks** (`constants/courses.js`) from Frontend and
  Backend to AI Prompt Engineering, Game Dev, Cybersecurity and Virtual Assistant,
  each with duration + level.
- **Registration wizard** (4 steps) with Google sign-up or email login gate.
- **Live fee** read from the admin-managed `course_fees` table (default ₦5,000),
  overridable by a **sponsor code** via `partner_fees`.
- **Payment**: Paystack card checkout *or* bank-transfer slip.

### 8.2 Enrolled Student
- **Personalised dashboard** — enrolled courses, progress, average scores,
  attendance, certificates.
- **Career roadmap** with monthly topics and projects.
- **Weekly timetable** (auto-built `build_student_timetable`).
- **Textbooks library** — AI-generated, W3Schools-format, source-aligned to the
  YouTube lesson that produced them.
- **Live classroom** — synced lesson video, chat, presence, mic request, WebRTC.
- **AI tutor Q&A** grounded in the lesson video/transcript, and optionally the
  student's shared screen snapshot.
- **Quizzes** after each topic with explanations.
- **Narration** — AI voice (Deepgram Aura-2) for audio-first learners.

### 8.3 Teacher
- **Gated classroom** (`TeacherClassroomGate`) — only admin/partner-minted logins;
  single-device-per-teacher enforcement via a session token.
- **Go-live** switch, mic permission approvals, chat on/off.
- **Assignment** publishing + AI-drafted assignment (title + instructions).
- **Quiz** launching (teacher-authored, or MiroFish-generated).
- **Timetable** drafting (same engine as student schedules) + publishing.
- **PDF textbook builder** — write notes/exercises and publish to the library.
- **Cohort view** — enrolled students and their live states.

### 8.4 Admin
- **Command room** (`AdminPage.vue`) — metrics, DB status, role-permission map.
- **Staffing** — add/remove/reset teachers, mint login emails + passwords.
- **Partners** — add/remove partners, mint logins, toggle `parent` vs `real`,
  manage **fee agreements** (per-course, per-partner).
- **Course pricing** — set the price students are actually charged.
- **Student tracking numbers** and auto-refresh (20s) of admin data.
- **Analytics tabs** — payments, learning progress, classroom activity.
- **Content** — AI course generation and PDF/textbook management.

### 8.5 Sponsor / Parent
- **Sponsor dashboard** — sponsored students + teacher management (real partners).
- **Parent monitoring** — read-only view of a single child by tracking number,
  showing attendance, quizzes, assignments and lessons.
- **Agreed pricing** — a sponsor code automatically adjusts the applicant's fee.

---

## 9. Data Model (PostgreSQL)

The schema (`backend/POSTGRES_SCHEMA.sql`) is plain PostgreSQL DDL and is
**auto-applied on backend startup** by `pgdb.py` (all statements are idempotent:
`CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`).

| Table | Purpose | Notable columns |
|---|---|---|
| `students` | The core learner record | `student_id` (PK), contact, `career_path`, `course_name`, `track`, `sponsor_id`, `password_salt/hash`, `goals` (JSONB), `duration_months`, progress counters (`classes_attended`, `avg_quiz_score`, `current_month`, `current_topic_index`), `payment_status`, `certificate_issued` |
| `attendance_records` | Per-class attendance | `student_id` (FK), `class_number`, `attended`, `joined_at`, `recorded_on` |
| `quiz_records` | Quiz attempts | `student_id`, `topic`, `score`, `total_questions`, `percentage`, `taken_on` |
| `assignment_records` | Assignment submissions | `student_id`, `title`, `submission_file`, `score`, `feedback`, `submitted_on`, `graded_on` |
| `courses` | AI-generated / course catalog | `id` (PK), `title`, `topic`, `ai` flag, `sections` (JSONB) |
| `student_courses` | Enrollment tracking | `student_id`, `course_id`, `progress`, `started_at`, `completed_at` |
| `teachers` | Instructors | `teacher_id`, `specialty`, `status`, `courses` (JSONB), `login_email`, `password_salt/hash`, `session_token` (single-device) |
| `partners` | Sponsors/parents | `sponsor_id` (public code), `org_name`, `partner_type` (`partner`/`parent`), `login_email`, `password_salt/hash` |
| `admins` | Admin users | `admin_id`, `access_level`, `status` |
| `hub_spaces` | Physical/virtual hubs | `hub_id`, `location`, `hub_type`, `capacity`, `facilities` (JSONB) |
| `course_fees` | Admin-set price per course | `course` (PK), `amount`, `currency`, `updated_by` |
| `partner_fees` | Per-partner fee agreements | `sponsor_id`, `course`, `amount`, `active` |

**Indexes** cover the real query patterns: email/phone lookups, cohort grouping
(`course_name`, `class_group`, `intake_month`), activity-feed sorts
(`taken_on`, `recorded_on`, `submitted_on`), status filters, and
**login-email uniqueness** on teachers + partners (so duplicate logins are
rejected at the DB level). A unique index
`(sponsor_id, course)` on `partner_fees` enforces one active price per course
per partner.

A migration script (`backend/migrate_json_students.py`) moves legacy
JSON-file students into PostgreSQL.

---

## 10. API Surface

### 10.1 Main app (`run.py`, blueprints)
| Prefix | Blueprint |
|---|---|
| `/api/graph` | Knowledge graph build |
| `/api/simulation` | OASIS simulation control |
| `/api/report` | Report generation |
| `/api/youtube/mirror-fish` | YouTube Mirror Fish |
| `/api/boirsu` | Service-based BOI RSU routes |
| `/api/courses/search` | World-wide course search |
| `/api/videos`, `/health`, `/health/services` | Convenience + health |

### 10.2 Academy API (`api_server.py`)
Selected endpoints (non-exhaustive):

```
GET  /api/stream                      SSE broadcast hub
GET  /health
GET  /api/careers                     Career paths for the picker
GET  /api/roadmap/<career_path>       Live roadmap topics
GET/POST /api/progress/<career_path>  Progress map (read/write + broadcast)
GET  /api/timetable/<career_path>     Weekly timetable
GET/POST /api/ai/daily-plan/...       AI day-by-day lesson plan (+ job poll)
POST /api/start-ai-class              Start AI learning (SSE progress)
GET  /api/ai/status                   Which API keys are present
POST /api/ai/course                   Start course generation -> job id
GET  /api/ai/courses | /api/ai/course/<id>
GET  /api/textbooks | /api/textbooks/<id> | /api/textbooks/pdf/<id>
POST /api/textbooks/generate          Post-class textbook (job id)
POST /api/student/google-check | /api/student/login | /api/student/set-password
POST /api/paystack/verify | /api/paystack/verify-textbook
GET  /api/classroom/state             Full room snapshot
POST /api/classroom/join | /ping | /say | /leave | /signal | /lesson
POST /api/classroom/voice-request | /voice-permission | /chat | /live
POST /api/classroom/assignment | /quiz | /timetable   + GET list endpoints
GET  /api/students | /api/student/<id> | POST /api/student/enroll
POST /api/attendance | /api/assignment
POST /api/ai/classroom/ask | /quiz | /assignment | /timetable    (AI tools)
GET  /api/videos (alias /api/ai/videos)
```

### 10.3 Partner/Parent auth (`partner_auth.py`)
`/api/auth/*` — parent login (tracking number) and real-partner login.

### 10.4 Production routing map (`deploy_server.py`)
```
/api/auth/*                                   -> partner_auth
/api/{ai,stream,students,student,attendance,
      assignment,careers,roadmap,progress,
      paystack,textbooks,classroom,timetable,
      start-ai-class,videos}                  -> api_server
/api/*, /health                               -> main app
everything else                               -> frontend/dist (SPA fallback)
```

---

## 11. Third-Party Integrations

| Integration | Where used | Notes |
|---|---|---|
| **NVIDIA NIM** (GLM-5.2 / Nemotron) | Research synthesis, course/textbook generation, classroom AI | Primary LLM; OpenAI-compatible endpoint |
| **Google Gemini** | Fallback AI provider | `google-genai` |
| **Apify** | Google Search + Web Scraper | Deep research; graceful fallback to model knowledge if scraper is unavailable |
| **Deepgram** | Text-to-speech | Aura-2 voice narration |
| **Tavily** | Web/learning-resource search | Optional |
| **YouTube API** | Video recommendations | Powers classroom + library alignment |
| **Zep Cloud** | Agent memory graph | MiroFish simulation memory |
| **OASIS / CAMEL-AI** | Simulation engine | `camel-oasis`, `camel-ai` |
| **Paystack** | Payments | Enrolment + textbook purchase; card checkout and verification |
| **WhatsApp** | Student engagement | Via `boirsu.py` messaging (admin phone configured by env) |

**Resilience patterns present in the code:** AI-provider fallback chain
(NVIDIA → Gemini → error), PDF fallback (illustrated → simple), voice skip,
`aiClient.js` "null on any failure" contract so a dead backend never blanks the
UI, and `returnError` opt-in for user-facing failure reasons.

---

## 12. Configuration & Environment Variables

All backend secrets are loaded from a **single `backend/.env`** (search order:
`backend/.env`, `backend/.env.local`, repo `.env`; real env vars win).
`config.py` is the central registry.

### Backend (required for full operation)
```env
# AI / research
NVIDIA_API_KEY=...            NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL_NAME=z-ai/glm-5.2
APIFY_TOKEN=...
TAVILY_API_KEY=...           # optional
GOOGLE_API_KEY=...           # optional (Gemini fallback)
OPENAI_API_KEY=...           # optional
DEEPGRAM_API_KEY=...         # optional (voice)
YOUTUBE_API_KEY=...          # optional (video recs)

# Memory graph (MiroFish)
ZEP_API_KEY=...

# Payments
PAYSTACK_SECRET_KEY=...

# Database
DATABASE_URL=postgresql://user:pass@host:5432/db

# Optional LLM boost
LLM_BOOST_API_KEY=...  LLM_BOOST_BASE_URL=...  LLM_BOOST_MODEL_NAME=...
```

### Frontend (`frontend/.env`)
```env
VITE_PAYSTACK_PUBLIC_KEY=pk_test_...   # registration checkout
# VITE_BOI_API=http://localhost:5055   # only when not using the Vite proxy
# VITE_API_BASE_URL=                   # baked at Docker build time
```

> The repo root `.env.example` documents the MiroFish (NVIDIA/Zep/LLM-boost)
> variables; `backend/.env.example` and `frontend/.env.example` cover the app.

---

## 13. Running Locally

**Prerequisites:** Node.js 18+, Python 3.11–3.12, `uv`, and a PostgreSQL database.

```bash
# 1. Configure env
cp .env.example .env            # then fill NVIDIA / Zep keys
# also create backend/.env (all app keys) and frontend/.env (Paystack)

# 2. Install everything (root + frontend + backend venv)
npm run setup:all               # = npm run setup && npm run setup:backend

# 3. Run both dev servers
npm run dev                     # concurrently: backend + frontend
```

**Local service map:**
| Service | Port | Entry |
|---|---|---|
| Main MiroFish app | 5001 | `backend/run.py` |
| Academy API | 5055 | `backend/app/boi-rsu/api_server.py` |
| Partner/Parent auth | 5056 | `backend/app/boi-rsu/partner_auth.py` |
| Frontend (Vite) | 3000 (or 3003/3005 in some setups) | `frontend/npm run dev` |

The **Vite dev proxy** (`frontend/vite.config.js`) forwards `/api/ai`,
`/api/stream` and other prefixes to `:5055`, everything else `/api` to `:5001` —
order matters, so specific prefixes are listed above the catch-all.

**Standalone CLI course generation:**
```bash
cd backend/app/boi-rsu
python integrated_learning_system.py "Python Basics" --pdf-style simple --no-voice
```

---

## 14. Production Deployment

### Docker / Railway (single service)
The `Dockerfile` is multi-stage:

1. **Stage 1** — `node:20-slim` builds the frontend (`npm ci` + `npm run build`).
   `VITE_API_BASE_URL` is an `ARG`/`ENV` baked into the bundle at build time.
2. **Stage 2** — `python:3.11-slim` installs `backend/requirements.txt`, copies
   the backend, copies the built `frontend/dist`, creates `uploads/`, and runs
   **`deploy_server.py`**.

`deploy_server.py` binds `0.0.0.0:$PORT` (Railway injects `PORT`; local default
`8000`) and unifies all three backends plus the static SPA under one port, so
there is **one URL, zero CORS, and no hardcoded hosts**.

> **Persistence:** mount a **Railway Volume** at `/app/backend/uploads` to keep
> teacher PDFs and generated lessons between deploys.

### docker-compose (image-based)
`docker-compose.yml` runs the published `ghcr.io/666ghj/mirofish:latest` image
with `.env`, mapping `3000` (frontend) and `5001` (backend) and a volume for
uploads.

### CI
`.github/workflows/docker-image.yml` builds the Docker image.

---

## 15. Testing & Verification

**Backend (pytest)** — `backend/tests/` and `backend/app/boi-rsu/tests/`:
- `test_boi_rsu_api.py` — `/api/boirsu/courses` returns career paths (e.g.
  `frontend-developer`).
- `test_config_unification.py` — config regression (all keys accessible).
- `test_boi_youtube_integration.py` — topic -> YouTube recommendations via helper.
- `test_learning_menu_boi_mode.py` — BOI mode hides internet-resource options;
  monthly study plan; registration duration + timetable built from course data.
- `test_lesson1_pdf_layout.py` — PDF header/footer image + workbook callouts.
- `test_youtube_content_integration.py` — video source resolution.

**Service-layer smoke tests:** `backend/verify_services.py` (7 checks incl.
service-based API route count).

**Integration test results:** `backend/app/boi-rsu/TEST_RESULTS.md` — simple PDF
~8 min, both PDFs ~15 min, all phases PASS (with an Apify Web Scraper permission
note and a model-knowledge fallback).

**Manual verification scripts at repo root:** `verify_classroom_live.py`,
`verify_classroom_sse.py`, `smoke_priced_books.py`, `diagnose_roadmap.py`,
`test-dashboard.py`, plus service-restart helpers (`restart_flask.py`,
`start_clean.ps1`).

```bash
cd backend/app/boi-rsu
python -m pytest tests -q
```

---

## 16. Security, Privacy & Risks

**What is done well**
- Passwords hashed with **PBKDF2-SHA256** (120k iterations, 16-byte salt, hex)
  across students, teachers and partners.
- Admin/partner mint **login emails + passwords** for staff; duplicate login
  emails rejected at the DB level via unique indexes.
- **Single-device enforcement** for teachers via a session token.
- Least-privilege portals: parents see one child; real partners see their own
  cohort; admins see everything.
- Secrets centralised in `backend/.env` (not committed).

**Known hardening work before scale (see §17)**
- The SPA read path historically used Supabase Row-Level-Security; the
  migration to plain PostgreSQL removed RLS. The schema file explicitly says:
  *"The browser never touches the database directly any more — every read/write
  goes through the backend portal API. Harden that layer before going to
  production."* Ensure no browser-side DB credentials remain and that all
  `/api/portal/*` and auth routes enforce authorization server-side.
- Default secret fallbacks exist (e.g. a default `SECRET_KEY`); set real values.
- `.env`, `.bak`, `.log` files and generated artifacts are present in the working
  tree — keep them out of version control.
- Rate-limiting / abuse protection on AI endpoints (which cost money) is not yet
  evident and should be added before public launch.

---

## 17. Roadmap & Known Gaps

**Gaps / cleanup observed in the tree**
- Several duplicate/legacy files (`__init___v2.py`, `boi_rsu.py` vs the
  `boi-rsu/` package, `.bak` files, a duplicated `frontend/views/BoiAcademy.vue`).
  Consolidate to reduce maintenance and confusion.
- Root-level debug/one-off scripts (`fix_syntax*.py`, `fix_now.py`,
  `debug_syntax.py`) should move to a `scripts/` folder or be removed.
- Domain services `GraphService`, `SimulationService`, `ReportService`,
  `YouTubeService` are partly stubs; finish migrating routes to the service layer.
- Apify Web Scraper requires permission approval for full capability.
- Add CI for pytest (not just Docker build) and a lint/format gate.

**Natural extensions**
- Multi-tenant (multiple schools on one deployment).
- Mobile app / PWA for low-bandwidth learners.
- Offline-first textbook caching.
- Cohort analytics and outcome tracking (job placement, completion rates).
- Verifiable certificates as credentials (QR already present).
- Optional marketplace for partner-created tracks.

---

## 18. Glossary

| Term | Meaning |
|---|---|
| **BOI RSU** | The academy platform domain, implemented in the `boi-rsu/` folder |
| **MiroFish** | The inherited swarm-intelligence prediction engine |
| **OASIS** | Open Agent Social Interaction Simulations (CAMEL-AI), the simulation kernel |
| **Zep** | Cloud memory-graph service for agent long-term memory |
| **SSE** | Server-Sent Events — the realtime push channel used by the classroom |
| **Sponsor / partner code** | A public code (e.g. `BOI-ORBIT-247`) a partner shares; adjusts the applicant's fee |
| **Tracking number** | A student ID (e.g. `STU0001`) a parent uses to log in and monitor |
| **W3Schools-format textbook** | Structured micro-lesson pages (intro, live code/image, try-it, variations, note/tip, exercise + quiz) |
| **Job id** | Courses/textbooks generate asynchronously; the API returns a job id to poll or follow over SSE |
| **deploy_server** | The production single-port WSGI entrypoint that unifies frontend + 3 backends |

---

*Documentation generated from a full read of the repository
(`my-academy` / BOI Tech Academy, forked from MiroFish).*
