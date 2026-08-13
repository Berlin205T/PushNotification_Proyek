# Phase 2 Step 2 — ATAM (Architecture Tradeoff Analysis Method)

> Assesses the designs from `02-design-step-1.md` (Step 1: Solution Proposal).
> Stack context: `00-context.md` · Analysis: `01-analyze.md` · The specification that overrides
> everything else: `../PUSH_NOTIFICATION_PRD.md`.

Status: **Step 2 revised — round-2 narrow re-run.** §§1–6 below covering Designs 1–6 are **unchanged**
from round 1 (including the original RT-6 finding, which predates and predicted this loop-back). This
revision adds ATAM coverage for **Design 7**, **Design 8**, and **Axis G** only, per the loop-back
scope fixed in `02-design-step-1.md` §6 "Next step" and `02-design-step-3-quality-attribute.md` §8.3
item 3 — Designs 1–6's entries below are not re-litigated.

Prerequisite satisfied: the Step 1 round-2 result exists and is complete (eight designs, seven
decision axes including the new axis G, an extended differentiation matrix). This document now covers
the ATAM for all eight designs plus axis G.

---

## 1. How ATAM works, and how I am applying it here

ATAM (SEI/Carnegie Mellon) does not pick a winner. What it produces is a **map of consequences**:
the points inside a design that, if changed, move the quality of the system — and the points where
improving one quality necessarily damages another. Picking a winner happens in Step 3, against
Quality Attributes you design yourself.

The four ATAM terms, used here with their precise meaning (not as loose synonyms):

| Term | Precise meaning | How to recognize it |
|---|---|---|
| **Sensitivity point** | A single decision or property where **a small change produces a large change in one quality** | "If this number/order/location changed, what breaks?" — the answer is one quality |
| **Tradeoff point** | A sensitivity point that touches **two or more qualities in opposite directions** | Improving A **necessarily** worsens B. Not merely "there are pros and cons" |
| **Risk** | A decision that **may** produce a bad outcome against the stated requirements | It has a nameable trigger condition |
| **Non-risk** | A decision that is **safe**, with its assumptions written down explicitly | Useful precisely because it stops us worrying about the wrong things |

**Numbering:** `SP` = sensitivity point · `TP` = tradeoff point · `R` = risk · `N` = non-risk.
A `G` prefix (e.g. `SP-G1`) means it applies to **all** designs.

**An honest limitation of this analysis.** ATAM is properly a workshop with many stakeholders
(architects, operations, product owners, QA), each contributing their own scenarios. Here there are
only you and me, and I derived the scenarios from numbers the PRD has already committed to. The
consequence: **scenarios from the newsroom and operations perspective are probably
under-represented** — for example, "how long can the newsroom wait between pressing send and the
notification arriving?" is a business question only you can answer, and the answer moves the
assessment of D2 significantly (see SP-D2.1). If you think a scenario is missing, add it before
Step 3.

---

## 2. Utility Tree — scenarios with checkable measures

Each scenario is written as: **trigger → environment → expected response → how it is measured.**
Priority is written as a pair of **(business importance, technical difficulty)** on an H/M/L scale
(High/Medium/Low) — the ATAM convention. Scenarios marked ⭐ are the decisive ones; those are the
ones analyzed in depth in §4.

### Branch: Performance & Scale

| # | Scenario | Response measure | Priority |
|---|---|---|---|
| ⭐ **S1** | The newsroom presses "send" for breaking news → 200,000+ devices | VPS RAM < 30 MB, CPU < 1%, **one** HTTP/2 request to FCM | (H, L) |
| ⭐ **S2** | A 1-to-1 send targeting 50,000 tokens | VPS RAM < 50 MB, CPU < 5%, read in chunks of 500, memory released per page | (H, M) |
| **S3** | The delay between the newsroom pressing send and the request reaching FCM | *No number in the PRD — see §6, R-G7* | (H, L) |
| **S13** | An admin opens `/admin/queue-status` during a broadcast | Fast response, **without** locking the worker (guaranteed by WAL mode) | (M, L) |

### Branch: Reliability & Delivery Guarantees

| # | Scenario | Response measure | Priority |
|---|---|---|---|
| ⭐ **S4** | The backend dies (PM2 restart) mid-broadcast, then comes back | No user receives the same notification twice | (H, H) |
| ⭐ **S5** | The FCM token rotates / the user reinstalls the app | The user still receives breaking news, and topic preferences (including mutes) are restored | (H, M) |
| **S6** | One user is logged in on two phones | Both phones receive 1-to-1 sends | (H, L) |
| ⭐ **S7** | 1000 expired tokens have accumulated when the 03:00 cron runs | All are deleted from RTDB **then** from SQLite, with no full scan of `/users` and no orphaned records | (M, M) |
| ⭐ **S8** | A push arrives while the app is *killed* on a Xiaomi/Oppo/Vivo/Transsion device | The BigPicture banner with 3 action buttons appears; article pre-sync completes in < 4 seconds | (H, H) |
| **S9** | The user taps "Mute Topic" while the app is *killed* | Unsubscribes from the topic in FCM **and** the state is persisted so it does not come back | (M, M) |
| **S10** | The user taps a notification while the app is *killed* (cold start) | Lands on the `Article` screen with the correct `articleId`, with no lost intents | (H, M) |

### Branch: Maintainability & Modifiability

| # | Scenario | Response measure | Priority |
|---|---|---|---|
| ⭐ **S11** | Notifee has to be replaced (the repository is archived — finding T2) | Number of files that must be touched | (M, H) |
| **S12** | The next developer adds a new notification type | Number of places that must change to keep both repositories consistent | (M, M) |
| **S14** | Fixing a bug in the save-to-inbox logic | Number of copies of that logic that must be fixed | (M, L) |

### Branch: Security

| # | Scenario | Response measure | Priority |
|---|---|---|---|
| ⭐ **S15** | Someone uses a modified APK or another user's credentials to write or delete someone else's tokens | Rejected by security rules or by the backend | (H, M) |
| **S16** | An outside party reads the token ↔ user identity mapping | Not readable without authorization | (M, L) |

### Branch: Verifiability (specific to this project)

| # | Scenario | Response measure | Priority |
|---|---|---|---|
| ⭐ **S17** | The agent finishes a piece of work; the user wants to prove it is correct | How much can be proven **without** a physical device and **without** network access (air-gapped sandbox) | (H, M) |

---

## 3. Sensitivity and tradeoff points that apply to ALL designs

Written once here so that §4 only contains what genuinely differentiates. Nothing in this section is
comparative material — choosing D1 or D6 does not change any of it in the slightest.

### SP-G1 — Data-only payload ↔ the `if (remoteMessage.notification) return` guard
This is a contract across two separate git repositories, and it is **binary**: entirely correct, or
entirely broken. If the backend includes a `notification` key → duplicate banner **and** all three
action buttons disappear. If the frontend forgets the guard → the same thing. Touches **S8**. There
is no half-correct state.

