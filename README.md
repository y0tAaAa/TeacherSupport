# TeacherSupport Studio

An AI-assisted workspace for private tutors and teachers: plan your day, generate lesson plans that follow a fixed pedagogical methodology, track student readiness with pre/post checklists, and get concrete adaptation advice for the next lesson. It is a single static web app with no backend — all data stays in your browser.

## Features

- **Today** — the landing screen: a month calendar, a day rail that shows each lesson as a block on a timeline (with free windows between lessons you can book), a homework checklist, a progress bar for the day, and a cat mascot that reacts to your progress and teaching streak
- **Recurring schedule** — add a lesson once and pick the weekdays it repeats on; mark individual occurrences as taught
- **Student profiles** — notes, subject focus, and a custom pre/post checklist template per student (visual editor or raw JSON)
- **Lesson builder** — generate a lesson plan from subject, topic, level, duration, language (English or Slovak), and teacher notes; fill in the pre/post checklists and save the session
- **Readiness-aware adaptation** — the pre-checklist is collapsed into one of `below` / `ready` / `above` / `unknown` (matched by question text, so renaming or removing default items degrades to `unknown` instead of guessing), and the post-checklist drives the next-session hook
- **History and analytics** — saved sessions with checklist interpretation, risk flags, and score trends per student
- **AI chat** — ask the assistant about the current student; falls back to canned answers in mock mode
- **Model integration** — works in mock mode out of the box; plugs into any OpenAI-compatible backend for real generation

## The methodology

The model does not choose a teaching approach. [`REAL_MODEL_PROMPT.md`](REAL_MODEL_PROMPT.md) is the single source of truth for it and is loaded at runtime by both the app and the dataset generator, so the production prompt and the training data can never drift apart. In short:

- a formative-assessment loop (success criteria → readiness → lesson → evidence → correction for the next session)
- a fixed lesson skeleton derived from Rosenshine's Principles of Instruction (R1 retrieval warm-up … R6 delayed review)
- subject-specific rules for English (PPP / ESA / TBL staging) and Math (example fading, error triage, interleaving)
- a technique white/black list based on Dunlosky et al. (practice testing and spacing in, re-reading and highlighting out)

Thresholds marked `CALIBRATE` in that file are engineering guesses meant to be tuned against real sessions.

## Tech stack

- Vanilla HTML / CSS / JavaScript — no dependencies, no build step
- `localStorage` for all app data and model settings — works fully offline
- OpenAI-compatible chat completions API for real model mode
- Python standard library only for the local test host and dataset generator

## Getting started

Serve the folder with any static server and open it in a browser:

```bash
python local_test_host.py
# or: python -m http.server 8000
# then open http://localhost:8000/
```

On Windows without Python, `tools/static_server.ps1` is a dependency-free fallback that serves static files only:

```powershell
powershell -ExecutionPolicy Bypass -File tools/static_server.ps1 -Port 8123
```

Opening `index.html` straight from disk also works for the UI, but browsers may block the runtime fetch of `REAL_MODEL_PROMPT.md`, in which case the app falls back to a minimal prompt. Use a server whenever you try a real model.

The app starts in **mock mode**: lesson plans come from templates, so you can explore everything without an API key.

## Local model testing

`local_test_host.py` serves the app and exposes a mock OpenAI-compatible endpoint:

```bash
python local_test_host.py
# app:      http://127.0.0.1:8000/
# endpoint: http://127.0.0.1:8000/v1/chat/completions
```

Open **Model setup** and click **Use test model**. The mock endpoint returns a fixed lesson JSON, which is enough to verify the request/response plumbing.

## Real LLM integration

Switch to **Real** (or **Test**) mode in **Model setup**, then enter the API base URL and an optional key. Tested targets:

- Any OpenAI-compatible endpoint (local [Ollama](https://ollama.com/), [LM Studio](https://lmstudio.ai/), …)
- [OpenRouter](https://openrouter.ai/)
- Hugging Face Inference Providers via the unified router `https://router.huggingface.co/v1/chat/completions` (the **Use HuggingFace** button fills this in; the model id goes in the request body). The older `api-inference.huggingface.co` host is retired.

The API key is kept in memory for the session only and is never written to `localStorage`.

## Generating training data

`dataset_generator.py` produces synthetic fine-tuning data that encodes the same methodology the app uses:

```bash
export HF_TOKEN=hf_...            # never commit this
python dataset_generator.py --mode all --count 50
# --mode lessons | qa | all
# env overrides: MODEL, API_BASE (any OpenAI-compatible endpoint, e.g. local Ollama)
```

Output goes to `datasets/lesson_plans.jsonl` and `datasets/qa_pedagogy.jsonl` (git-ignored). Because a 7B model does not follow the methodology reliably on its own, every generated example passes a validator before it is saved. It rejects, for example:

- citations of R-steps or sections that do not exist
- Math lessons that borrow English staging models
- QA answers that contain JSON, headings, or no section citation
- lesson plans that guess a readiness state instead of reporting `unknown`

Expect roughly 25–90% of raw generations to survive depending on the task. The validator catches structural violations only; a citation that exists but points at the wrong section still needs human review before the data is used for training. On Windows, set `PYTHONIOENCODING=utf-8` if the console raises a `UnicodeEncodeError`.

## Project structure

```
index.html                 — app shell: tab bar, Today view, all panels
styles.css                 — comic-style skin for the non-Today panels (scoped under .legacy)
app.js                     — all app logic: state, schedule, lesson builder, model calls
REAL_MODEL_PROMPT.md       — the fixed teaching methodology and production system prompt
dataset_generator.py       — synthetic training-data generator with validator
local_test_host.py         — static server plus mock /v1/chat/completions endpoint
tools/static_server.ps1    — static-only server for machines without Python
datasets/                  — generated .jsonl output (git-ignored)
.claude/launch.json        — preview server configurations
BusinessModelCanvas.md, Competitive_Analysis_and_Market_Research.md,
PRESENTATION_8MIN.md, teachersupport_v2.html,
TeacherSupport_Business_Model_MVP_Doplnene.pdf
                           — business and pitch material (reference only)
```

## Roadmap

### Validate the core idea with real teachers
Everything above is infrastructure around one unproven hypothesis: that readiness checklists measurably improve one-on-one tutoring. The next step is a small manual pilot with real tutors and a retention check, before building further.

### Generated gamified lessons
Generate Duolingo-style interactive HTML for each lesson, split along the existing methodology: R1–R4 become an in-class deck the teacher drives live, R5–R6 become self-checking homework. The model would produce only validated JSON content, which a fixed, tested renderer turns into a self-contained HTML file, so the interface can be as lively as you like without widening the model's chance to ship a wrong answer key. The plan is to start with one exercise type and one subject.

### Custom education model
Fine-tune a small open model (Qwen-class, QLoRA on free GPU tiers) on the validated dataset so the methodology is learned rather than prompted, and the model can run locally.

### Other ideas
- Student progress reports (PDF export)
- Cancelling a single lesson occurrence (the data model and styling already support a cancelled state; the UI does not expose it yet)
- Linking a day-rail lesson to its generated lesson plan and checklist session
- Spaced-repetition reminders based on session history

## Background

Built as an MVP to test AI-assisted lesson preparation for individual tutors. The tool targets the gap between generic chatbots and the real workflow of a tutor preparing a one-on-one session: student context, lesson history, and structured feedback in one place.
