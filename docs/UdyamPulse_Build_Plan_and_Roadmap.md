UdyamPulse — Build Plan & Roadmap
IDBI Innovate 2026 · Problem Statement 3: Financial Health Score
Team UdyamPulse · Dhaanish Ahamed

0. What "winning" requires (read this first)
The submission form rewards three things, in this order of leverage:

A live deployment link — the single biggest shortlisting signal. A judge who can click and use the health card beats ten who read a deck. This is non-negotiable for us.
A GitHub repo — clean, readable, with a real README and a working synthetic-data pipeline. It proves the deck isn't vapour.
The PDF deck — done. It frames the story; the demo closes it.

So the build plan below is engineered backwards from "a judge can open a URL and score a made-up MSME in 20 seconds, then watch the Inclusion Copilot manufacture creditworthiness live." That one interaction is the whole pitch.
Scope discipline: we are not building a bank. We are building the most convincing possible slice — the score, the reason codes, and the Path-to-Bankable re-score loop — on synthetic data, deployed and demoable. Everything else is roadmap.

1. The 2-day prototype build plan (initial submission by 13 Jul)
We have ~2 days. The plan is sequenced so that you have a deployable, demoable thing by end of Day 1, and Day 2 is pure polish + the differentiator + the demo video. If Day 2 collapses, Day 1's output is still submittable.
Architecture we're actually building (thin but real)
Next.js frontend (Vercel)  ──►  FastAPI backend (Render/Railway)
      │                               │
   Recharts UI                   XGBoost model (.pkl) + SHAP
   - Health Card                 - /score      → 0–100 + 5 vitals + band
   - Officer Dashboard           - /reasons    → SHAP reason codes
   - Inclusion Copilot           - /simulate   → re-score after actions
      │                               │
      └──────── synthetic MSME dataset (generated once, committed) ────────┘
No real AA/GST/UPI calls in the prototype — we generate a realistic synthetic MSME dataset that mimics the shape of GST returns, UPI inflow/outflow, AA bank statements, EPFO, and Udyam vintage. This is exactly what IDBI itself provides in the sandbox phase, so we're building against the same data contract we'll later plug live.
Day 1 — Get to "deployed and scoring" (target: end of day = working URL)
Block A · Synthetic data engine (2–3 hrs)

data/generate.py: produce N≈5,000 synthetic MSMEs with correlated features:

GST: filing regularity, turnover trend, GSTR-3B on-time %
UPI/Bank (AA-shaped): avg balance, inflow volatility, inflow/outflow ratio, bounce count
EPFO: headcount trend (proxy for stability)
Udyam: business vintage (months), sector


Label a default flag with deliberate class imbalance (~8–12% positives) driven by a hidden logit of the features + noise. This is what lets us honestly report AUC/KS instead of fake "accuracy."
Commit the generated CSV so the repo is reproducible without a GPU.

Block B · Model + scoring service (3–4 hrs)

Train XGBoost on the synthetic set → save model.pkl.
Map model output to a 0–100 score and 5 vitals (Liquidity & Cash-flow, Repayment Behaviour, Vintage & Stability, Compliance Health, Growth Momentum), each a normalised sub-index of its feature group.
Wire SHAP → top +/- reason codes per MSME ("on-time GST 11/12", "thin bureau file", "volatile UPI inflow").
FastAPI endpoints: POST /score, POST /reasons, POST /simulate.
Print AUC-ROC, KS, Gini to console + save a metrics.json (these back slide 11 — swap the deck's synthetic numbers for your actual run if they differ).

Block C · Deploy the backend (1 hr)

Dockerise, deploy FastAPI to Render or Railway (free tier). Confirm the /score endpoint returns JSON from the public URL. Day 1 win condition: backend is live.

Day 2 — The interface + the differentiator + the demo
Block D · Frontend (4–5 hrs)

Next.js + Tailwind + Recharts, three views matching the deck's wireframe (slide 6) so demo == deck:

MSME Health Card — big score dial, 5 vitals as bars, risk band, reason codes.
Loan-Officer Dashboard — table of MSMEs with score/band/eligible-₹/action; click a row → opens that MSME's card.
Inclusion Copilot — for a low-score NTC/NTB firm, show the Path-to-Bankable: a list of concrete actions ("File GSTR-3B on time ×3 → +12 pts", "Route ₹3L via TReDS → +8 pts") with a "Apply & re-score" button that calls /simulate and animates the score climbing from 41 → 67. This is the moment that wins.


Deploy to Vercel. Point it at the live backend.

Block E · Screenshots into the deck (30 min)

Grab the 3 real screenshots → drop into slide 10's labelled frames (they're already positioned). Re-export PDF. Now the deck shows the real product.