### SP-G2 — Where the background handlers are registered
`setBackgroundMessageHandler` and `notifee.onBackgroundEvent` must be at `index.js` root scope, not
inside a `useEffect`. In the wrong place, the handlers do not run when the app is *killed* — **the one
state that matters most** for Indonesian OEMs. Touches **S8, S9**.

### SP-G3 — The `POST_NOTIFICATIONS` declaration (gap G9)
Binary and devastating: without it, **no notification appears at all** on any Android 13+ device,
including Pixels. Touches **S8, S9, and S10** simultaneously. This is not a design differentiator; it
is the gate to the building.

### SP-G4 — The 4-second article pre-sync limit
The Android Headless JS budget. Exceed it and the OS kills the task. Touches **S8**.

### SP-G5 — `MAX_INBOX_ITEMS = 100`
Keeps MMKV serialization under 5 ms. Raise the number and you get main-thread jank at startup.

### SP-G6 — Notifee availability
The `invertase/notifee` repository is **archived**. It works today; it will not be fixed tomorrow.
Touches **S8, S11**.

### TP-G1 ⚠️ — Data-only payloads: rich notifications **versus** delivery resilience on aggressive OEMs
**This is the single most important finding of the entire ATAM, and the PRD is unaware of it.**

PRD §1 item 6 mandates **data-only** payloads so that Notifee can draw the BigPicture image and the
three action buttons. But data-only payloads carry a consequence the PRD never mentions anywhere:

- A **data-only** payload can only be displayed if the **app process is woken up** to run the
  JavaScript handler. If the OEM refuses to wake it (Doze, App Standby, the battery managers in
  MIUI/ColorOS/FuntouchOS), **no notification appears at all**.
- A payload with a `notification` key is drawn by Google Play Services **without running any app
  code**, making it far more resistant to OEM process killing — but at the cost of no action buttons
  and no BigPicture on Android.

So the PRD chooses **rich presentation** and pays for it with **delivery resilience** — in an app
whose entire reason for existing is "surviving aggressive Indonesian Android OEMs". Two PRD goals
pull in opposite directions (§1 "Context & Scale" versus §1 item 6).

Touches **S8** hardest, plus **S1** and **S5**. It applies identically to all six designs, so it is
**not a differentiator** — but it must be surfaced, because it is the one tradeoff that could make the
whole project feel like "we built it but the notifications often do not show up". Options for handling
it (not a decision for now): send data-only with `priority: high` and a short `ttl`, or introduce a
mixed mode where the most critical breaking news is sent with a `notification` key as a safety net
and loses its action buttons. Both need a Decision Log and grilling — raise it again in Step 3, or as
a seventh design if you want.

### TP-G2 — The ≤3-files-per-commit rule **versus** designs with a large surface
The PRD "IMPORTANT NOTE" makes file count a **real process cost**, not a preference. A design with
more files is not just slower to write — it is slower to review and more likely to end up as a branch
that never gets merged. Touches **S12** and the schedule overall. Presses hardest on D3 and D5.

### N-G1 — WAL mode for `/admin/queue-status`
`journal_mode = WAL` + `synchronous = NORMAL` genuinely resolves **S13** as-is, in every design.
Nothing to worry about here.

### N-G2 — Broadcasts via topic condition never touch the device list
FCM evaluates topic membership, on Google's infrastructure. So **S1 is structurally satisfied in all
six designs** — regardless of where tokens are stored. This matters: the debate over axes A, B, and C
**has nothing to do with broadcast performance**, only with the 1-to-1 path and with pruning.

### N-G3 — A force-stopped app cannot be saved by any design
If the user taps "Force stop", Android puts the package in the *stopped* state and FCM delivers
nothing until the app is opened again. That is OS behaviour. No design here can change it, so it must
not be used as an evaluation criterion.

### SP-G7 ⭐ — Axis G (added in the round-2 loop-back) only threatens the 1-to-1 path, not broadcasts
This needed checking rather than assuming, because the original RT-6 finding (§6) stated the business
impact broadly as "existing users stop receiving notifications." That is **broader than the evidence
supports**. Per **N-G2**, FCM topic-condition broadcasts are evaluated entirely against the device's
own topic subscriptions on Google's infrastructure — they never consult `/users` or `/pushRegistry` at
send time. So a legacy-schema user who has, at any point in the past, called `subscribeToTopic()`
**keeps receiving breaking news regardless of which axis-G option is chosen, or whether migration has
happened at all.** What axis G actually protects is narrower: **S2** (a targeted send must look up
"which token(s) belong to this uid" from *our* schema) and **S6** (multi-device consistency depends on
that same lookup finding every token). An un-migrated user is invisible to a 1-to-1 send only if the
lookup logic reads exclusively the new schema. **Revised business impact:** a targeted-notification
(comment-reply-style) regression for existing users, not a breaking-news one — real, but narrower than
first stated. This refinement does not change the recommendation to close axis G explicitly; it changes
what you are protecting when you do.

