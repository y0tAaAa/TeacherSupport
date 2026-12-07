# LLM harness

The app does not fine-tune a model yet. It runs a general model behind a thin
harness that makes the model easy to swap, measures it, and collects the data a
fine-tune would need later.

```
browser (app.js, "Harness (server)" mode)
   │  POST /api/llm/generate   {task, input | messages}
   │  POST /api/llm/feedback   {generation_id, final_output, signals}
   ▼
local_test_host.py ──► harness/service.py
                          ├─ config.py      model per task from harness.config.json
                          ├─ budget.py      daily / monthly tokens per teacher and school
                          ├─ llm.py         OpenAI-compatible call (Scaleway, HF, local mock)
                          ├─ validators.py  structural checks on the output
                          └─ logstore.py    data/harness/generations.jsonl, corrections.jsonl
offline:  python -m harness.eval …    eval set runner (evals/)
          python -m harness.export    logs → SFT and preference datasets
```

## Quick start

```bash
python local_test_host.py          # runs with the local mock model, no key needed
# open http://127.0.0.1:8000/ → Модель → Harness (server) → generate a lesson → edit it → Save lesson
```

With a real model (Scaleway serverless, Paris data centre):

```bash
export SCW_SECRET_KEY=...            # never commit; the browser never sees it
# in harness.config.json set "provider": "scaleway" for the task(s)
python local_test_host.py
```

## Switching the model

Change one line in `harness.config.json`:

```json
"lesson_plan": { "provider": "scaleway", "model": "mistral-small-3.2-24b-instruct-2506", ... }
```

or override everything for one run: `HARNESS_PROVIDER=scaleway HARNESS_MODEL=qwen3.6-35b-a3b python local_test_host.py`.
The default model is a starting point, not a decision: run the eval set on two
or three candidates and pick on numbers. Check Scaleway's
[supported models](https://www.scaleway.com/en/docs/generative-apis/reference-content/supported-models)
page for current ids and end-of-life dates before switching.

## What gets logged

`data/harness/` (git-ignored, never served by the host):

- `generations.jsonl` — one line per model call: task, provider, model,
  `prompt_version` (hash of the system prompt), parameters, the exact messages
  the model saw, raw and parsed output, check results, token usage, latency, error.
- `corrections.jsonl` — one line per saved lesson that came from the model:
  the plan the teacher kept after editing, whether it was edited, a similarity
  score, and the checklist answers and session score as quality signals.
- `budget_usage.json` — current day/month token counters.

Student and teacher names are replaced with `[STUDENT]` / `[TEACHER]` before a
lesson request is sent to the provider and before anything is logged (full
names and their capitalised parts). Free-text notes can still contain other
personal data, so treat the logs as personal data under GDPR: keep them in the
EU, restrict access, and delete them on request.

## Token budgets

`budgets` in the config sets daily and monthly token limits per teacher and per
school, with per-id overrides under `teachers` / `schools`. When a limit is
reached the server answers 429 and the app falls back to the local templates.
The check runs before a call, so one call can overshoot a limit by at most its
own size. Identity comes from `X-Teacher-Id` / `X-School-Id` headers sent by the
app: fine for a pilot on a trusted machine, but put real authentication in
front of the server before exposing it. Scaleway's own per-project limits are
a useful second line of defence.

## From logs to a fine-tune

```bash
python -m harness.export --min-score 6 --drop-system
# datasets/sft_lesson_plans.jsonl          chat-format SFT examples
# datasets/preference_lesson_plans.jsonl   chosen (teacher) vs rejected (model), TRL DPO format
```

Consider fine-tuning only when at least one of these holds after the pilot:

- prompts and examples cannot reach the required style or format, and the eval set shows it;
- request volume makes a small fine-tuned model cheaper than a large one per token;
- a school requires everything to run on its own server.
