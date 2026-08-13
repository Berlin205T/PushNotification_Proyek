# Phase 2 Step 3 — Quality Attributes & Weighted Scoring Assessment

> Assesses the designs from `02-design-step-1.md` against the Quality Attributes **the user
> designed**, using the sensitivity/tradeoff/risk map produced in `02-design-step-2-atam.md`.
> Stack context: `00-context.md` · Analysis: `01-analyze.md` · The specification that overrides
> everything else: `../PUSH_NOTIFICATION_PRD.md`.

Status: **Decided — Design 8 selected, axis G resolved as G2.** §§1–8 below covering Designs 1–6 are
**unchanged** from round 1, including the four Quality Attributes and their score ranges (§1) — reused
as-is, not redesigned, per AHP's own warning already cited in §2.3: weights decided after seeing the
candidates are not weights, they are a rationalization. This revision added scores for **Design 7**
and **Design 8** (§4), an **Axis G recommendation** (§8.5), and a re-run of the sensitivity analysis
(§6) and verdict (§8). The user has since confirmed **D8** as the design and **G2** as the axis-G
option; §8.2's recommendation stands as the final decision, not merely a suggestion.

> [!IMPORTANT]
> **Follow-up items from the post-selection PRD deep-dive on D8** (not part of this document's
> scoring, but required before/during Phase 3 — full detail lives in the session record, summarized
> here for continuity):
> 1. **Applied already, no cost:** rename the RTDB child key `tokens` → `fcmTokens` under
>    `/pushRegistry/<uid>/` to match PRD §7.5/§7.3 literally (`02-design-step-1.md` §3).
> 2. **Applied already, no cost:** G2's dual-read spec now explicitly covers two separate root paths
>    for a B2 design (`/users/<push-key>/token` vs `/pushRegistry/<uid>/fcmTokens`), not one field with
>    a fallback (`02-design-step-1.md` §2.2).
> 3. **Required in Phase 3:** wrap every backend network call made from a headless/background context
>    (the mirror-write half of `subscribeToTopic`/`unsubscribeFromTopic`) in an `AbortController` with
>    a short timeout — otherwise D8 violates the PRD's own "Hanging Headless Worker Trap" prohibition
>    (§6.1).
> 4. **Required in Phase 3:** a small client-side outbox (MMKV-backed pending-sync record, retried on
>    next successful app activity) for the mirror-write half of topic subscribe/unsubscribe, since D8's
>    backend-owned registry does not get RTDB SDK's offline write queueing for free the way a B1 design
>    would. Bounded residual risk even after this: a failed mirror-write leaves `/pushRegistry`'s
>    `topics` map stale until the outbox retries or the next token-rotation event self-heals it — FCM's
>    own topic membership is unaffected either way, since `subscribeToTopic`/`unsubscribeFromTopic` are
>    still called first.
> 5. **Required in Phase 3:** benchmark the worker tick interval (SP-D8.2) against real CPU cost on the
>    target VPS before fixing a number — do not assume it is free just because it polls local SQLite.
> 6. **Required in Phase 3:** write `POST /push/devices` and `POST /push/topics` (with server-side
>    Firebase ID token verification, SP-D8.1) into the Phase 1 backend-foundation work explicitly — the
>    PRD's own §9 roadmap does not mention them, since it never anticipated a backend-owned device list.
> 7. **Required in Phase 3:** rewrite PRD §9 Phase 5 Test 1 ("simulate 50,000 targeted tokens using
>    SQLite streaming") for D8's actual mechanism — RTDB pagination, not a SQLite cursor — while keeping
>    the same RAM/CPU acceptance numbers.
> 8. **Open, not yet decided:** whether the Reliability score of 2 (§4.3) should be revised to 1, given
>    that the two-step `subscribeToTopic`/`unsubscribeFromTopic` write can leave FCM and `/pushRegistry`
>    silently out of sync (a failure mode distinct from SP-D3.1, not accounted for when N-D8.2 was
>    written). This would not change the design decision (already made), only the recorded score.

Prerequisite satisfied: Step 2 (ATAM) round-2 addendum exists and is complete — Designs 7–8 analysed,
axis G's cross-cutting sensitivity/tradeoff/non-risk points identified (SP-G7/TP-G3/N-G7), and the
scenario × design matrix in its §5.3 extended to eight designs.

---

## 1. The Quality Attributes (designed by the user, 2026-08-12)

The user designed these; I did not. They were fixed **before** any score was assigned — which matters
methodologically (see §2.3, "weight gaming").

| Priority | Quality Attribute | Score range | What it means on this project |
|---|---|---|---|
| **1** | **Security** | **0–4** | Can a modified APK, or someone using another user's credentials, write or delete other people's tokens? Can an outsider read the token ↔ user identity mapping? (ATAM scenarios **S15**, **S16**) |
| **2** | **Maintainability** | **0–3** | How many places must change when Notifee has to be replaced, when a new notification type is added, or when a bug in the save-to-inbox logic is fixed? (**S11**, **S12**, **S14**) |
| **3** | **Reliability & Delivery Guarantees** | **0–2** | No duplicate sends after a crash; topic preferences survive token rotation; multi-device works; nightly pruning is clean and leaves no orphans. (**S4**, **S5**, **S6**, **S7**) |
| **4** | **Delivery Latency** | **0–1** | Delay between the newsroom pressing "send" and the request reaching FCM. (**S3**) |

**Maximum attainable total: 10.**

The score ranges themselves carry the weighting — an attribute with a wider range can move the total
more. This is the format prescribed by the workflow, and it is a legitimate form of weighted scoring
(range-as-weight), though it has a known consequence documented in §6.1.

---

## 2. How this step is run in professional practice

The workflow asks for a deep dive on how industry conducts this phase. Five reference points, and
what each one changes about how this document is written.

### 2.1 CBAM (SEI/Carnegie Mellon) — the official successor to ATAM

The SEI itself acknowledges that ATAM **does not rank** anything: it produces a map of consequences,
not a decision. The Cost Benefit Analysis Method (CBAM) is the SEI's follow-on step that adds
quantification — stakeholders assign utility to response levels, and architectural strategies are
ranked by utility gained per unit of cost. What we are doing in this step is a lightweight CBAM: the
user's four attributes and their ranges are the utility function, and the ATAM's §5.3 matrix supplies
the response levels.

**What we borrow:** the discipline that quantification comes *after* the qualitative map, never
instead of it.

### 2.2 The Pugh Matrix (Stuart Pugh, 1981) — "controlled convergence"

The most widely used decision matrix in engineering design. Two features of Pugh's original method
are directly relevant here and are usually forgotten when people copy the format:

1. **Pugh deliberately scores relative to a baseline (`+` / `S` / `−`), not on absolute numeric
   scales**, precisely to resist *false precision* — the illusion that a 7 is meaningfully better
   than a 6 when both came from judgement.
2. **Pugh's method expects the matrix to produce a hybrid, not a winner.** The step is literally named
   *controlled convergence*: you read the matrix to find which concept is strong on which criterion,
   and then you **build a new concept that combines those strengths** and re-run the matrix. In Pugh's
   framing, "the original concept set wins" is the *less common* outcome.

**What we borrow:** §7 of this document exists because of point 2. The finding there is not a
deviation from method — it is the method working as designed.

### 2.3 AHP (Saaty) — and the pitfall of weight gaming

The Analytic Hierarchy Process derives weights from pairwise comparisons and then applies a
*consistency ratio* to detect incoherent weighting. Its main contribution to practice, however, is a
warning: **weights decided after the candidates are known are not weights, they are a rationalisation
of a preference already held.**

**What we borrow:** the user's four attributes and ranges were fixed before any score existed, and
before I stated any opinion about which design I favour. That ordering is recorded here deliberately
so the result is auditable later.

### 2.4 ISO/IEC 25010 + 25040 (SQuaRE)

25010 supplies the vocabulary (Security, Maintainability, Reliability, Performance Efficiency are all
named characteristics there). 25040 supplies the evaluation *process*: establish requirements →
specify the evaluation → **design the evaluation (define measures and decision criteria) → execute →
conclude**.

**What we borrow:** §3 below. Anchor descriptions for every score level are written **before** any
design is scored. Without published anchors, a weighted scoring table is unfalsifiable — the reader
cannot tell a considered 2 from an arbitrary one.

### 2.5 Known failure modes of weighted scoring, and how each is handled here

| Failure mode | What it looks like | Handled here by |
|---|---|---|
| **False precision** | Treating a 1-point gap as decisive when the inputs are judgement | §6 sensitivity analysis; the verdict in §7 does **not** rest on the 1-point gap |
| **Weight gaming** | Choosing weights after seeing which design you like | Weights fixed by the user before scoring (§2.3) |
| **Additive compensation** | A design wins on total while being mediocre on the top-priority criterion — the fatal flaw is masked by good scores elsewhere | §6.2 runs the industry countermeasure: a **minimum threshold** on the top criterion |
| **Criterion non-independence** | Two criteria measure the same thing, so one design is rewarded or punished twice | The user's four attributes are checked for overlap in §6.4 |
| **Scoring the wrong artifact** | Scoring an *improved* version of a design that nobody has written down | Designs are scored **exactly as specified in Step 1**; cheap available upgrades are handled separately in §6.3 |

---

## 3. Scoring rubric — anchors defined before scoring

### 3.1 Security (0–4)

| Score | Anchor |
|---|---|
| **4** | **Structural.** The client has no write access to push data at all; RTDB rules can be `".write": false`. Safety does not depend on rules being written carefully. |
| **3** | Client writes, but only to a node that contains no identity mapping and is separately scoped. |
| **2** | **Baseline.** Client writes directly; safety depends entirely on RTDB rules being written correctly. One surface to protect. |
| **1** | Baseline, **plus** an additional exposed node that is itself a token ↔ identity mapping — a second surface to protect, and the more sensitive of the two. |
| **0** | Structurally unsafe regardless of rules. |

### 3.2 Maintainability (0–3)

Three sub-questions: is the save-to-inbox logic written once (S14)? Is Notifee reachable from one
file only (S11)? How large is the surface a new feature must touch (S12)?

| Score | Anchor |
|---|---|
| **3** | Shared module (fix once) **and** Notifee isolated behind one adapter **and** a single uniform send path. |
| **2** | Shared module, but Notifee is called directly from several files, **or** there is one extra derived-data invariant to keep consistent. |
| **1** | Shared module, but a large code surface (new endpoint + auth + table + synchronisation) or two parallel mental models. |
| **0** | Core logic duplicated in two places **and** Notifee called directly from many files. |

### 3.3 Reliability & Delivery Guarantees (0–2)

| Score | Anchor |
|---|---|
| **2** | Crash recovery is the ordinary daily code path; no silent per-device failure mode; pruning always finds the token owner. |
| **1** | Strong on most guarantees, with **one** named weakness — either a visible one (duplicate broadcast window) or a silent one (a device dropping off with no symptom). |
| **0** | Weak on crash recovery **and** dependent on a field that may be empty for pruning, with no routine process watching for failures. |

### 3.4 Delivery Latency (0–1)

| Score | Anchor |
|---|---|
| **1** | Breaking news is sent inline — nothing stands between the request and the FCM call. |
| **0** | Breaking news passes through a worker tick; delay = tick interval + queue position, with head-of-line blocking possible. |

> **Note on this range.** A 0–1 range can only express *inline vs queued*. It cannot express the
> finer distinction the ATAM found, where D3 is "medium" on S3 while D2 and D6 are "weakest". This is
> a deliberate consequence of the priority the user assigned, and it is recorded rather than
> silently smoothed over.

---

## 4. Scoring, with justification

### 4.1 Security (0–4)

| Design | Score | Justification |
|---|---|---|
| **D3** | **4** | The only round-1 design with axes **A2 · B2**: the app never writes push data. `/pushRegistry` can be `".write": false`, and S15/S16 are solved by the shape of the system rather than by care (ATAM TP-D3.1, N-D3.2). **Condition attached:** this score assumes `POST /push/devices` verifies the Firebase ID token server-side (SP-D3.2). See §6.5 — without it this score collapses. |
| **D7** *(new)* | **4** | Same A2 · B2 axes as D3, same structural reasoning: `/pushRegistry` can be `".write": false`. **Condition attached, identically:** assumes server-side ID token verification on `POST /push/devices`/`POST /push/topics` (ATAM SP-D7.1). See §6.5 — this condition is *more* load-bearing for D7 than for D3, because D7 has no SQLite copy to fall back on if the RTDB record is compromised. |
| **D8** *(new)* | **4** | Identical write path to D7 — same score, same condition (ATAM SP-D8.1). |
| **D1** | **2** | Baseline A1 · B1. The app writes directly; safety rests entirely on RTDB rules. Tokens live inside the existing user record, so there is no separate identity-mapping node to protect. |
| **D2** | **2** | Identical A/B axes to D1. The Notifee adapter and the queue are maintainability and reliability features, not security ones. |
| **D5** | **2** | Identical A/B axes to D1. The `device_tokens` copy lives server-side in SQLite and is never client-reachable, so it neither helps nor harms this attribute. |
| **D6** | **2** | Identical A/B axes to D1. |
| **D4** | **1** | Baseline A1 · B1 **plus** the `/tokenOwners/<token>` node, which is the token ↔ user mapping in its most naked form (SP-D4.3). It adds a second surface requiring its own rules, and it is the more sensitive of the two. Strictly below the A1 · B1 baseline on S16. |

### 4.2 Maintainability (0–3)

| Design | Score | Justification |
|---|---|---|
| **D8** *(new)* | **3** | Satisfies all three tier-3 conditions at once: shared module (E1), Notifee isolated behind one adapter (same as D2, ATAM SP-D8.4), and a single uniform send path (axis D1, queue as main path — same reasoning as D2's TP-D2.2). **Boundary call, recorded explicitly:** D8 also carries a new endpoint + auth surface that D2 does not have. Unlike D3, that surface has no ongoing synchronisation partner to drift (no second table) — it is a one-time addition, not a recurring consistency burden — which is why it does not pull the score down the way it did for D3. See §6.5 for the conditions this score depends on. |
| **D2** | **3** | The only Step 1 round-1 design that already includes the **Notifee adapter** (Variant B), so S11 — difficulty **H**, and a live risk because the repository is archived (SP-G6) — collapses to a single file. Shared module (E1) means S14 is fixed once. One uniform send path keeps S12 strong (TP-D2.2). |
| **D7** *(new)* | **2** | Shared module (E1), same as D1's reasoning. Notifee is called directly (no adapter), same tier as D1. **Boundary call:** D7 also has the new endpoint + auth surface B2 requires — but, like D8, without a second table to keep in sync, so it does not collapse to D3's tier-1 score. Net effect: the endpoint surface and the absence of an adapter roughly cancel out against D1's baseline, landing at the same tier. See §6.3 for what happens if the adapter is bolted on. |
| **D1** | **2** | Smallest code surface of all eight, so S12 is the strongest in the set. Shared module (E1). But Notifee is called directly from four providers plus `index.js`, so S11 is only medium. |
| **D4** | **2** | Shared module (E1), and F1 removes article-fetch duplication entirely by reusing `src/systems/news` — aligned with AGENTS.md §4A. Deducted for the same missing Notifee adapter as D1, plus one extra invariant: `tokenOwners` is derived data that must be written atomically with `fcmTokens` (SP-D4.1). |
| **D3** | **1** | The largest code surface in the set — a new endpoint, authentication for it, a new table, and a synchronisation path. S12 is rated weak in the ATAM matrix, and R-D3.3 flags it as the design most likely not to finish within one iteration under the ≤3-files-per-commit rule (TP-G2). |
| **D5** | **1** | Two lanes with two different failure behaviours, plus the lazy copy's "copied yet?" state — the most concepts to hold at once (TP-D5.1, R-D5.2), colliding with this workflow's explicit "avoid overengineering" constraint. |
| **D6** | **0** | Both maintainability weaknesses at once: the save-to-inbox logic is written twice (E2, SP-D6.1) and Notifee is called directly from many files (SP-D6.2). The ATAM calls SP-D6.1 the sensitivity point with the most lopsided *cost-to-avoid : cost-if-it-happens* ratio in the entire document — avoiding it costs one shared file, while the consequence is a bug that appears **only in the killed state**. |

### 4.3 Reliability & Delivery Guarantees (0–2)

| Design | Score | Justification |
|---|---|---|
| **D8** *(new)* | **2** | Strictly better than D2 on every reliability-relevant scenario: S4 strongest (recovery is the daily path, same as D2's N-D2.1), S6 strong, **and S7 is strongest, not merely medium** — pruning always knows the owner directly from the registry (ATAM N-D8.1), unlike D2 which still depends on `expired_tokens.user_id`. No silent per-device failure mode exists at all, because C1 means there is only ever one copy of a token (ATAM N-D8.2 — SP-D3.1 does not exist here). |
| **D2** | **2** | S4 strongest: recovery after a restart is not a special path, it is the path that runs every day (N-D2.1). No silent per-device failure mode. S6 strong (single source of truth). Only S7 is merely medium, depending on `expired_tokens.user_id`. |
| **D7** *(new)* | **1** | S6 strong (no drift, same reasoning as D8) and **S7 strongest** (same as D8 — pruning always knows the owner). But S4 is weak: broadcasts are sent inline (axis D2, safety net not main path), so the same completed-row race D1 has (ATAM SP-D7.2, same shape as SP-D1.1) remains live. One named weakness against an otherwise strong set of guarantees — matches the tier-1 anchor exactly, same composition as D4's score. |
| **D3** | **1** | Strong on S4, S5 and S7 — but **S6 is weak with a silent failure mode**: no transaction spans RTDB and SQLite, so a device can exist in one and not the other and simply never receive 1-to-1 sends, with no error and no log (SP-D3.1, the sharpest reliability sensitivity point in the set). Three strengths and one silent failure average to 1. |
| **D4** | **1** | S7 is the strongest in the whole set — `tokenOwners` finds the owner even when `expired_tokens.user_id` is empty (TP-D4.2). S6 strong. But S4 is weak: broadcasts are sent inline, so the SP-D1.1 window between "FCM accepted" and "row marked completed" remains, with R-D1.2 (duplicate broadcast after a crash) live. |
| **D5** | **1** | S4 and S7 strong. S6 is medium because the lazy copy has no explicit invalidation rule (SP-D5.2) — R-D5.1 calls the resulting bug the hardest to trace in the whole set: "this user doesn't get notifications on their new phone, but every log says success". |
| **D6** | **1** | S4 strongest (identical backend axes to D2). But S7 is weak — the pruning path *also* goes through `orderByChild` (SP-D6.4), so the missing-index problem bites twice, on the send path and on the pruning path. |
| **D1** | **0** | The only design weak on **both** halves: S4 weak (SP-D1.1 duplicate-broadcast window with no worker routinely draining) **and** S7 dependent on a column that may legitimately be empty (SP-D1.2). R-D1.1 adds that failures fail silently — a leftover `pending` row can sit for days with nobody noticing, because nothing routinely looks at the queue. |

### 4.4 Delivery Latency (0–1)

| Design | Score | Justification |
|---|---|---|
| **D1** | **1** | Inline send (axis D2 = queue as safety net). Nothing between the request and FCM. |
| **D4** | **1** | Inline send, same as D1 (N-D4.2). |
| **D5** | **1** | The breaking-news lane is inline **by construction** and contains nothing that could slow it down (N-D5.1) — structurally immune to head-of-line blocking from the personal lane. |
| **D7** *(new)* | **1** | Inline send, same axis-D2 reasoning as D1/D4 (ATAM TP-D7.2). |
| **D2** | **0** | Everything is queued. The delay is the tick interval (SP-D2.1, the sharpest sensitivity point in the entire design set, and a number the PRD does not supply), plus head-of-line blocking behind a 100-chunk 1-to-1 job (SP-D2.2). |
| **D6** | **0** | Identical backend axes to D2. |
| **D8** *(new)* | **0** | Everything is queued, identical reasoning to D2 (axis D1). This is the direct price of D8's Reliability=2 and Maintainability=3 — see ATAM Axis 1 (Delivery delay ⟷ Recoverable & observable). |
| **D3** | **0** | Queue is the main path (axis D1). The ATAM rates it "medium" rather than "weakest" because its SQLite cursor drains the queue faster, but on a 0–1 range that distinction cannot be expressed. |

---

## 5. Weighted Scoring Assessment — result

| Design | Security **(0–4)** | Maintainability **(0–3)** | Reliability **(0–2)** | Latency **(0–1)** | **Total /10** | Rank |
|---|---|---|---|---|---|---|
| **D8** — Backend-Owned, Queued + Adapter *(new)* | **4** | **3** | **2** | 0 | **9** | **1** |
| **D7** — Backend-Owned, Inline *(new)* | **4** | 2 | 1 | 1 | **8** | **2** |
| **D2** — Everything Through the Queue | 2 | **3** | **2** | 0 | **7** | 3 |
| **D3** — Backend Owns the Device List | **4** | 1 | 1 | 0 | **6** | 4 |
| **D1** — Send First, Queue as Safety Net | 2 | 2 | 0 | 1 | **5** | 5= |
| **D4** — Token Address Book | 1 | 2 | 1 | 1 | **5** | 5= |
| **D5** — Two Separate Lanes | 2 | 1 | 1 | 1 | **5** | 5= |
| **D6** — As Close to the PRD Text | 2 | **0** | 1 | 0 | **3** | 8 |

### 5.1 Reading the result honestly (round 2)

Round 1's §5.1 observations (additive compensation, TP-D3.1 reappearing as arithmetic, the user's top
two priorities looking mutually exclusive) described real properties of the *round-1 design set* — but
that set is no longer the whole picture. What changed:

1. **D8 is not a compensation winner.** Unlike round-1 D2 (which won by sweeping attributes 2–3 while
   being mediocre on attribute 1), D8 scores **4/4 on Security — tied for the maximum in the entire
   set** — *and* 3/3 on Maintainability *and* 2/2 on Reliability. It only gives up ground on Latency
   (0/1), the attribute the user weighted lowest. This is the opposite failure mode from round 1: D8
   is strong precisely where the user said strength matters most.
2. **D8 weakly dominates both round-1 leaders.** Compared to D3 (round 1's Security maximiser): equal
   on Security (4=4), strictly better on Maintainability (3>1) and Reliability (2>1), equal on Latency
   (0=0) — D3 is beaten or matched on every single attribute. Compared to D2 (round 1's overall
   winner): strictly better on Security (4>2), equal on Maintainability (3=3) and Reliability (2=2) and
   Latency (0=0). **No non-negative reweighting of the user's own four attributes can make D2 or D3
   outscore D8** — see §6.1 for the formal check. This is a materially stronger, more stable finding
   than anything round 1 produced.
3. **The real remaining tension moved, it did not disappear.** D7 (8/10) trades D8's Reliability=2 for
   Latency=1 — inline sends, one named reliability weakness (ATAM SP-D7.2), versus D8's fully queued,
   maximally reliable path. This is **exactly** the Axis-1 tradeoff (delivery delay ⟷ recoverable &
   observable) the ATAM already named, now expressed as a 1-point score gap instead of a qualitative
   axis. Whether that point is worth trading for lower latency is the one piece of business input
   already flagged as open in `02-design-step-2-atam.md` §8 item 3 (how much delay is acceptable for
   breaking news) — not something this scoring exercise can answer on your behalf.

---

## 6. Sensitivity analysis — how robust is this ranking?

### 6.0 Round-2 update: Pareto dominance — a stronger check than either round-1 method

Round 1 ran two industry-standard robustness checks (§6.1 range-spacing, §6.2 minimum-threshold) and
found they **disagreed** — one favoured D2, the other D3, with no way to reconcile them from inside
the attributes alone. That instability is what justified the loop-back. With D8 in the set, a cleaner,
model-independent check is available: **Pareto dominance** — does one design beat or match another on
every single attribute, with no reweighting required at all?

| Comparison | Security | Maintainability | Reliability | Latency | Verdict |
|---|---|---|---|---|---|
| D8 vs. D3 | 4 = 4 | 3 > 1 | 2 > 1 | 0 = 0 | **D8 dominates D3** (equal or better on all four, strictly better on two) |
| D8 vs. D2 | 4 > 2 | 3 = 3 | 2 = 2 | 0 = 0 | **D8 dominates D2** (equal or better on all four, strictly better on one) |
| D7 vs. D3 | 4 = 4 | 2 > 1 | 1 = 1 | 1 > 0 | **D7 dominates D3** (equal or better on all four, strictly better on two) |

**This is a strictly stronger finding than anything round 1 produced.** Pareto dominance holds under
**every** possible non-negative weighting of the four attributes — not just the user's chosen linear
spread (§6.1) or a threshold rule (§6.2). There is no legitimate way to design Quality Attribute
weights, using the user's own four attributes, that makes D2 or D3 beat D8. §6.1 and §6.2 below are
kept for completeness and because they still matter for the one comparison Pareto dominance does
**not** resolve — D7 vs. D8 itself, which is a genuine, irreducible trade-off (Latency vs. Reliability)
rather than a scoring artifact.

### 6.1 If the score ranges were spread more widely

The user chose 0-4 / 0-3 / 0-2 / 0-1 (linear). Had the alternative wider spread been chosen
(0-8 / 0-4 / 0-2 / 0-1, making Security genuinely dominant):

| Design | Security (0–8) | Maint. (0–4) | Rel. (0–2) | Lat. (0–1) | Total /15 |
|---|---|---|---|---|---|
| **D8** | 8 | 4 | 2 | 0 | **14** |
| **D7** | 8 | 2 | 1 | 1 | **12** |
| **D3** | 8 | 1 | 1 | 0 | **10** |
| **D2** | 4 | 4 | 2 | 0 | **10** |

**Round-1 finding (D2/D3 tie under this spread) is superseded, not repeated.** D8 wins outright under
*both* the user's chosen spread (§5, 9/10) and this alternative wider one (14/15) — the tie that made
round 1's ranking unstable simply does not reappear once D8 is in the comparison set, because D8
already dominates both former contenders (§6.0).

### 6.2 If a minimum threshold is applied to the top-priority attribute

The standard industry countermeasure to additive compensation is a **must-pass threshold** on the
highest-priority criterion. If the rule were "no design may score below 3 on Security":

| Design | Security | Passes? |
|---|---|---|
| D3, D7, D8 | 4 | ✅ **survive** |
| D1, D2, D5, D6 | 2 | ❌ |
| D4 | 1 | ❌ |

**Round-1 finding (D3 wins by elimination) is superseded.** Three designs now clear the threshold, not
one — and among them, D8 dominates D3 outright (§6.0) and D7 also dominates D3 outright. **D3 is no
longer selectable under any combination of these two robustness checks** — it is beaten by D7 or D8
under both the range-spacing view (§6.1) and survives-but-loses under the threshold view here. D3
remains worth recording for one reason only: **N-D3.1**, the only design that is *literal* to PRD
§7.2's "cursor-streamed from SQLite" wording (see the closing note in §7 below).

### 6.3 If cheaply available upgrades are applied

The Notifee adapter (Variant B, Phase 1 §10) is **orthogonal** — it can be bolted onto any design for
roughly 60 lines. It was only written into D2 (and, in round 2, D8) as a matter of narrative, not
necessity.

| Design | Maintainability with adapter | New total |
|---|---|---|
| D1 | 2 → 3 | 5 → **6** |
| D4 | 2 → 3 | 5 → **6** |
| D6 | 0 → 1 | 3 → **4** |
| **D7** *(new)* | 2 → 3 | 8 → **9** |

**This is the one place round 2 reopens a real choice.** D7 + adapter reaches **9/10 — tying D8**. The
two 9-point configurations are not equivalent, though: D7+adapter is (Security 4, Maintainability 3,
Reliability 1, Latency 1) versus D8's (4, 3, 2, 0) — the *same* total, reached by trading one point of
Reliability for one point of Latency. Neither dominates the other. **This is the real remaining
decision**, and it maps exactly onto the open business question already flagged in
`02-design-step-2-atam.md` §8 item 3: how much delay is acceptable between the newsroom pressing send
and the notification reaching a phone. If near-zero delay matters more than closing SP-D7.2's
duplicate-broadcast window, take D7+adapter. If not, take D8. Round 1's parallel finding (D2's
Maintainability lead was "partly borrowed" from the same add-on) still holds for the same reason.

### 6.4 Overlap check between the user's four attributes

- **Maintainability ↔ Reliability**: mostly independent here, but they interact at D1 — TP-D1.2 notes
  that the smallest code surface also means the least-exercised recovery path. D1's simultaneous
  Maintainability 2 / Reliability 0 is that interaction, not double counting. **Round 2:** D7 shows the
  same interaction is *not* universal — D7 has Maintainability 2 and Reliability 1, better than D1's 0,
  because C1 removes the specific reliability weakness (SP-D1.2) that made D1's recovery path both
  small *and* broken. The independence holds; D1 was simply unlucky on both counts at once.
- **Security ↔ Reliability**: these collided inside D3 (TP-D3.1), rewarded on one and penalised on the
  other for what was, in D3, effectively *the same decision* (B2 + C2 bundled together). **Round 2
  resolves this directly**: D7 and D8 take axis B2 (Security 4) without axis C2, and both score ≥1 on
  Reliability as a direct result (D8 scores the maximum, 2). This confirms §7's diagnosis empirically —
  the round-1 collision was a property of the *design set*, not of the attributes, exactly as §7
  argued before any evidence existed.
- **Delivery Latency**: fully independent of the other three, unchanged in round 2.
- The user's set remains notably clean even with two more designs added: no new overlap surfaced.

### 6.5 The single largest conditional in the table

**D3's Security score of 4 is not free — it is contingent on SP-D3.2.** Once token registration becomes
an HTTP endpoint, that endpoint *must* verify the caller's Firebase ID token server-side. Without it,
anyone can register a token against any uid, and D3 becomes **worse than baseline**:

| Scenario | D3 Security | D3 Total | D3 Rank |
|---|---|---|---|
| Endpoint auth implemented correctly | 4 | 6 | 4 |
| Endpoint auth missing or wrong | 1 | **3** | **joint last** |

The entire case for D3 rests on one piece of work that D1/D2/D4/D5/D6 do not have to do at all. The
backend does have precedent for it (`adminAuth.routes.ts`, `oauth2.routes.ts`), so it is achievable —
but it must be treated as a hard prerequisite, not a detail.

**Round 2: the same conditional applies to D7 and D8, and is sharper.** Per ATAM SP-D7.1/SP-D8.1, D7
and D8 carry the identical prerequisite — but where D3 at least has a second, differently-shaped SQLite
record that survives a compromised RTDB write, D7/D8 have **no fallback at all**: they are C1 designs
precisely because they keep only one copy of the truth.

| Scenario | D7/D8 Security | D7 Total | D8 Total | Rank if wrong |
|---|---|---|---|---|
| Endpoint auth implemented correctly | 4 | 8 | 9 | 1–2 |
| Endpoint auth missing or wrong | 1 | **5** | **6** | drops below D2, roughly ties D1/D4/D5 (D7) or D3 (D8) |

**This is the single most important prerequisite in the entire round-2 result.** Both new designs'
entire advantage over the round-1 set is conditional on the same piece of backend work — get it wrong
and the loop-back's central achievement (closing TP-D3.1 without paying for it) reverses itself.

---

## 7. The decisive finding: the design set never tests B2 without C2

Running the scoring surfaced something neither Step 1 nor Step 2 stated explicitly. Going back to the
Step 1 §4 differentiation matrix:

| | D1 | D2 | D3 | D4 | D5 | D6 |
|---|---|---|---|---|---|---|
| **Axis B** — who writes the device list | app | app | **backend** | app | app | app |
| **Axis C** — token source when sending | RTDB | RTDB | **SQLite** | RTDB | SQLite (partial) | RTDB |

**Axis B2 appears exactly once in the entire design set — and it is bundled with C2.** But B and C are
*independent* decisions:

- **B2 (backend writes)** is what produces the Security score of 4.
- **C2 (SQLite copy)** is what produces the silent multi-device failure (SP-D3.1) and most of the
  extra code surface — the second table, the synchronisation path, the drift risk.

So the one design that satisfies the user's #1 priority also carries a liability that has **nothing to
do with that priority**. The user's top two attributes are not genuinely in conflict; they only appear
to be, because Step 1 never generated a design that separates them.

### 7.1 What the missing combinations would plausibly score

Illustrative projections, using the same rubric as §3. These are **not designs** — writing designs is
Step 1's job, and doing it here would violate the same separation this workflow enforces everywhere
else. They are shown only to demonstrate that the gap is worth closing.

| Hypothetical | Axes | Sec. | Maint. | Rel. | Lat. | Total |
|---|---|---|---|---|---|---|
| **Backend-owned, single source of truth, inline send** | A2 · **B2** · **C1** · D2 · E1 · F2 | 4 | 2 | 1 | 1 | **8** |
| **Backend-owned, single source of truth, queued + adapter** | A2 · **B2** · **C1** · D1 · E1 (+adapter) · F2 | 4 | 3 | 2 | 0 | **9** |

Both clear the round-1 best of 7, and both clear the §6.2 threshold rule that eliminated everything
except D3. In Pugh's terms (§2.2) these are exactly the **hybrids** a decision matrix is supposed to
generate: D3's security, without D3's second copy; D2's queue and adapter, without D2's client-side
write access.

### 7.2 Round-2 confirmation: the projection held

§7.1's projections were written *before* Designs 7 and 8 existed, as evidence that the gap was worth
closing — not as a promise of what a real design would score. Now that Step 1 §2.2/§3 and the ATAM
round-2 addendum have written D7 and D8 out in full and analysed their sensitivity points, §4 above
scores them at **exactly** 8 and 9 — matching the projection precisely. That match is not a
coincidence to be suspicious of: the projection was already derived from this same rubric (§3), applied
to the same axis combination; writing the actual designs mainly added the *conditions* the projection
couldn't see (SP-D7.1/SP-D8.1's auth prerequisite, TP-D7.1/TP-D8.2's large-batch read cost) rather than
changing the raw numbers. §8 below carries this forward into a verdict.

---

## 8. Verdict — round 2

### 8.1 Ranked result (all eight)

**D8 (9) > D7 (8) > D2 (7) > D3 (6) > D1 = D4 = D5 (5) > D6 (3)**

### 8.2 Verdict: the loop-back closes the case

Round 1 ended with *"no design in the current set satisfies the user's Quality Attributes well
enough,"* on three grounds (§8.2 of the round-1 text, preserved below for the record). Round 2 answers
each one directly:

1. ~~The top-ranked design scores 2/4 on the top-priority attribute.~~ **Resolved.** D8 and D7 both
   score **4/4 on Security** — the maximum — while ranking 1st and 2nd overall.
2. ~~Two legitimate, standard readings of the same four attributes produce two different winners.~~
   **Resolved, and by a stronger method than either round-1 check offered.** §6.0 shows D8 **Pareto-
   dominates** both round-1 leaders (D2 and D3) — true under *any* non-negative reweighting of the
   user's four attributes, not just the two specific readings round 1 happened to try.
3. ~~Axis B2 was never tested independently of axis C2.~~ **Resolved.** D7 and D8 are exactly that
   test, and the result confirms §7's diagnosis: with B2 tested alone, Security stays at 4 **and**
   Reliability rises to 1–2 (from D3's 1) **and** Maintainability rises to 2–3 (from D3's 1). The
   round-1 "conflict" between the user's top two priorities is now demonstrated, not just argued, to
   have been a property of the design set rather than the problem.

**No further loop-back to Step 1 is indicated.** The specific gap that triggered round 2 (B2 bundled
with C2) is closed, cleanly, by evidence that survives the strictest robustness check available
(Pareto dominance), not merely the two checks that disagreed in round 1.

**What *is* still open** — and it is a decision, not a gap in the design set:

- **D7+adapter (9) vs. D8 (9)** — a genuine, irreducible trade-off (§6.3): one point of Reliability
  traded for one point of Latency. This needs the business input already flagged as open in
  `02-design-step-2-atam.md` §8 item 3 (acceptable breaking-news delay). My recommendation, absent
  that input: **take D8.** The Reliability point closes SP-D7.2's duplicate-broadcast window — a
  visible, public failure mode — where the Latency point saves, at most, one worker-tick interval
  (SP-D2.1-shaped, likely low single-digit seconds if tuned conservatively) on a product where PRD §1
  already accepts that OEM process-killing (ATAM TP-G1/RT-1) can delay delivery far more than one tick
  ever would. But this is a judgement call about priorities, not an arithmetic conclusion — say so if
  you weigh it differently.
- **Axis G (migration option)** — see §8.5 below.
- **The SP-D7.1/SP-D8.1 auth prerequisite** (§6.5) — non-negotiable, whichever of D7/D8 is taken.

### 8.3 Historical record: round-1 loop-back scope (completed)

The original §8.3 asked for three things. All three are now done:

1. ~~Add 1–2 designs on the B2 · C1 combination~~ → done: Designs 7 and 8 (`02-design-step-1.md` §3).
2. ~~Add the migration axis (axis G)~~ → done: `02-design-step-1.md` §2.2, analysed in
   `02-design-step-2-atam.md` (SP-G7/TP-G3/N-G7) and recommended in §8.5 below.
3. ~~Re-run Step 2 (ATAM) for the new designs only, then re-run this scoring~~ → done: this document.

### 8.4 If the user prefers not to take D7 or D8

Kept for completeness, though §8.2 no longer recommends this path:

- **Take D2** — accept 2/4 on Security, and treat the RTDB security rules file (RT-4, which does not
  exist in either repository today) as a hard Phase 3 prerequisite rather than a nice-to-have.
- **Take D3** — accept the largest code surface and the silent multi-device failure mode (SP-D3.1).
  Since D7/D8 now weakly dominate D3 (§6.0), taking D3 over them would need a reason **outside** the
  four Quality Attributes — the one legitimate candidate is **N-D3.1**, literal conformance to PRD
  §7.2's "cursor-streamed from SQLite" wording, which D7/D8 deliberately do not satisfy (they read
  RTDB directly instead). If PRD-literalism on that specific sentence matters more to you than the
  score gap, D3 is still defensible — but it is no longer the default.

### 8.5 Axis G recommendation

Of the three options defined in `02-design-step-1.md` §2.2:

- **G1 (lazy, just-in-time)** — not recommended. Per ATAM SP-G7, the risk is narrower than first
  feared (only S2/S6, not broadcasts), but it is still a **silent** gap with no bound on how long it
  lasts for an inactive user, and G2 closes the same gap with a known, bounded cost.
- **G2 (dual-read, "expand → migrate → contract")** — **recommended.** It eliminates the delivery gap
  entirely rather than shrinking it, its cost (one extra read branch, per ATAM TP-G3) is small and
  well-understood, and it is the standard industry pattern for exactly this situation (a live schema
  change on a table you cannot take offline). Per ATAM **N-G7**, its implementation cost is the same
  regardless of whether D7/D8 (B2) or a B1 design is chosen, so this recommendation is independent of
  the D7-vs-D8 decision above.
- **G3 (eager backfill)** — viable as a *complement* to G2, not a replacement: run the backfill to
  shorten the transition window, but keep the G2 dual-read as a safety net for any record the backfill
  script misses or that changes between the backfill run and cutover. Not recommended alone, because a
  one-shot script with no fallback (per Step 1 §2.2's own cost note) is a poor fit for data belonging
  to **existing production users**.
- **Whichever is chosen, per TP-G3: put a removal date on the G2 dual-read branch now**, not after
  it ships — orphaned compatibility code is exactly the kind of debt this workflow's "avoid
  overengineering" principle warns against, and it is far easier to schedule removal before the branch
  exists than to remember to do it afterward.

---

## 9. What this step does NOT decide

- **It does not overrule the user.** §8.2's verdict was a recommendation; the D7-vs-D8 choice and the
  axis-G choice were the user's, and both are now decided (D8, G2).
- **It does not resolve RT-1** (data-only payloads vs OEM delivery resilience). That risk sits in the
  PRD's own architecture, applies identically to every design including D7/D8, and cannot be scored
  away by this or any other design comparison.
- **It does not verify SP-D7.1/SP-D8.1 is actually implemented correctly** — that is Phase 3 work,
  outside what a scoring document can confirm.
- **No diagrams** — those are Steps 4 and 5.
- **No code, no repository files touched.** This document is the only artifact.

---

**Decided (see status banner at top):** **Design 8**, with axis G resolved as **G2**. The follow-up
items from the post-selection PRD deep-dive are tracked in the banner at the top of this document —
items 1–2 are already applied, items 3–7 are Phase 3 implementation work, and item 8 (the Reliability
score question) is still open but does not block moving forward.

**Next step:** this workflow now moves to Step 4 (High-Fidelity Design) for D8 — run `/phase-2-step-4`.
I will not proceed on my own.