### TP-G3 — G2 (dual-read) removes the delivery gap ⟷ it is debt that must be deliberately deleted
Same shape as **TP-D6.2** (fidelity vs. correctness of what's being followed): a mitigation that is
only as good as the discipline to eventually remove it. G2 (§2.2 of Step 1) closes the gap SP-G7
describes for as long as the dual-read branch exists, at the cost of one more thing that has to be
tracked to completion and then deleted — if it is never deleted, it becomes permanent, silent
complexity in the send path. Moves **S2 ↑ S6 ↑ (during the transition) / S12 ↓ slightly (until the
branch is removed)**.

### N-G7 — Axis G's cost does not depend on axis B
It would be easy to assume the backend-owned designs (D3, D7, D8) make migration cheaper, since they
already centralize writes. They do not, meaningfully: in **every** design, the token lookup for a
1-to-1 send happens in backend code (whether reading via `orderByChild('uid')`, a direct
`/pushRegistry/<uid>` key, or a SQLite cursor) — so the G2 dual-read fallback is added to the same kind
of place regardless of who writes the record. This confirms, independently, what Step 3 §7 already
argued about axis B vs axis C: axis G, like axis C, is a genuinely separate decision from axis B, not
a consequence of it.

---

## 4. Per-design analysis

### Design 1 — "Send First, Queue as a Safety Net"
*Axes: A1 · B1 · C1 · D2 · E1 · F2*

**Architectural approach:** send inline within the request; `push_queue` as an idempotency ledger and
a place to catch failures; the app writes the device list; tokens are read from RTDB on demand; the
frontend shares one module.

#### Sensitivity points

- **SP-D1.1 — When the row is marked `completed`, relative to the FCM call.**
  The order is: write `pending` → send to FCM → mark `completed`. If the process dies **between**
  "FCM accepted it" and "the row was marked", a retry will send the same broadcast a second time —
  to hundreds of thousands of devices. The PRD's idempotency key protects against **duplicate
  requests**, not against **re-sending after partial success**. Touches **S4** (priority H,H). The
  window is narrow, but the damage is highly visible in public.
- **SP-D1.2 — Whether the `expired_tokens.user_id` column is populated.**
  D1's entire pruning strategy depends on this column. If an `Unregistered` failure is recorded
  without a `user_id` (for instance a token from the broadcast path, where we genuinely do not know
  the owner), that token **can never be deleted** and accumulates forever. Touches **S7**.
- **SP-D1.3 — The `.indexOn: "uid"` rule in the RTDB security rules.**
  Every 1-to-1 send uses `orderByChild('uid').equalTo(...)`. Without the index, RTDB scans the entire
  `/users` node for every send. Touches **S2** — and it can break the RAM < 50 MB NFR not because of
  our code but because of a missing database rule.

#### Tradeoff points

- **TP-D1.1 — The shortest breaking-news delay ⟷ the least visibility when something goes wrong.**
  Removing the queue step makes S3 as good as it can be, but `/admin/queue-status` becomes almost
  meaningless: `pendingJobs` contains only leftover failures, not a picture of the system. You will
  not be able to tell "everything is fine" from "everything is fine except one thing failed
  silently". Moves **S3 ↑ / S13 ↓** together.
- **TP-D1.2 — The smallest code surface ⟷ the least-exercised recovery path.**
  Recovery code that rarely runs is code that is rarely correct. Moves **S12 ↑ / S4 ↓**.

#### Risks

- **R-D1.1** — Failures fail silently. There is no worker routinely watching the queue, so a
  leftover `pending` row can sit for days with nobody noticing. *Trigger:* one network failure to FCM
  at a time when nobody is looking at `/admin/queue-status`.
- **R-D1.2** — Duplicate broadcast after a crash (from SP-D1.1). *Trigger:* a PM2 restart landing
  exactly in that narrow window.

#### Non-risks

- **N-D1.1** — S1 is structurally safe (see N-G2), and D1 is the design that puts the least between
  the newsroom and FCM.
- **N-D1.2** — One place stores tokens (RTDB only), so the entire "two copies drifting apart" class
  of bugs **does not exist** here.

---

### Design 2 — "Everything Through the Queue, One Worker"
*Axes: A1 · B1 · C1 · D1 · E1 (+ Notifee adapter) · F2*

**Architectural approach:** the endpoint only writes a queue row and returns `202`; a single worker
(a recursive `setTimeout` tick) drains the queue in order; Notifee is only ever called through one
adapter file.

#### Sensitivity points

- **SP-D2.1 ⭐ — The worker tick interval.**
  This number **directly becomes** the breaking-news delay. A 1-second tick means an imperceptible
  delay but the worker wakes 86,400 times a day for a queue that is usually empty. A 30-second tick
  means near-zero CPU but breaking news can be held for half a minute. There is no number in the PRD,
  so we will be inventing it — and it is the only number in the whole project that moves **S3**
  linearly. **This is the sharpest sensitivity point in the entire design set.**
- **SP-D2.2 ⭐ — One worker, one queue, one ordering.**
  A single 1-to-1 job targeting 50,000 tokens is 100 chunks × 500. While the worker is working
  through it, **breaking news behind it waits**. Touches **S1/S3 ⟷ S2** simultaneously. Every
  mitigation (two queues, row priorities, or having the worker yield after N chunks to check a
  priority queue) adds complexity — and if added, D2 gradually turns into D5.
- **SP-D2.3 — Discipline around the Notifee adapter.**
  The adapter's value collapses entirely the moment **a single** file imports `notifee` directly.
  Touches **S11**. This is a human sensitivity point rather than a technical one — which is exactly
  why it leaks easily.
- **SP-D2.4** — Same as SP-D1.2 (`expired_tokens.user_id`) and SP-D1.3 (`.indexOn`).

#### Tradeoff points

- **TP-D2.1 ⭐ — Recoverable and observable ⟷ breaking-news delay.**
  Everything that makes D2 good (one path, the queue as the truth, automatic recovery after a
  restart, an honest `/admin/queue-status`) is paid for by inserting a waiting step in front of a
  product literally called *breaking* news. Moves **S4 ↑ S13 ↑ / S3 ↓**. This is the exact inverse of
  TP-D1.1 — D1 and D2 are the two ends of the same axis.
- **TP-D2.2 — Code uniformity ⟷ failure isolation.**
  One path for every kind of send is easy to understand (**S12 ↑**), but it means a problem in the
  personal lane can hold up the breaking-news lane (**S1 ↓**). You cannot have both uniformity and
  isolation.

#### Risks

- **R-D2.1** — A large 1-to-1 blast coinciding with breaking news → the headline is minutes late.
  *Trigger:* one big regional event generating many comment replies at once.
- **R-D2.2** — The single worker dies silently (an uncaught exception inside the tick) → the queue
  stops moving with no error surfacing. *Trigger:* one malformed payload. This needs a watchdog,
  which again adds code.

#### Non-risks

- **N-D2.1** — Recovery after a backend restart needs no special code path; it is the normal path
  that runs every day. That is what makes **S4** strongest in D2.
- **N-D2.2** — `/admin/queue-status` (F8) is genuinely useful here rather than decorative.

---

### Design 3 — "The Backend Owns the Device List"
*Axes: A2 · B2 · C2 · D1 · E1 · F2*

**Architectural approach:** the app has no write access to push data; backend endpoints write to
`/pushRegistry/<uid>` **and** to the SQLite `device_tokens` table; 1-to-1 sends use a 500-row cursor
straight from SQLite.

#### Sensitivity points

- **SP-D3.1 ⭐⭐ — The order of the RTDB and SQLite writes, and what happens if the second one fails.**
  There is no transaction spanning two different systems. The ordering determines the failure mode,
  and both are bad in different ways:
  - RTDB first, SQLite fails → the token **exists** in RTDB but **not** in SQLite → that device never
    receives 1-to-1 sends, **with no symptom whatsoever**. No error, no log; the user simply
    "sometimes doesn't get notifications".
  - SQLite first, RTDB fails → the backend sends to a token that is not recorded in the source of
    truth → pruning will never find its owner.

  Touches **S6** and **S7**. This is the sharpest reliability sensitivity point in the whole set,
  because the failure is **silent** — and silent bugs are the most expensive kind to find in
  production.
- **SP-D3.2 ⭐ — Authentication on `POST /push/devices`.**
  Once token registration becomes an HTTP endpoint, that endpoint **must** prove the caller really is
  the user it claims to be (server-side Firebase ID token verification). Without it, D3 is actually
  **worse** for security than D1 — anyone could register a token against any uid. Touches **S15**.
  The backend repository already has auth precedents (`adminAuth.routes.ts`, `oauth2.routes.ts`), so
  it is doable — but it is work the other five designs do not have.
- **SP-D3.3 — Freshness of the SQLite copy.**
  Every time `device_tokens` lags behind RTDB, the 1-to-1 path sends to a picture of the past.
  Touches **S5, S6**.

#### Tradeoff points

- **TP-D3.1 ⭐ — The best security ⟷ the worst reliability and code surface.**
  This is the sharpest tradeoff point in the document. D3 is the only design where the RTDB security
  rules can simply say `".write": false` for all push data — S15 and S16 are solved structurally
  rather than by care. The price is paid exactly in reliability (SP-D3.1, silent failure), in code
  volume (endpoint + auth + table + synchronization), and, through TP-G2, in the process cost of
  ≤3-file commits. Moves **S15 ↑↑ S2 ↑ / S6 ↓ S12 ↓**.
- **TP-D3.2 — The fastest 1-to-1 path ⟷ possibly stale data.**
  Reading tokens from local SQLite is far faster than a round trip to RTDB (**S2 ↑**), but that speed
  comes precisely from the fact that it is **not** the source of truth (**S6 ↓**). This is the classic
  cache tradeoff: fast because it might be wrong.

#### Risks

- **R-D3.1** — A device silently drops off the 1-to-1 path (from SP-D3.1). *Trigger:* one unhandled
  SQLite write failure (disk full, file locked).
- **R-D3.2** — The token registration endpoint is spammed with junk → `device_tokens` bloats.
  *Trigger:* a public endpoint with no rate limiting.
- **R-D3.3 ⭐** — The largest code surface meets the ≤3-files-per-commit rule (TP-G2) → this is the
  design most likely not to finish within one iteration.

#### Non-risks

- **N-D3.1** — The only design that satisfies the PRD §7.2 phrase *"cursor-streamed from SQLite"*
  literally. If literalism matters, that has real value.
- **N-D3.2** — The `/pushRegistry/<uid>` node is keyed directly by uid, so it needs **no**
  `orderByChild('uid')` and no `.indexOn` at all. SP-D1.3 does not apply here.
- **N-D3.3** — Pruning always has a direct token → user path via `device_tokens`. **S7** is strong.

---

### Design 4 — "The Token Address Book"
*Axes: A1 + index node · B1 · C1 · D2 · E1 · F1*

**Architectural approach:** the app writes directly as in D1, plus one small node
`/tokenOwners/<token> : "<push-key>"`; broadcasts are sent inline (D2-style); pre-sync reuses
`src/systems/news`.

#### Sensitivity points

- **SP-D4.1 ⭐ — Atomicity of the `fcmTokens` and `tokenOwners` writes.**
  Both paths **must** be written in a single multi-path `update()`. If they are written as two
  separate calls and the second fails, the index points somewhere wrong or nowhere — and pruning
  either deletes the wrong thing or nothing at all. Touches **S7**. **The good news:** RTDB does
  support atomic multi-path updates in a single call, so the mitigation is cheap and available — all
  it needs is the discipline to use it. This is a sensitivity point that already has its antidote.
- **SP-D4.2 ⭐ — Reusing `src/systems/news` inside Headless JS.**
  This is the least-proven decision in all of Step 1. The existing GraphQL path was built for a
  fully-running app context; inside Headless JS it must (a) fit within the 4-second budget alongside
  DNS resolution and TLS, and (b) not drag too much code into the background process. Touches **S8**
  directly, and **SP-G4**. **Cannot be verified in the sandbox** — only on your phone.
- **SP-D4.3 — Who may read `/tokenOwners`.**
  This node is the token ↔ user identity mapping in its most naked form. If its rules are loose, it
  is more dangerous than storing tokens inside the user record. Touches **S16**.

#### Tradeoff points

- **TP-D4.1 ⭐ — Zero duplication of article-fetch code ⟷ background time-budget risk.**
  Reusing `src/systems/news` is the correct choice by maintenance principles (**S12 ↑**, and aligned
  with AGENTS.md §4A), but it puts code that was never designed for background execution into the
  tightest execution window this system has (**S8 ↓**). This tradeoff is unique to D4 — the other
  five buy their way out with a little duplication.
- **TP-D4.2 — The most robust pruning ⟷ one more node to keep consistent.**
  `tokenOwners` solves S7 even when `expired_tokens.user_id` is empty — the weakness that undermines
  D1 and D2. But it introduces derived data that can drift (SP-D4.1). Moves **S7 ↑ / S6 ↓** slightly.

#### Risks

- **R-D4.1 ⭐** — Article pre-sync over GraphQL exceeds 4 seconds on rural mobile networks → the
  article is not stored, and worse, the Headless JS task is killed by the OS partway through.
  *Trigger:* a slow network, which in this app's target market is not an edge case but the normal
  case.
- **R-D4.2** — A stale index after the user switches devices repeatedly. *Trigger:* non-atomic writes
  (SP-D4.1) or a deletion that touches only one of the two paths.

#### Non-risks

- **N-D4.1** — There is no second database. All of D3's "two systems drifting" bug classes do not
  apply here; what exists is derived data inside **one** database, which can be fixed atomically.
- **N-D4.2** — Breaking-news delay is as good as D1 (broadcasts are sent inline).

---

### Design 5 — "Two Separate Lanes"
*Axes: A1 · C2 (personal lane) · D1 (personal) + D2 (broadcast) · B1 · E1 · F2*

**Architectural approach:** the breaking-news lane has no worker queue and no tokens at all; the
personal lane has a full queue plus a lazily-populated `device_tokens` copy.

#### Sensitivity points

- **SP-D5.1 ⭐ — The boundary between the two lanes.**
  As long as that boundary holds, the breaking-news lane **structurally cannot** be held up by
  anything happening in the personal lane — this solves SP-D2.2 by design rather than by tuning. But
  the moment one feature needs both (say, "send breaking news, but not to users who already read the
  article"), the boundary leaks and we have two half-connected systems. Touches **S1, S2, S12**.
- **SP-D5.2 ⭐ — The rule for when the lazy copy is considered stale.**
  This is a cache with no explicit invalidation. A user who adds a new phone **after** their copy was
  made will not receive 1-to-1 sends on that phone until something refreshes the copy. It is not in
  the PRD and not in Step 1 — this number/rule has to be invented by us, and it directly determines
  **S6**.
- **SP-D5.3 — Two failure behaviours to explain to the next developer.**
  The broadcast lane fails the way D1 does (silently); the personal lane fails the way D2 does (the
  queue backs up). Touches **S12**.

#### Tradeoff points

- **TP-D5.1 ⭐ — Isolating the most critical path ⟷ two mental models to maintain.**
  This is the most direct mapping from the PRD's NFR budgets (which genuinely differ: <30 MB/<1% vs
  <50 MB/<5%) onto real module boundaries. The price: the next developer must hold two pictures of
  the system in their head rather than one. Moves **S1 ↑↑ S2 ↑ / S12 ↓**.
- **TP-D5.2 — The lazy copy saves up-front copying ⟷ it introduces a "copied yet?" state.**
  It avoids copying hundreds of thousands of tokens that may never be used (**S2 ↑**), at the price of
  one extra state to reason about on every code change (**S6 ↓ S12 ↓**).

#### Risks

- **R-D5.1 ⭐** — A cache with no clear staleness rule produces the hardest bug to trace in the whole
  set: "this user doesn't get notifications on their new phone, but every log says success".
  *Trigger:* SP-D5.2 not being decided explicitly up front.
- **R-D5.2** — Two lanes + a lazy copy + a queue is the design with the most concepts, colliding with
  this workflow's hard constraint ("avoid overengineering") and with TP-G2.

#### Non-risks

- **N-D5.1** — **S1 is strongest here**, not because of optimization but because the broadcast lane
  has nothing in it that could slow it down.
- **N-D5.2** — The PRD's NFR budgets map one-to-one onto module boundaries; if a budget is ever
  breached, it is obvious which module to look at.

---

### Design 6 — "As Close to the PRD Text as Reality Allows"
*Axes: A1 · B1 · C1 · D1 · E2 · F2*

**Architectural approach:** follow §7.1–§7.4 as written (queue, worker, 500-row cursor,
`/admin/queue-status`, 30-item cron); the frontend duplicates the save-to-inbox logic in `index.js`
and in the context exactly as §6.1/§6.2 write it; Notifee is called directly.

#### Sensitivity points

- **SP-D6.1 ⭐⭐ — Duplicated inbox logic in two places.**
  Bug fixes have to be made twice. Forgetting one place produces a bug that **only appears when the
  app is killed** — the state that is hardest for you to test, least likely to be noticed, and most
  important for this product. Touches **S8, S9, S14**. This is the sensitivity point with the most
  lopsided "cost to avoid : cost if it happens" ratio in the whole document: avoiding it costs one
  shared file.
- **SP-D6.2 ⭐ — Notifee called directly from many files.**
  The SP-G6 risk (archived repository) is spread across four providers plus `index.js` instead of
  being collected in one file. Touches **S11** — and S11 has difficulty **H**.
- **SP-D6.3 — The mandatory correction to the §7.3 pseudo-code.**
  The full user-collection scan inside the chunk loop (problem G8) **must** be replaced. Otherwise the
  code violates the PRD's own RAM NFR. Ironically, even the "most literal" design cannot be literal
  here. Touches **S7**.
- **SP-D6.4** — Same as SP-D1.3 (`.indexOn: "uid"`), and it bites harder in D6 because the pruning
  path **also** uses the same query, not just the send path.

#### Tradeoff points

- **TP-D6.1 ⭐ — The lowest process cost ⟷ the highest killed-state bug risk.**
  This is the tradeoff most easily misjudged, because both sides are real and measured in different
  units. Left side: the fewest Decision Logs, the easiest line-by-line audit against the PRD, the
  lowest chance of rejection at review — and the PRD "IMPORTANT NOTE" makes that a genuine cost, not a
  preference. Right side: the frontend duplication (SP-D6.1) places debt in exactly the darkest
  corner. Moves **conformance ↑↑ / S8 ↓ S11 ↓ S14 ↓**.
- **TP-D6.2 — Fidelity to the text ⟷ the quality of the text being followed.**
  Fidelity is only valuable if what you are following is correct. In three places the PRD text is
  **not** correct for this repository (G4's non-existent endpoint, G7's `App.jsx`, G8's full scan), so
  D6 still has to deviate — just less. What needs deciding: is "deviating less" a value in itself, or
  merely a side effect?

#### Risks

- **R-D6.1 ⭐** — The two copies of the inbox logic drift apart over time, and the symptom only shows
  up on a user's phone in the killed state. *Trigger:* one bug fix applied in only one place — the
  most ordinary scenario in code maintenance.
- **R-D6.2** — If Notifee has to be replaced, the change surface is spread out (SP-D6.2), precisely
  where our verification ability is weakest (**S17**).

#### Non-risks

- **N-D6.1** — Auditing against the PRD is cheapest here. On a project with a per-deviation Decision
  Log obligation, that is a real, measurable process value.
- **N-D6.2** — All of D2's backend strengths apply here too (the queue as the main path: **S4 ↑
  S13 ↑**), because D6's backend axes are identical to D2's.

---

### Design 7 — "Backend-Owned, Single Source of Truth, Inline Send" *(added — round-2 loop-back)*
*Axes: A2 · B2 · C1 · D2 · E1 · F2 · G*

**Architectural approach:** the app has no write access to push data (like D3); the backend writes
`/pushRegistry/<uid>` and **only** `/pushRegistry/<uid>` — there is no SQLite `device_tokens` table.
Broadcasts are sent inline with `push_queue` as a safety net (like D1); 1-to-1 sends stream tokens
directly from RTDB by uid.

This design exists specifically to test the combination Step 3 §7 found the round-1 set never tested:
**B2 without C2.**

#### Sensitivity points

- **SP-D7.1 ⭐⭐ — Authentication on `POST /push/devices` / `POST /push/topics`.**
  Identical in nature and severity to **SP-D3.2**: once registration is an HTTP endpoint, it must
  verify the caller's Firebase ID token server-side, or D7 becomes **worse for security than every
  design where the client writes directly** — anyone could register a token against any uid. Touches
  **S15**. This is *more* load-bearing here than in D3: D3 at least still has a SQLite copy that could
  theoretically be cross-checked; D7 has exactly one record of the truth, so a compromised write path
  compromises the only copy that exists.
- **SP-D7.2 — Same as SP-D1.1 — the completed-row race on broadcasts.**
  Inherited via axis D2 (queue as safety net, not main path): if the process dies between "FCM
  accepted the broadcast" and "the row is marked `completed`", a retry re-sends to hundreds of
  thousands of devices. Touches **S4**.
- **SP-D7.3 ⭐ — Reading many uids' tokens has no single SQL-style cursor.**
  A2 gives direct key access (`/pushRegistry/<uid>/fcmTokens`, no query needed) — strictly better than
  D1/D2/D4/D5/D6's reliance on `orderByChild('uid')`. But for a **large targeted segment** (the S2
  scenario: 50,000 tokens across many uids), C1 means the backend issues many parallel direct-key
  reads, not one paginated SQL `LIMIT/OFFSET` scan the way D3 can. For the common case — a single
  comment-reply notification to one uid — this costs nothing. Touches **S2**.