Block F · 3-minute demo video (1–1.5 hrs)

Script: (0:00) the ₹30L-cr gap + NTC/NTB problem → (0:30) score a healthy MSME, explain vitals + reason codes → (1:15) score a credit-invisible firm, it fails → (1:30) Inclusion Copilot manufactures the path, re-score climbs live → (2:30) architecture + ULI/OCEN/AA fit + "this plugs into your sandbox on day one." Record with OBS/Loom, upload unlisted YouTube.

Block G · README + submit (45 min)

README: problem, approach, the honest-metrics stance, architecture diagram, run instructions, live links. Fill deck slide 13 with the 3 links. Submit PDF + deployment link + repo link on Hack2skill before 23:59 IST 13 Jul.

If something has to be cut (triage order)
Cut in this order, never above the line: separate EPFO signal → officer dashboard filtering → sector breakdown → [LINE — everything below is mandatory] → Health Card + score + reason codes + Copilot re-score loop + deployment + demo. The Copilot loop is the last thing to cut, not the first.

2. Roadmap — from submission to shortlist to POC
This maps directly onto IDBI's published timeline, so the deck's "future development" reads as their roadmap, not ours.
Phase 1 — Initial submission · now → 13 Jul
Deployed synthetic-data prototype + repo + deck + demo video. Goal: land in the top 25 (shortlist announced 1 Aug).
Phase 2 — Shortlist & sandbox onboarding · 1–4 Aug
Top 25 get sandbox APIs + synthetic banking datasets + AWS credits by 4 Aug. Induction 3 Aug.

Immediate move: swap our synthetic data contract for IDBI's real sandbox AA/GST/UPI/EPFO feeds. Because we built against a matching schema, this is a connector swap, not a rewrite. Re-train + re-validate on their data → refresh slide 11's metrics with real numbers.

Phase 3 — Prototype phase · 2–16 Aug
On-demand mentor connect (4–14 Aug) + architecture reviews. Build order:

Live ULI / OCEN / AA integration — consent → pull → score → eligibility → ULI handoff (straight-through).
Audit-ready explainability layer — every decision logs reason codes + model version (banks need this for RBI/model-governance).
Officer workflow hardening — bulk scoring, portfolio view, concentration/early-stress alerts.
Vernacular MSME card (WhatsApp/mobile delivery) — inclusion story, differentiates on empathy.

Phase 4 — Evaluation & Demo Day · 17–28 Aug
Jury review. Deliverable: a live POC in IDBI's sandbox scoring real synthetic MSMEs end-to-end, with the Copilot re-score loop and audit logs. Winner announcement 31 Aug.
The strategic bridge (say this to mentors)

"The early-warning default module is a 12-month PD head on the same feature store — it directly answers Problem Statement 4. UdyamPulse isn't one card; it's the underwriting data-fabric both MSME problem statements sit on top of."
That reframes you from "a PS3 team" to "the team whose platform solves PS3 and PS4." That's how you convert a shortlist into co-development.


3. Why this wins (the judging logic, so you can defend every choice)

Deployment-first beats deck-only teams on the highest-weighted criterion.
Inclusion Copilot is the only thing in the room that manufactures creditworthiness instead of just measuring it — it turns a rejection into an onboarding. That's literally IDBI's stated goal (expand onboarding of credit-invisible MSMEs).
Honest metrics (AUC/KS/Gini, not "accuracy") signal you understand credit risk and class imbalance — it quietly exposes the naive "90% accuracy" framing PS4 teams will fall into, and makes you look like the adults.
ULI/OCEN/AA-native + audit-ready means low integration risk for the bank → you're the safe bet to actually deploy.
The PS4 bridge gives the jury a reason to keep you beyond one track.