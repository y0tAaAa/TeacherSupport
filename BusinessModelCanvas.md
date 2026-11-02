# Business Model Canvas

Status: **hypotheses, not validated.** Everything below comes from four teacher interviews (see [`REQUIREMENTS.md`](REQUIREMENTS.md)) and a desk review of competitions, financing and legal rules (1 November 2026). No respondent gave a price, a willingness to pay, or a measurable time saving, so this canvas contains no revenue figures. Items marked **[open]** need an answer before the model can be called a model.

## The question that decides the canvas

**Who is the customer: the school that pays, or the tutor who uses the tool?** Both interviewed tutors (I3, I4) work on their own; I4 previously worked in a children's language school where short lesson preparation is encouraged, and I2 teaches in schools. Until one of the two is chosen, the canvas keeps the tutor as the primary segment (it is also where the product is today) and the school as a hypothesis to test.

## Customer Segments

- **Primary (hypothesis): private tutors and online teachers**, English first. Interview evidence: I3 (English tutor, saw the prototype), I4 (online English tutor, about a year; before that a children's language school, including Russian and Slovak).
- **Secondary (hypothesis): language schools and coding schools** that publish materials and assign them to teachers or groups (FR-37, NFR-9, NFR-16). Evidence is a single interview (I2, programming schools). It is also the segment where the EU AI Act applies without doubt (see Key Activities → compliance).
- **Not a segment (yet): students and parents.** Students receive materials and modules but are not users with accounts (FR-35 is a minimal cabinet only); parents matter for consent when students are under 16.
- **[open]** Whether the product stays English-only or also serves Math (the app has both) and programming (I2).

## Value Propositions

What the interviews repeatedly asked for (three or more of four respondents):

- **Everything in one place**, nothing lost in email and messengers (NFR-1; I2, I3, I4).
- **Simple, minimal interface by default**, usable by non-technical and older teachers (NFR-2, NFR-3; I2, I3, I4).
- **Lesson preparation that follows a fixed teaching method** instead of generic text: the model does not choose the approach, a versioned methodology file does. The competitor test showed generic generation fails on level and vocabulary quality (AR-4…AR-6), which is the gap this product targets.
- **Readiness-aware planning:** pre/post-lesson checklists feed the next lesson (I1, I3, I4 want student progress, FR-38).
- **Honest AI:** it flags uncertainty and cites sources instead of inventing facts (NFR-5, AR-3). A teacher, not the AI, decides grades.
- **Optional focus session** for lesson preparation (FR-61), because I4 spends about an hour preparing a 45-minute lesson. It is off by default: I3 accepts Pomodoro/music only as a pluggable module.

**Unproven core claim:** that checklists and a fixed methodology measurably improve one-to-one tutoring, and that the preparation time saved (NFR-6) is worth paying for. I1 was not sure she needs a product like this at all.

## Channels

- **Tutor communities and referrals** (hypothesis); the founders' own contacts with tutors, who supplied all four interviews.
- **University and startup ecosystem** as a credibility and reach channel: Startup Centrum TUKE, CTT STU, JCI Slovensko (Slovak University Startup Cup, intake expected spring 2027).
- **A free manual pilot with a few tutors** before any paid channel, which needs no company (see Revenue Streams).
- **[open]** Direct sales to schools (only if the school segment is chosen).

## Customer Relationships

- Hands-on pilot support for the first tutors: sit with them, watch a real lesson preparation, measure the time.
- Interview-driven iteration: every interview so far has changed the requirements (v1 → v5), and the plan is to keep that loop.
- No gamification pressure: no streaks, penalties or reminders (NFR-19, NFR-20, FR-62). Rewards are scenes in the optional focus session only.

## Revenue Streams

**No validated pricing.** Do not quote figures until the first tutors have been asked.

Candidate models to test, none of them chosen:

- Subscription for tutors (individual).
- Per-school or per-teacher licence for schools (B2B), if that segment proves out.
- Free tier plus paid generation limits, because generation cost is the largest variable cost (the interviews did not discuss limits or cost per generation, so the team has to decide them).

**Before any revenue:** a company is needed for contracts with schools and for receiving payment. The research concludes that a company (s.r.o.) is not urgent: competitions and free pilots with teachers can run without one.

## Key Resources

- The **methodology file** (`REAL_MODEL_PROMPT.md`), which is the single source for the app prompt and the training data generator.
- The **working prototype** (static web app: schedule, lesson builder, checklists, history, AI chat, focus session) and the **synthetic dataset generator with validator**.
- **Interview findings and requirements** (63 FR, 23 NFR, 8 AR).
- Hand-drawn **pixel scenes and the black-cat mascot**, owned by the team (NFR-23).
- Team skills; no teaching-methodology expert in the team **[open]**.

## Key Activities

- **Validate the core idea** with real tutors: a small manual pilot and a retention check.
- **Build the methodology base**: find a methodologist consultant; use CEFR scales and Cambridge English Profile for level checks (AR-4).
- **Backend work** the prototype lacks: accounts, storage with backups (NFR-7), module sending and the student side (FR-59, FR-60).
- **Model work:** a prompt-based product first; fine-tuning a small open model on validated data is a later, optional step.
- **Compliance by design:**
  - AI does not infer emotions from voice or video (AI Act Art. 5);
  - students are told they interact with AI (Art. 50);
  - AI gives a preliminary assessment, the teacher reads and decides (the exemption in Art. 6(3) only holds with a genuine review);
  - GDPR: data processing agreement, EU hosting, parental consent for children under 16.
  Education assessment systems become high-risk under the AI Act on 2 December 2027 if used by an educational institution.

## Key Partners

- **CTT STU** (technology transfer; also the contact for spin-off rules) and **Startup Centrum TUKE**: advice on the company, the director's residence permit, and whether to start as a sole trader (živnosť) or directly as an s.r.o.
- **JCI Slovensko**: Slovak University Startup Cup (University Startup World Cup for the winner).
- **Scaleway** (EU-hosted, OpenAI-compatible Generative APIs, 1M tokens free; Founders voucher needs an EU company and is a bonus, not the plan).
- **A bank** where a team member is already a client (the account is normally opened before the company is registered).
- **A methodologist consultant [open].**
- **Faculty (FEI):** a server is offered free, but the faculty's permission and its claim to the product's rights have to be settled in writing first.

## Cost Structure

Known, from the research; no totals:

- **Hosting:** a VPS in the EU (Hetzner, Scaleway or Forpsi, "a few euros a month" according to a team member) for the MVP, plus administration and backups done by the team.
- **Model inference:** Scaleway Generative APIs (pay per million tokens, first million free); the cost per generated lesson is unmeasured.
- **GPU for fine-tuning:** no free cluster access any more; free tiers (Kaggle T4 with Unsloth/QLoRA) are the fallback.
- **Company setup, if and when needed:** registration fee, bank account, a director who meets residence rules. The amounts have to be checked again: the Slovak commercial-register law changed from 17 August 2026.
- **Legal advice** before registration (the research is not legal advice).
- **Art and audio:** currently team-made; more scenes and tracks mean more drawing time (the number of scenes needed at launch is open).
- **People:** the team's own time; a methodologist consultant.

## Risks to the model

- No evidence yet that tutors will pay; I1 doubted she needs the product.
- IP: work done on a faculty server or as part of a job can give the university rights to part of the product. Ask CTT STU in writing; until a company exists, rights belong to whoever wrote the code, so agree shares and what happens if someone leaves.
- Competition from general tools that teachers already know (NotebookLM) and from bigger platforms (see [`Competitive_Analysis_and_Market_Research.md`](Competitive_Analysis_and_Market_Research.md)).
- Regulatory cost of the school segment from 2 December 2027.
- Local-only storage in the prototype; losing browser data means losing the tutor's work.