#### Tradeoff points

- **TP-D7.1 ⭐⭐ — Single-source-of-truth simplicity ⟷ large-batch read cost.**
  This is the honest price of closing the B2/C2 bundling gap: you cannot get D3's SQL-cursor speed on
  a large targeted batch **and** avoid keeping a second copy of every token. D7 chooses no-second-copy;
  D3 chose cursor speed. Moves **S6 ↑ (no drift, unlike D3) / S2 slightly ↓ versus D3, though still ↑
  versus D1/D2's uncached `orderByChild` scan.** This is the central finding of Design 7's ATAM entry:
  the round-1 "Security ⟷ Reliability" tradeoff (TP-D3.1) is genuinely resolved by decoupling B2 from
  C2, but it is not resolved *for free* — the cost simply moves to a narrower, more specific place
  (large-batch read latency) instead of showing up as a silent correctness bug.
- **TP-D7.2 — Same shape as TP-D1.1 — shortest breaking-news delay ⟷ least visibility on failure.**
  Inherited via axis D2: `/admin/queue-status` is close to decorative here (only leftover failures show
  up in it), same tradeoff D1 makes. Moves **S3 ↑ / S13 ↓**.

#### Risks

- **R-D7.1** — Same shape as R-D1.1/R-D1.2 (silent leftover `pending` row; duplicate broadcast in the
  SP-D7.2 window), inherited via axis D2.
