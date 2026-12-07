# Eval set

30–50 **real** lesson-planning tasks, used to compare models and prompt
versions on numbers instead of by eye. Do not add synthetic or invented cases:
the point of the set is to measure the product on what teachers actually ask
for. The file starts empty on purpose.

## Where cases come from

1. **Pilot logs (preferred).** Every request made in harness mode is logged.
   When a teacher saves the lesson, their edited plan is logged too, and it
   becomes the reference answer:

   ```bash
   python -m harness.eval promote gen_20261207095947_559c2358 --notes "fractions, weak student"
   ```

2. **Teacher interviews.** Write the case by hand from what a teacher
   described: real subject, level, topic, duration, student notes, and, if
   they showed you one, the plan they would actually use as `reference`.

## Case format (`tasks.jsonl`, one JSON object per line)

```json
{
  "id": "case-007",
  "task": "lesson_plan",
  "source": "interview T3, 2026-11 / pilot log gen_...",
  "input": {
    "teacher": {"name": "[TEACHER]", "role": "Tutor"},
    "student": {"name": "[STUDENT]", "subject": "Math", "notes": "...", "lessonCount": 4},
    "lesson": {"subject": "Math", "topic": "...", "level": "...", "duration": 45, "language": "SK", "notes": "..."},
    "checklistTemplate": {"pre": [], "post": []},
    "history": []
  },
  "expect": {
    "subject": "Math",
    "duration": 45,
    "readiness": "unknown",
    "must_mention": ["retrieval"],
    "must_not_mention": ["PPP"]
  },
  "reference": {"blocks": [{"title": "...", "minutes": 10, "description": "..."}]},
  "notes": "why this case is in the set"
}
```

`input` is exactly what the app sends (`buildModelContext` in `app.js`), with
names replaced by placeholders. Everything in `expect` and `reference` is
optional.

## Checks

| Check | Fails when |
|---|---|
| `json_parse` | the output is not a JSON object |
| `required_keys` | a key from the output schema in REAL_MODEL_PROMPT.md is missing |
| `blocks` | no blocks, or a block without title/description |
| `minutes_sum` | block minutes differ from the lesson duration by more than 5 |
| `references` | cites R7+ or a § that does not exist |
| `math_staging` | a Math lesson uses PPP/ESA/TBL |
| `readiness` | `expect.readiness` is not in `checklistInterpretation.pre` |
| `mentions:*` / `avoids:*` | `must_mention` / `must_not_mention` phrases |

`reference_similarity` (0–1) compares the model's blocks with the teacher's
reference plan. It is a trend metric, not pass/fail.

## Running

```bash
python -m harness.eval list
python -m harness.eval run                                        # model from harness.config.json
python -m harness.eval run --provider scaleway --model qwen3.6-35b-a3b
```

Results go to `evals/results/` (git-ignored).
