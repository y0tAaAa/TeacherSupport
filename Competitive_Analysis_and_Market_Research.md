# Competitive Analysis and Market Research

Status: **hypotheses from four interviews and one hands-on test.** Interview codes (I1–I4) and requirement IDs refer to [`REQUIREMENTS.md`](REQUIREMENTS.md). This document deliberately contains **no market-size, pricing or user-count figures**: none of the sources provide them, and invented numbers would be worse than none. Statements about competitors are limited to what respondents said or what the team observed when testing; features, pricing and positioning of third-party products must be checked on their own sites before being quoted.

## What this research is based on

| Source | What it is |
|---|---|
| I1 | English teacher in offline and online schools; discussed the AI-tool idea, was shown NotebookLM |
| I2 | Programming teacher (Algoritmika, Programmatica); pains with storing and receiving materials |
| I3 | Private English tutor; saw the prototype, described how she prepares lessons |
| I4 | Online English tutor (about a year; before that a children's language school); NotebookLM and competitor sites |
| LinguaOS test | A team member created a B2 student profile (26 Oct 2026) and generated a Present Simple lesson plan and an AI-and-jobs reading task |
| Desk review | Competitions, financing and legal rules, 1 Nov 2026 |

## The real competitor is the current workflow

The respondents do not describe a missing tool category so much as scattered work: materials lost in email and messengers (NFR-1, I2/I3/I4), student history kept in the teacher's head (I2, FR-50 and FR-38), lesson preparation of about an hour for a 45-minute lesson that is not paid (I4, NFR-6). Any competitor below is measured against "a document folder, a messenger and a Google Calendar".

## Tools respondents named

For each: what respondents said, and what it means for the product. Nothing here is a full feature audit.

| Tool | What the interviews say | Implication |
|---|---|---|
| **NotebookLM** | Shown to I1 and I4. Something in it looked old-fashioned to I1 (what exactly is an open question, NFR-4). I3 and I4 do not want NotebookLM-style summaries and reports now; I4 may need official reports when the number of students grows | Do not compete on summarisation. Study what felt dated before designing the look |
| **MagicSchool** | I3 is irritated by an overloaded interface (NFR-3) | Keep the main screen to 3–4 actions (FR-56) |
| **LinguaOS** | Generation is launched conveniently, but fails on material quality and on how material is delivered: eight anti-requirements (AR-1…AR-8) | Take the good parts (below); the quality gap is the product's opening |
| **Skyeng** | I3 does not want a Skyeng-level cabinet; a minimal cabinet is enough (FR-35) | No full student platform |
| **Google Classroom** | I3 likes groups the way Classroom does them (FR-36); alternative is integration (FR-42) | Integrate rather than rebuild; minimal group set is an open question |
| **Algoritmika platform** | I2's benchmark for a "one-page lesson": methodology, presentation, handouts, tasks (FR-25) | Reference for lesson page structure, B2B scenario |
| **ESL Collective** | I4 liked interactive video, where the video stops and the student answers (FR-45) | Candidate later feature |
| **Kahoot, Gimkit, Wordwall** | Export of questions requested by I3 and I4 (FR-44) | Export rather than own game engine |
| **Miro** | Board in the app: writing, drawing, colour highlighting at minimum; "at most, embedded Miro" (FR-43) | Do not build a whiteboard first |
| **Google Meet / Telemost** | The main pain of I4: the student is passive, only listens (FR-44) | Interactivity during an online lesson is a real unmet need, but also a large scope |
| **Google Calendar / Apple Calendar** | I4 keeps the schedule there; an own calendar duplicates it (FR-55) | Sync instead of an own calendar. The prototype keeps a schedule section as a temporary stand-in |
| **Duolingo** | Reference for what annoys: persistent reminders (NFR-19) | No streaks, no penalties |
| **Chill Pulse** (Catos Game, Steam, 2024) | A study and work app with a pixel lo-fi scene, Pomodoro timer and to-do list; new scenes unlock for completed goals. A **style reference**, not a competitor | Style used only in the optional focus session; art must be original (NFR-23) |

A previously listed competitor, **Eduaide.ai**, is not mentioned in any interview or in the desk review. It stays on the watch-list as **unverified**; verify before citing.

## What the LinguaOS test taught (anti-requirements)

| ID | What went wrong | What to do instead |
|---|---|---|
| AR-1 | Plan delivered as one block of text; copy-paste only | Stage-by-stage plan; export to PDF, Word, Google Docs |
| AR-2 | Student sheet and teacher's answers on the same page | Two versions printed and sent separately |
| AR-3 | Facts and statistics without sources ("40% of European countries") | Cite a source or do not use the claim |
| AR-4 | Text at the wrong level for a B2 student (disputed in the team) | Check against level scales; let the teacher adjust |
| AR-5 | Only one lesson focus allowed | Several focuses at once |
| AR-6 | Platitudes counted as active vocabulary | Vocabulary useful for the learner's level |
| AR-7 | Material sent without showing the teacher what the student gets | Preview of the student's view |
| AR-8 | Lesson format (in-person or online) not asked | Choose before generating |

Good parts worth taking: buttoned generation parameters informative enough that no prompt is needed (FR-40, FR-56); free-text lesson topic; materials tied to the selected student's profile (FR-38, FR-50); starting a lesson from the app, in a built-in call or own link (FR-42, not yet tested).

## Where the product is positioned

The product targets the gap between a generic chatbot (fluent, no student context, no method) and the real tutor workflow: student context, checklists, lesson history and a fixed methodology in one place. What is different today:

1. The teaching method is **fixed and versioned** (`REAL_MODEL_PROMPT.md`); the model fills a skeleton, it does not pick the approach. The same file generates the training data.
2. Pre- and post-lesson checklists produce a **readiness state** (`below`/`ready`/`above`/`unknown`) which falls back to `unknown` instead of guessing.
3. An AI answer is preliminary; the **teacher decides** (also the shape that keeps the product outside the AI Act's high-risk class, only if the review is real).

None of this is validated with users. I1 was not sure the product is needed at all; the next step is a small manual pilot, not more features.

## Market view (what can honestly be said)

- **Demand signal:** four teachers, three of them English. All four recognised the "scattered materials" pain, but none gave a price or a time saving.
- **Segments:** private tutors vs. schools is unresolved ([`BusinessModelCanvas.md`](BusinessModelCanvas.md)). Tutor interviews are easier to get; school-side access is thin (I4 was not ready to introduce the team to the head of her former language school; I2 is the only school-side voice).
- **Subject:** I2 teaches programming; the others English; the app supports English and Math. Whether the product stays single-subject is open.
- **Regulation as a market factor:** from 2 December 2027, AI checking of work and level tests by an educational institution fall into the AI Act high-risk category; emotion recognition in education is already prohibited; GDPR and parental consent (under 16) matter for modules students open themselves. For schools this raises the bar; for tutors it is unclear whether a private tutor counts as an "educational institution".
- **Size of the market:** **not estimated.** A bottom-up estimate needs the number of tutors in the target countries and a validated price, neither of which the team has.

## Competitions and financing (for the team, not the pitch)

- **Slovak University Startup Cup** (JCI Slovensko): the realistic option; intake expected spring 2027 (2026 is closed). Category "IT, mobile technologies and web". Terms of the 2025 call: up to five finalists pitch to a jury, the winner goes to the University Startup World Cup; confirm the 2027 rules.
- **StageTwo:** only start-ups nominated by a partner university; no Slovak partner was found, so ask STU or TUKE.
- **EIT Jumpstarter 2026:** closed, and the listed themes do not include education or digital.
- **Infrastructure:** an EU VPS plus Scaleway Generative APIs is enough for an MVP; the Scaleway Founders voucher requires an EU company and should not be the basis of the plan; do not open an account in a proxy person's name.

## Open research questions

- What exactly looked old-fashioned in NotebookLM (I1)?
- Does the focus session interest tutors, or is it only the team's idea (I3 and I4 have not seen it)?
- How is a module delivered to a student and how does the "first attempt only" rule work from another device (FR-59, FR-60)?
- Which teachers would pay, and for what: time saved, material quality, or student results?
- Are there competitors for the tutor-with-checklists niche that nobody on the team has found yet? (A structured search has not been done.)