- **R-D7.2 ⭐** — Endpoint auth missing or implemented incorrectly (SP-D7.1). Unlike D3, there is no
  partial-credit failure mode here — get this wrong and D7 is simultaneously the least secure design
  **and** the one with the largest new attack surface (two new endpoints), because there is nothing
  else backing up the single copy of the data.

#### Non-risks

- **N-D7.1** — Same as **N-D3.2**: `/pushRegistry/<uid>` is keyed directly by uid, so no
  `.indexOn: "uid"` is needed and SP-D1.3/SP-D6.4 do not apply.
- **N-D7.2 ⭐⭐ — This is the headline finding.** Unlike D3, there is **no second copy of tokens
  anywhere**, so **SP-D3.1 (the sharpest reliability sensitivity point in the whole round-1 set) does
  not exist for this design.** A device cannot silently drop off the 1-to-1 path because there is only
  one place it could be recorded in the first place. This is exactly the property Step 3 §7.1's
  illustrative projection assumed without a design to back it up — D7 is that design, written out.
- **N-D7.3** — Pruning always has a direct, single-hop path from a failed send to the record that must
  be deleted (the uid is already known from the registry read that produced the token) — no dependency
  on an optional `expired_tokens.user_id` column (unlike D1/D2) and no separate derived index to keep
  atomic (unlike D4's `tokenOwners`, SP-D4.1). **S7** is as strong as D4's, achieved more simply.

---

### Design 8 — "Backend-Owned, Single Source of Truth, Queued + Adapter" *(added — round-2 loop-back)*
*Axes: A2 · B2 · C1 · D1 · E1 (+ Notifee adapter) · F2 · G*

**Architectural approach:** identical write path to D7 (backend-owned, `/pushRegistry` only, no SQLite
copy). Every send — broadcast or 1-to-1 — goes through one queue and one recursive-`setTimeout` worker
(D2's axis-D choice), and every Notifee call goes through one adapter file (D2's Notifee-adapter
choice).

#### Sensitivity points

- **SP-D8.1 ⭐⭐ — Same as SP-D7.1 — endpoint auth is equally non-negotiable here.** Nothing about
  routing sends through a queue changes the stakes of this sensitivity point; it is identical to D7's.
- **SP-D8.2 ⭐ — Same as SP-D2.1 — the worker tick interval.** Inherited via axis D1: this is still the
  sharpest **S3**-moving number in any queue-first design, and the PRD supplies no value for it.
- **SP-D8.3 ⭐ — Same as SP-D2.2 — one worker, one queue, one ordering.** A large 1-to-1 job still holds
  up breaking news behind it in the same worker. Touches **S1/S3 ⟷ S2**.
- **SP-D8.4 — Same as SP-D2.3 — adapter discipline.** The Notifee adapter's value collapses the moment
  one file imports `notifee` directly. Touches **S11**.
- **SP-D8.5 — Same as SP-D7.3 — no SQL-style cursor for a large targeted batch.** Inherited via C1;
  identical reasoning to D7.

#### Tradeoff points

- **TP-D8.1 ⭐ — Same shape as TP-D2.1 — recoverable and observable ⟷ breaking-news delay.** Inherited
  via axis D1. Moves **S4 ↑ S13 ↑ / S3 ↓**.
- **TP-D8.2 — Same as TP-D7.1 — single-source-of-truth simplicity ⟷ large-batch read cost.** Inherited
  via C1; identical reasoning to D7.
- **TP-D8.3 ⭐⭐ — Compounding prerequisites: the design with the fewest structural weaknesses has the
  most operational preconditions that must hold simultaneously.**
  D8 is the design Step 3 §7.1 projected at 9/10 — the highest of any design, old or new. But that
  ceiling is conditional on **three independent things all being done correctly at once**: endpoint
  auth (SP-D8.1, protects S15), Notifee-adapter discipline (SP-D8.4, protects S11), and a
  well-chosen tick interval (SP-D8.2, protects S3). None of these is itself a structural risk — each
  has a known mitigation — but D8 is the only design in the set whose strong score depends on **all
  three holding together**. A simpler design like D1 depends on fewer preconditions and is therefore
  more *predictable*, even though its ceiling is lower. This is not a reason to avoid D8; it is a
  reason to treat its high Step 3 score as **conditional**, the same way D3's Security score of 4 was
  explicitly conditional on SP-D3.2 (see `02-design-step-3-quality-attribute.md` §6.5).

#### Risks

- **R-D8.1** — Same as R-D7.2 — endpoint auth missing or wrong (SP-D8.1).
- **R-D8.2** — Same as R-D2.2 — the single worker dies silently on an uncaught exception, and the queue
  stops moving with no error surfacing.
- **R-D8.3 ⭐ — A large targeted batch is slow for two independent reasons that now compound.** SP-D8.5
  means a large batch is already slower to read than D3's SQL cursor; SP-D8.3 means that same slow job
  blocks breaking news behind it in the one worker. Neither reason is unique to D8 (D2 already combines
  a single worker with RTDB-based reads, via SP-D2.4's `orderByChild` scan), but D8 is the first design
  where *both* the batch-read cost (C1) and the head-of-line blocking (D1) are simultaneously present
  **and** neither is mitigated by the other design's usual compensations. *Trigger:* a targeted segment
  large enough to matter (thousands of uids) arriving shortly before or during a breaking-news event.

#### Non-risks

- **N-D8.1** — Same as N-D7.1/N-D3.2 — direct uid key, no `.indexOn: "uid"` needed. This is a genuine
  improvement over D2, which (via SP-D2.4) still depends on that index.
- **N-D8.2 ⭐⭐ — Same headline finding as N-D7.2** — no second copy of tokens, so SP-D3.1 does not
  exist for this design either.
- **N-D8.3** — Same as N-D2.2 — `/admin/queue-status` is genuinely meaningful here, not decorative,
  because the queue is the main path (axis D1).

---

## 5. Summary: the tradeoff and sensitivity map

### 5.1 The sharpest sensitivity point per design

| Design | Main sensitivity point | Quality moved | Mitigable? |
|---|---|---|---|
| **D1** | When the row is marked `completed` (SP-D1.1) | Reliability (S4) | Partly — the window cannot be removed |
| **D2** | Tick interval + single worker (SP-D2.1/2.2) | Delay (S3) ⟷ throughput (S2) | Yes, but the mitigation turns D2 into D5 |
| **D3** | RTDB↔SQLite write order (SP-D3.1) | Reliability (S6, S7) | Hard — there is no cross-system transaction |
| **D4** | `src/systems/news` in Headless JS (SP-D4.2) | S8, and unverified | Yes — switch to a thin fetch (i.e. become F2) |
| **D5** | The staleness rule for the lazy copy (SP-D5.2) | S6 | Yes, if decided explicitly up front |
| **D6** | Duplicated inbox logic (SP-D6.1) | S8, S9, S14 | Yes — and the mitigation is cheap (one shared file) |
| **D7** *(new)* | No SQL cursor for large targeted batches (SP-D7.3/TP-D7.1) | S2, moderately | Yes, if targeted batches are rare — otherwise inherent to C1 |
| **D8** *(new)* | Compounding prerequisites — auth + adapter + tick interval all at once (TP-D8.3) | S15, S11, S3 simultaneously | Yes individually, but all three must hold together |

### 5.2 Tradeoff points, read as axes

Three real tradeoff axes emerged in round 1; the two new designs land on them as follows, and a fourth
axis specific to the B2·C1 combination emerges in round 2:

**Axis 1 — Delivery delay ⟷ Recoverable & observable**
```
D1 ── D4 ── D7 ─────── D5 ──────────── D6 ── D2 ── D8
send inline                                everything queued
lowest delay                               best recovery & observability
```

**Axis 2 — Security & code surface**
```
D1 ─ D2 ─ D4 ─ D6 ──────── D5 ──────────── D3 ── D7 ── D8
client writes                          backend writes
least code                       structural security, most code, but D7/D8 avoid D3's second table
```

**Axis 3 — PRD conformance ⟷ Maintainability**
```
D6 ────────── D1 ─ D2 ─ D5 ── D7 ─ D8 ────────── D3/D4
most faithful to the text                       deviates most
debt in the frontend                            debt in the process (Decision Logs)
```

**Axis 4 (new, round 2) — SQL-cursor literalism ⟷ single-source-of-truth simplicity**
```
D3 ──────────────────────────────── D7 ── D8 ── (D1/D2/D4/D5/D6, N/A — different axis-A choice)
literal §7.2 SQLite cursor           one copy, no drift, but batch reads cost more
```
This axis only exists because D7/D8 exist — round 1 had no design that isolated it. It is the direct
arithmetic expression of **TP-D7.1/TP-D8.2**.

**The important thing to read from these four axes:** no design sits at the good end of all of them —
not even D7 or D8, which is itself informative. D7/D8 resolve Axis 2 far better than D1/D2/D4/D5/D6
without D3's Axis-3 cost, but they pay for it on the new Axis 4, and D8 additionally carries TP-D8.3's
compounding-prerequisites cost that no other design has in that specific shape. This is precisely why
Step 3 must be re-run rather than assumed: closing one gap (B2/C2 bundling) surfaced a new, smaller one
(Axis 4), and only weighted scoring against **your** Quality Attributes can say whether that trade is
worth it.

### 5.3 Scenario × design matrix (relative strength, not scores)

Read this as relative between designs for the same scenario, **not** as absolute values. This is raw
material for Step 3, not the result of Step 3.

| Scenario | D1 | D2 | D3 | D4 | D5 | D6 | D7 | D8 |
|---|---|---|---|---|---|---|---|---|
| S1 Broadcast 200k (RAM/CPU) | strong | medium¹ | strong | strong | **strongest** | medium¹ | strong | medium¹ |
| S2 1-to-1 50k tokens | medium | medium | **strongest** | medium | strong | medium | medium⁹ | medium⁹ |
| S3 Breaking-news delay | **strongest** | weakest | medium | **strongest** | strong | weakest | **strongest** | weakest |
| S4 Recovery after crash | weak | **strongest** | strong | weak | strong | **strongest** | weak | **strongest** |
| S5 Token rotation / reinstall | medium | medium | strong | medium | medium | medium | strong | strong |
| S6 Multi-device | strong | strong | **weak²** | strong | medium² | strong | strong | strong |
| S7 03:00 pruning | medium³ | medium³ | strong | **strongest** | strong | weak⁴ | **strongest** | **strongest** |
| S8 Killed-state + rich banner | medium | strong⁵ | medium | **weak⁶** | medium | **weakest⁷** | medium | strong⁵ |
| S11 Replacing Notifee | medium | **strongest**⁵ | medium | medium | medium | **weakest** | medium | **strongest**⁵ |
| S12 Developer adds a feature | **strongest** | strong | weak | strong | weak | medium | medium | medium |
| S13 Queue observability | weak | **strongest** | strong | weak | strong | **strongest** | weak | **strongest** |
| S15 Write security | medium | medium | **strongest** | medium | medium | medium | **strongest** | **strongest** |
| S17 Verifiable in the sandbox | strong | strong | **strongest**⁸ | medium | strong | strong | **strongest**⁸ | **strongest**⁸ |

¹ due to head-of-line blocking (SP-D2.2), not VPS load · ² silent failure (SP-D3.1) / lazy copy
(SP-D5.2) · ³ depends on `expired_tokens.user_id` (SP-D1.2) · ⁴ the pruning path also goes through a
query (SP-D6.4) · ⁵ Notifee adapter · ⁶ GraphQL pre-sync in Headless JS (SP-D4.2) · ⁷ duplicated
inbox logic (SP-D6.1) · ⁸ the most that can be proven via `curl` without a phone · ⁹ direct uid-key
reads (no `.indexOn` needed, better than D1/D2's query scan) but many parallel reads instead of one
SQL cursor for a large batch (SP-D7.3/SP-D8.5) — better than D1/D2, weaker than D3.

**Reading D7/D8 against D3 specifically:** D7 and D8 beat D3 on S6 (no drift) and match or beat it on
S7 (pruning) and S15 (security), at the cost of S2 (D3's literal SQL cursor still wins on very large
batches). Against D1/D2/D4/D5/D6, D7/D8 win decisively on S15 and tie-or-win on S6/S7, at the cost of
requiring SP-D7.1/SP-D8.1's endpoint auth as a hard prerequisite that those five designs do not carry.

---

## 6. Risk themes and their business impact

ATAM closes by grouping individual risks into themes and connecting them to business goals. Six
themes emerged. **Five of them apply to every design** — which means five of this project's six
biggest risks **will not go away no matter which design you choose in Step 3.** That is an important
finding in itself.

### RT-1 ⭐⭐ — Rich presentation is paid for with delivery resilience (all designs)
From **TP-G1**. The PRD mandates data-only payloads for action buttons and hero images, and the
consequence is that notifications only appear if the OEM allows the app process to be woken. This app
is built precisely for the market with the most aggressive process-killing OEMs.
**Business impact:** breaking news may not arrive on some devices, and the symptom will look like
"the system works sometimes" rather than a bug you can point at.
**Suggested action:** raise this in Step 3 as a Quality Attribute of its own ("notifications actually
arrive"), or consider a seventh design with a mixed mode. That is your decision, not mine.

### RT-2 — A frozen, unverified frontend foundation (all designs)
From **SP-G6, R-D6.2, S11, S17**. Notifee is archived, and its compatibility with RN 0.81.6 + New Arch
+ targetSdk 36 has never been proven on a real device.
**Business impact:** if it fails, what is cancelled is not one design but the entire frontend side of
all six.
**Action:** Variant D in Phase 1 §10 (a verification gate early in Phase 3) closes this theme. The
Notifee adapter (Variant B, already part of D2) closes the rest.

### RT-3 — Verification can only happen in your hands (all designs)
From **S17**. The sandbox is air-gapped: everything touching FCM, RTDB, GraphQL, and all killed-state
behaviour can only be proven on your machine or phone.
**Business impact:** every design has an "unverified stretch of work", and the length of that stretch
is a real schedule risk.

### RT-4 — There are no RTDB security rules yet (all designs, with differing weight)
From **SP-D1.3, SP-D3.2, SP-D4.3, SP-D7.1, SP-D8.1, S15, S16**. There is no rules file in either
repository. This is not only a security matter — **a missing `.indexOn: "uid"` is a performance
problem** that can break the RAM NFR in five of the eight designs (D1, D2, D4, D5, D6 — D3, D7, and D8
key by uid directly and never need it, per N-D3.2/N-D7.1/N-D8.1).
**Business impact:** two classes of failure (data leakage and a RAM budget breach) originate from one
file that does not exist yet.
**Round-2 note:** D7 and D8 make this theme *sharper*, not weaker — because they have no SQLite copy
to fall back on, a rules mistake (or an unverified endpoint per SP-D7.1/SP-D8.1) compromises the
**only** copy of the data that exists, where in D3 there is at least a second, differently-shaped
record.
**Action:** make it a Phase 3 prerequisite, alongside restoring `AGENTS.md`.

### RT-5 — "At least once" delivery can mean twice (all designs)
From **SP-D1.1**. The PRD's idempotency key protects against duplicate jobs, not against re-sending
after FCM has accepted but the row has not yet been marked done.
**Business impact:** a duplicate notification to hundreds of thousands of people is a highly visible
event.
**Action:** shrink the window (mark `processing` with a timestamp before sending, and do not
auto-retry a row already in `processing` — require human confirmation). It cannot be eliminated
entirely without support from the FCM side.

### RT-6 ⭐ — Migration of existing users was never designed (all designs) — **status: closed by loop-back, decision still open**
Phase 1 §9.1 #1 noted *"a backfill strategy for existing users is required"*, and then **not one of
the six round-1 Step 1 designs addressed it.** That was a real hole in Step 1, not in the ATAM — and it
is the reason this loop-back happened.

**Resolved:** `02-design-step-1.md` §2.2 now defines **Axis G** with three concrete options (G1 lazy,
G2 dual-read expand/migrate/contract, G3 eager backfill). **SP-G7/TP-G3/N-G7** above refine the
original blast-radius estimate: axis G protects **S2/S6** (1-to-1 delivery, multi-device consistency),
not **S1** (broadcasts are unaffected — N-G2). **Still open:** which of G1/G2/G3 to take is a Step 3
decision, same as every other axis — this ATAM does not pick one.
**Business impact (revised, narrower than originally stated):** get it wrong and some **existing
users** stop receiving *targeted* notifications (comment-reply-style) after release — real, but it is
not the blanket "stops receiving notifications" originally feared, because breaking-news delivery does
not depend on this schema at all.

---

## 7. What this ATAM does NOT decide

- **No winner, no scores, no design recommendation.** That is Step 3, with Quality Attributes you
  design yourself. If I concluded here, Step 3 would only confirm my conclusion.
- **No concrete numbers** for the tick interval (SP-D2.1) or the copy staleness rule (SP-D5.2) — both
  need business input from you.
- **No diagrams.** Those are Steps 4 and 5.
- **No code and no repository files touched.** This document is the only artifact.

## 8. What I need from you before Step 3

1. ~~A decision on RT-6 (migration of existing users)~~ — **done.** The loop-back happened; axis G
   exists in `02-design-step-1.md` §2.2 and is analyzed above (SP-G7/TP-G3/N-G7, RT-6 status update).
   What is still open is **which** of G1/G2/G3 to take — that is a Step 3 scoring question, not one
   this ATAM answers.
2. **Your position on RT-1 (data-only vs OEM resilience):** does "notifications actually arrive"
   deserve to be a Quality Attribute of its own in Step 3? Your answer would shift the weighting
   significantly. Still open, unchanged by this round.
3. **One piece of business input:** how much delay is still acceptable between the newsroom pressing
   "send" and the notification reaching a reader's phone (scenario S3)? That number decides whether
   TP-D1.1/TP-D2.1/TP-D7.2 is won by an inline design (D1/D4/D7) or a queued one (D2/D6/D8) — and it is
   not in the PRD. Still open.
4. **New in round 2 — how much weight does the Axis-4 tradeoff deserve?** (§5.2: SQL-cursor literalism
   vs. single-source-of-truth simplicity.) D7/D8 close the Security/Reliability conflict Step 3 §7
   found, but only by accepting slower large-batch reads than D3. Step 3's rubric (§3 of
   `02-design-step-3-quality-attribute.md`) does not currently have a criterion that scores this
   directly — it may already be captured under Reliability, or it may need its own line. Worth
   deciding before scoring, not after.

The three items still open from Phase 1 §9.2 (the VPS Node version, the Notifee verification gate,
and the `AGENTS.md` prerequisites) remain open and are unchanged by this ATAM.

---

**Next step:** review this round-2 ATAM addendum (Design 7, Design 8, axis G, and the extended summary
tables in §5). If a scenario is missing, a sensitivity point misread, or a risk theme needs adjusting,
say so now. Once satisfied, run `/phase-2-step-3` to re-score — per the loop-back's narrow scope, this
only needs to add Security/Maintainability/Reliability/Latency rows for D7 and D8 (using the same
rubric already defined in `02-design-step-3-quality-attribute.md` §3) plus a decision on axis G;
Designs 1–6's existing scores do not need to be recomputed. I will not proceed on my own.
