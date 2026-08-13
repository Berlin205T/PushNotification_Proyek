# Phase 2: Design — Push Notification System (Manado Post)

> This document is filled in progressively by Step 1 → Step 5. **Only Step 1 is filled in here**;
> Step 2 (ATAM) lives in its own file, `02-design-step-2-atam.md`; Step 3 (Quality Attribute scoring)
> lives in `02-design-step-3-quality-attribute.md`.
> Stack context: `00-context.md` · Analysis: `01-analyze.md` · The specification that overrides
> everything else: `../PUSH_NOTIFICATION_PRD.md`.

Status: **Design decided — D8 selected, axis G resolved as G2.** Designs 1–6 and the locked constraints
(§2.1) are unchanged from round 1. Designs 7–8 and axis G were added in the round-2 loop-back; the user
has since confirmed **Design 8** as the architecture to build and **G2** as the migration option (see
the decision note at the end of §2.2, and `02-design-step-3-quality-attribute.md` §8.5). Two small
corrections found during a PRD deep-dive on D8 are already applied below: the `fcmTokens` child-key
naming (was `tokens`) and the two-root-path spec for G2's dual read under B2. This document now feeds
into Step 4 (High-Fidelity Design) for D8 specifically.

> [!IMPORTANT]
> **Why this document changed.** Step 3 scored the six round-1 designs against the user's Quality
> Attributes and concluded that **no design was good enough on its own terms** — not a close call, but
> a structural one: axis **B2** (backend writes the device list — the only path to a Security score of
> 4/4) was **never tested independently of** axis **C2** (a second token copy kept in SQLite — the
> source of Design 3's worst Reliability risk, SP-D3.1). B2 and C2 are genuinely separate decisions
> that round 1 accidentally bundled into a single design (Design 3). Step 3 also flagged, separately,
> that **no design — old or new — says how existing users with the legacy scalar `token` field get
> migrated** to the PRD §7.5 map schema; left undecided, that is a silent regression risk (existing
> installed users stop receiving push after release). Both gaps are closed below: §2.2 adds **Axis G**,
> §3 adds **Designs 7 and 8**, §4's matrix is extended to cover all eight designs. Everything else in
> this document — the industry analysis in §1, the locked constraints in §2.1, and Designs 1–6 in §3 —
> is carried over unchanged, exactly as the narrow-scope loop-back in Step 3 §8.3 asked for.

---

# Step 1 — Solution Proposal (low-fidelity, divergent)

## 0. Where this step sits in the workflow

Phase 1 answered **"which development path do we take?"** — the answer was Candidate 2 (RTDB-Native,
Backend-First) plus your nine decisions in §9.1. That is a *strategy* decision, not a decision about
the *shape of the system*.

Phase 2 Step 1 answers a different question: **"if we run that strategy, what does the system
actually look like?"** So the five candidates in Phase 1 §6 are **not the same thing** as the six
designs in this document, and they do not replace them:

| | Phase 1 §6 (5 candidates) | Phase 2 Step 1 (6 designs) |
|---|---|---|
| Answers | Work ordering + the G1 gap resolution | Data flow shape and division of responsibility |
| Already decided? | ✅ Yes — Candidate 2 | ❌ Not yet — this is what Steps 2 and 3 evaluate |
| Example content | "backend first, then frontend" | "are tokens read from RTDB or from a SQLite copy?" |

> [!IMPORTANT]
> **Step 1 deliberately does not judge which design wins.** Judging is the job of Step 2 (ATAM) and
> Step 3 (weighted scoring against Quality Attributes you design yourself). If I judged here,
> Steps 2 and 3 would only confirm my bias. What follows is an honest description of each design:
> what it bets on, and what that costs.

## 1. Analysis: how the industry runs the "Solution Proposal" step

This section is explicitly requested by the Step 1 instructions. I have split it into three parts:
the formal models that serve as references, everyday practice in software companies, and the
mistakes that happen most often.

### 1.1 The formal models we are drawing on

**a. The Double Diamond (Design Council, 2005) — we are in the second diamond.**
The model divides design work into four spaces: *Discover* → *Define* → *Develop* → *Deliver*. The
first diamond defines the problem (that was our Phase 1). The second diamond opens up wide again in
*Develop* — **widen into many solutions first**, then narrow in *Deliver*. The core rule:
**widening and narrowing must not happen in the same space.** If we judge while we invent, we invent
less. That is why §0 above forbids judging in Step 1.

**b. Set-Based Concurrent Engineering (Toyota; documented by Ward, Sobek, Liker).**
The opposite of *point-based design* (pick one design early, then keep patching it as problems
appear). In set-based design, several designs are **carried in parallel on paper** and eliminated one
by one as real evidence rules them out — convergence is delayed to the *last responsible moment*.
Toyota uses it for car body design; software uses it for architecture decisions that are expensive to
reverse. The relevance here is direct: we have **one missing data point** (the Node version on the
VPS, §9.2 no. 3) and **one unverified risk** (Notifee on RN 0.81 New Arch). Set-based design says:
do not lock in a design that is sensitive to either of those before the data arrives.

**c. ADD 3.0 — Attribute-Driven Design (SEI/Carnegie Mellon).**
The official architecture design method from the same institution that created ATAM. Its iteration:
choose the part of the system to design → choose the drivers (quality attributes) → **select one or
more "design concepts" from a catalog** → allocate responsibilities → define interfaces → record the
decisions and their rationale. The key point for us: **ADD does not tell you to invent from
scratch.** It tells you to pick from a catalog of known patterns (queue, cache, index/lookup table,
replica, adapter, worker pool). The six designs in §3 are built exactly that way — all of them are
combinations of boring, well-known patterns rather than new inventions. That is deliberate, and it
follows this workflow's hard constraint: **avoid overengineering.**

**d. ATAM (SEI) — and why it requires this step to exist first.**
ATAM analyzes *tradeoffs* and *sensitivity points*. A tradeoff can only be named if there are at
least two options exchanging something. So the quality of Step 2 is determined entirely by the
quality of Step 1: if these six designs differ only cosmetically, the ATAM will be empty. The success
criterion for Step 1 is therefore not "there are 6 designs" but **"there are 6 designs that fail in
different ways"**.

**e. Risk-Driven Architecture (George Fairbanks, *Just Enough Software Architecture*).**
The principle: the amount of up-front design should be proportional to the risk, and no more. For a
trivial feature one design is enough and producing five is waste. For this project, up-front design
is warranted for three concrete reasons: the token schema change touches **existing production
users**, end-to-end verification **cannot happen in the sandbox** (it has to happen on your phone),
and getting the payload shape wrong produces a bug that **crosses two separate git repositories**.

### 1.2 Everyday practice in software companies

| Practice | Who | What it looks like | What we borrow |
|---|---|---|---|
| **Design Doc / RFC** | Google, Amazon, Rust (RFC), Python (PEP), Kubernetes (KEP) | A 1–10 page document with a mandatory **"Alternatives Considered"** section | §3 of this document plays exactly that role — except written *before* choosing, not after |
| **ADR (Architecture Decision Record)** | Michael Nygard; the MADR template | One short file per decision: context, options considered, decision, consequences | Already matches the PRD "IMPORTANT NOTE" **Decision Log** obligation — our Decision Log *is* an ADR |
| **Breadboarding & fat marker sketches** | Basecamp (*Shape Up*) | Deliberately drawn rough, with no visual detail, so discussion stays on flow rather than appearance | This is why §3 is written as prose flows and data shapes, **not Mermaid diagrams** — diagrams only appear in Step 4 |
| **Spike / tracer bullet** | XP, ThoughtWorks | A small timeboxed experiment to kill technical uncertainty before the design is locked | Exactly Variant D in Phase 1 §10 (the Notifee verification gate) |
| **C4 model, at the right level** | Simon Brown | Context → Container → Component → Code; do not mix levels | Step 1 stops at the Container level. The Component level is Step 4 |

### 1.3 The most common mistakes at this step (and how this document avoids them)

1. **Strawman / decoy options.** Writing 5 options where 4 are deliberately bad so the favourite
   wins. This is the most common failure in "Alternatives Considered" sections.
   → *Countermeasure here:* every design in §3 must have **at least one thing it genuinely does
   better** than the others. If you find a design with no advantage at all, that is a bug in this
   document — please tell me.
2. **Cosmetic variation.** Five designs that differ only in folder names. → *Countermeasure:* §2
   establishes six real decision axes first; the designs are then composed as different combinations
   along those axes, and §4 shows the differences in a table so they can be checked.
3. **Too much fidelity too early.** Writing full code and schemas for 5 designs, then discarding 4 —
   80% of the work wasted. → *Countermeasure:* there is no code in §3, only data shapes and flows.
4. **Widening in a space that is already locked.** Re-proposing something already decided (e.g.
   "what if we used Firestore?"). That is not divergence; that is reopening a closed decision.
   → *Countermeasure:* §2.1 states explicitly what must **not** be varied.
5. **Divergence with no convergence criteria.** Inventing many options without knowing what they
   will be judged against. → *Countermeasure:* this workflow already provides the path — Step 3 uses
   Quality Attributes **you** design, not ones I design.
6. **The rule of three (Weinberg).** "If you have only thought of one solution, you do not understand
   the problem yet." The minimum of 5 in this workflow is a stricter version of the same rule.

### 1.4 Where we deliberately depart from industry standard

- **Industry typically produces 2–4 alternatives; this workflow requires at least 5.** For a project
  this size that is above the norm. It is acceptable because the cost of writing one design paragraph
  is far lower than the cost of getting the token schema wrong for users who are already in
  production.
- **Our divergence is narrow, and that is correct.** The Double Diamond assumes a wide-open solution
  space. On this project the PRD has already locked the 4-provider pattern, the topic-condition
  syntax, the SQL schema, and the numbers (500 / 30 / 100 / 4 seconds). Widening beyond those would
  violate PRD supremacy. So divergence happens in the space the **PRD leaves empty** (§2) — not in
  the space it has already filled.
- **There are no prototypes.** Normally design candidates would be tested with spikes. Our sandbox is
  air-gapped, so the spike has to run on your machine or phone. That consequence is handled by
  Variant D (the Notifee verification gate early in Phase 3), not by Step 1.

## 2. The design space: what is locked, and what is genuinely still open

### 2.1 Locked — not varied by any design

The following applies identically across all eight designs (including Designs 7–8, added in the
round-2 loop-back). A design that breaks any of it is invalid.

- **Your Phase 1 §9.1 decisions:** the `fcmTokens` + `topics` map schema per PRD §7.5 (#1),
  `CHUNK_SIZE = 30` (#2), full scope including F2 and the pruning cron (#3), a recursive `setTimeout`
  scheduler (#4), the OEM list staying at 4 brands (#8), and backend-first work ordering (#9).
- **PRD §1 architectural principles (A1–A7):** **data-only** payloads, background handlers at
  `index.js` root scope, React State (not `useRef`) in the context, `isMounted` + `cleanupFns`
  teardown, atomic navigation intent flushing via `onReady`, the `topic_` namespace through
  `FORMAT_TOPIC`, and the `hasInit` guard in all four providers.
- **The four capability providers from PRD §5**, with exactly those names and the
  `{capabilities, dispose}` DTO shape.
- **The PRD NFR numbers:** chunks of 500 for 1-to-1, `MAX_INBOX_ITEMS = 100`, a 4-second pre-sync
  timeout, VPS RAM < 50 MB (< 30 MB on the topic path), CPU < 5% (< 1% on the topic path).
- **The `push_queue` and `expired_tokens` SQLite tables** exactly as in PRD §7.1, in WAL mode with
  `synchronous = NORMAL`.
- **Idempotency** via `SHA256(article_id + broadcast_timestamp)`.
- **Mandatory deletion order:** commit to Firebase first, then `DELETE` from SQLite.
- **No Firestore.** Every design uses RTDB.
- **G9 is mandatory in every design:** declare `POST_NOTIFICATIONS` in `AndroidManifest.xml` and
  request it at runtime. Without it, **not a single notification appears on Android 13+**, regardless
  of design. This is a gate, not a differentiator.

### 2.2 Open — seven axes that can genuinely differ

Axes A–F came out of re-reading the PRD in round 1: six points that the PRD **does not specify**, or
specifies in a way that cannot be executed as written in this repository. **Axis G was added in the
round-2 loop-back** (end of this section) — it did not come from the PRD at all, but from a gap in
this repository's existing production data that the PRD never anticipated. This is where legitimate
divergence lives.

**Axis A — Where the device list is stored in RTDB.**
PRD §7.5 draws `users/{user_id}/fcmTokens/{token}`. But in your current RTDB, users are **not** stored
at `users/{uid}`. `SocialSignIn.js` writes to `/users/` under an **auto-generated push key**, with
`uid` as just one of the child fields — and lookups go through `orderByChild('uid').equalTo(...)`.
In other words, the PRD's `users/{uid}/...` path **does not exist** in your database. The options:
- **A1** — stay inside the existing user record: `/users/<push-key>/fcmTokens/{token}`.
  Closest to the PRD's drawing, but every access needs an `orderByChild('uid')` query first (and an
  `.indexOn: "uid"` rule in the security rules, which **does not exist** — there is no rules file in
  the repository at all).
- **A2** — a separate new node keyed directly by uid: `/pushRegistry/{uid}/fcmTokens/{token}` and
  `/pushRegistry/{uid}/topics/{topic}`. Direct access with no query. The backend repository already
  has precedent for its own top-level node pattern (see `createGamingHubService.ts` and the path
  constants in `src/constants`). It departs from the PRD's *path* while preserving its map *shape*.

**Axis B — Who writes that list.**
- **B1 — the app writes directly** to RTDB (continuing the current `SocialSignIn.js` pattern).
- **B2 — the backend writes**, and the app calls an endpoint (`POST /push/devices`). The app must
  still call `messaging().subscribeToTopic()` itself — topic membership is between the device and
  FCM and cannot be delegated — so B2 means the backend records a *mirror* of it, not a replacement.

**Axis C — Where the backend gets tokens for 1-to-1 sends (F2).**
PRD §7.2 says *"streams device tokens in chunks of 500 tokens using SQLite/Database cursors"* — a
sentence that can be read two ways, and the PRD never resolves it.
- **C1 — read RTDB on demand** (no token copy in SQLite).
- **C2 — SQLite holds a copy (`device_tokens`)**, read with a 500-row cursor exactly as the PRD
  wording suggests. The consequence: two places storing tokens, which must be kept in sync.

**Axis D — The role of the `push_queue` table.**
- **D1 — everything goes through the queue first**, and a single worker drains it.
- **D2 — send directly**, using the queue as an idempotency ledger plus a safety net for failures.

**Axis E — How background code and app code share logic on the frontend.**
PRD §6.1 and §6.2 write the same snippets twice (`saveInboxItemHeadless`, provider construction) in
two different places.
- **E1 — one shared module** imported by both `index.js` and the context.
- **E2 — duplication as in the PRD text** (two places, deliberately).

**Axis F — Where article pre-sync content comes from (gap G4).**
The PRD writes the REST URL `https://api.news.id/v1/articles/{id}/summary`, which does not exist.
- **F1 — reuse `src/systems/news`** (`service.GetArticleDetail(id)`, Jawa Pos GraphQL). Zero
  duplication, but the existing GraphQL path may not fit inside the 4-second Headless JS budget and
  it drags more code into the background process.
- **F2 — a thin background-specific fetch function**, `AbortController` at 4 seconds, straight to the
  article endpoint. Slightly duplicated, but the background path stays small and predictable.

**Axis G — Migrating existing users off the legacy scalar `token` field.** *(Added in the round-2
loop-back, per `02-design-step-3-quality-attribute.md` §8.3 item 2 / ATAM risk RT-6.)*
Every user who already has the app installed has a single string at `/users/<push-key>/token`
(`SocialSignIn.js:47`). PRD §7.5 draws the new map schema (`fcmTokens/{token}`) but never once
mentions existing users — that silence is not permission to skip migration, it is scope the PRD simply
never considered, because the PRD has no awareness that this repository already has production users.
Left undecided, the most likely failure is that on release day every already-installed app **stops
receiving push notifications** until it happens to trigger whatever event writes the new schema — for
some users that could be days, for some it may never happen on its own. None of Designs 1–6 addressed
this at all in round 1; it only surfaced once Step 3's scoring forced a hard look at "what happens on
day one." The options:
- **G1 — Lazy, just-in-time migration.** The new schema is written the next time a token-writing event
  fires naturally (`onTokenRefresh`, or first app launch after the update). Nothing runs up front.
  **Danger:** if the send path reads only the new schema, affected users get a **silent delivery gap**
  between release day and whenever their device happens to trigger that event.
- **G2 — Dual-read compatibility shim ("expand → migrate → contract").** For a bounded transition
  window, the send path reads **both** the legacy scalar `token` field **and** the new map when
  assembling a user's token list; every new write goes only to the new schema. This is the standard
  industry pattern for a live schema change that cannot tolerate a delivery gap. **Cost:** an extra
  read branch that must later be deliberately removed (the "contract" step) — forgetting that removal
  turns it into permanent debt.
  **Path shape depends on axis A/B** *(clarified — round-2 D8 selection, closes ATAM F7)*: for a
  **B1** design the two copies sit as neighboring fields inside the same user record
  (`/users/<push-key>/token` next to `/users/<push-key>/fcmTokens`). For a **B2** design — including
  **D8, the selected design** — the two copies live under **entirely separate root paths**
  (`/users/<push-key>/token` vs `/pushRegistry/<uid>/fcmTokens`), because B2 moves the new schema out
  of `/users` altogether. The dual-read must therefore do two unrelated lookups (one `orderByChild`
  query against `/users`, one direct key read against `/pushRegistry`), not one lookup with a fallback
  field — this is more read work than the B1 case, and should be sized accordingly during Phase 3
  estimation, not assumed to be a one-line `??` fallback.
- **G3 — Eager backfill script.** A one-time script walks every existing user before the new send logic
  goes live, converting `token: <string>` into `<token>: {deviceInfo: "unknown", provider: "FCM"}` in
  the new map. Zero ongoing complexity once done. **Cost:** a single, one-shot production data
  migration with no fallback if it partially fails mid-run, and it must finish *before* cutover.

Axis G sits **orthogonal** to A–F, the same way axis F does — it is not tied to any one design 1–8, and
is recorded here as a required, explicit decision for whichever design is finally chosen, rather than
folded silently into any one design's description below.

> [!IMPORTANT]
> **Decision recorded: D8 selected, axis G resolved as G2.** Per
> `02-design-step-3-quality-attribute.md` §8.5 and the user's confirmation, **Design 8** is the chosen
> architecture and **G2 (dual-read)** is the chosen migration option, with the two-root-path shape
> above as its concrete spec for D8. G1 and G3 remain recorded for reference only.

## 3. Eight design candidates (low fidelity)

**Identical across all eight** (not repeated per design): the four PRD §5 providers + `index.js` root
scope + `PushNotificationContext` + `ref`/`onReady` at `src/App.js:248` + `POST_NOTIFICATIONS` (G9)
+ data-only payloads + the `push_queue`/`expired_tokens` tables + the 03:00 recursive-`setTimeout`
cron + `CHUNK_SIZE = 30` + 500-token chunks for 1-to-1.

---

### Design 1 — "Send First, Queue as a Safety Net"

**The organizing idea:** as few moving parts as possible. Breaking news is *breaking* — a queue delay
adds nothing to the broadcast path, because FCM itself handles distribution to hundreds of thousands
of devices.

Axes: **A1 · B1 · C1 · D2 · E1 · F2**

**RTDB data shape** — staying inside the existing user record:
```
/users/<push-key>/uid          : "abc123"        (already exists)
/users/<push-key>/token        : "..."           (already exists — left in place, not deleted)
/users/<push-key>/fcmTokens/<token> : { deviceInfo, provider }
/users/<push-key>/topics/<topic_x>  : true
```

**Broadcast send flow:** request arrives → compute the idempotency key → `INSERT` a `push_queue` row
with status `pending` (if the key already exists, stop — this is a duplicate) → send one
topic-condition request to FCM → mark it `completed`. If the process dies midway, the row stays
`pending` and is picked up again by a periodic tick.

**1-to-1 send flow:** find the user via `orderByChild('uid').equalTo(uid)` → read the `fcmTokens` map
→ send in chunks of 500.

**03:00 pruning:** when a send fails with `Unregistered`, the `user_id` is **recorded alongside it**
in the `expired_tokens.user_id` column (that column already exists in the PRD schema). The cron uses
that column to delete straight down the correct path — no full user scan (closing problem G8).

**Frontend:** one shared module, `src/systems/push/`, imported by both `index.js` and the context.
Pre-sync uses its own thin fetch function.

**What it bets on:** that send failures are rare, so the queue need not be the main path. If failures
turn out to be common, this is the design that tells you least about why.

**PRD deviations:** `users/{uid}` → `users/<push-key>` (a G1 consequence), the pre-sync endpoint (G4),
`App.jsx` → `src/App.js` (G7), and module sharing (departing from the §6.1/§6.2 duplication).

---

### Design 2 — "Everything Through the Queue, One Worker"

**The organizing idea:** one code path for every kind of send. The HTTP endpoint never sends anything
— it only writes a queue row and returns immediately. A single worker (a recursive `setTimeout` tick,
the same mechanism as the pruning cron) drains the queue in order.

Axes: **A1 · B1 · C1 · D1 · E1 · F2**

**RTDB data shape:** identical to Design 1.

**Send flow:** request → `INSERT push_queue` (`pending`) → reply `202 Accepted` → the worker takes the
oldest row → `processing` → send (broadcast = one topic condition; 1-to-1 = a 500-token stream) →
`completed` / `failed` with `retry_count++`.

**Pruning:** same as Design 1 (`expired_tokens.user_id`).

**Frontend:** same as Design 1, plus **one thin adapter for Notifee** (Variant B, Phase 1 §10): every
Notifee call goes through a single file rather than being called directly from the providers.

**What it bets on:** that uniformity is worth more than speed. The honest consequence: breaking news
picks up one tick of extra delay, and a single worker means one slow 1-to-1 send holds up the
broadcast behind it (*head-of-line blocking*).

**What it does better than the others:** `/admin/queue-status` becomes genuinely meaningful — the
`pendingJobs` number reflects the real state of the system, not just leftover failures. Recovery
after a backend restart is automatic, with no special code path.

**PRD deviations:** same as Design 1.

---

### Design 3 — "The Backend Owns the Device List"

**The organizing idea:** the app no longer writes anything to RTDB for push. The app reports to the
backend (`POST /push/devices` when a token is born or rotates, `POST /push/topics` on
subscribe/mute), and the backend writes to RTDB **and** keeps a copy in SQLite.

Axes: **A2 · B2 · C2 · D1 · E1 · F2**

**RTDB data shape** — a separate new node keyed directly by uid:
```
/pushRegistry/<uid>/fcmTokens/<token> : { deviceInfo, provider, updatedAt }
/pushRegistry/<uid>/topics/<topic_x> : true
```
**Additional SQLite table:** `device_tokens(token PRIMARY KEY, user_id, updated_at)`.

**1-to-1 send flow:** a 500-row cursor straight from SQLite — **exactly the PRD §7.2 sentence** —
without touching RTDB at all on the hot path.

**Pruning:** the token → `user_id` mapping is known from `device_tokens`, so RTDB deletion is always
a direct path. After the RTDB commit succeeds, delete from `device_tokens` **and** `expired_tokens`.

**Frontend:** `SocialSignIn.js` stops writing tokens; it calls the backend endpoint instead. The app
still calls `subscribeToTopic()` itself and then tells the backend to record it.

**What it does better than the others:** this is the only design in which **the client app has no
write access to push data at all** — the smallest security surface, and RTDB security rules become
trivial (`".write": false` for `/pushRegistry`). It is also the only one that satisfies the "cursor
from SQLite" sentence literally.

**What it bets on:** that two copies of the token list (RTDB + SQLite) can be kept in sync. If the
RTDB write succeeds but the SQLite write fails (or vice versa), a device simply never receives
notifications, with no symptom at all. That is a real cost — and this is also the design with the
largest code surface (a new endpoint, authentication for that endpoint, a new table, and the
synchronization path).

**PRD deviations:** the `/pushRegistry` path instead of `users/{uid}` (further from the §7.5 text than
A1), the pre-sync endpoint (G4), `App.jsx` (G7), module sharing, plus a table outside §7.1.

---

### Design 4 — "The Token Address Book"

**The organizing idea:** keep the simplicity of "the app writes directly" (B1), but add **one small
node** that answers the question this system asks most often: *"who owns this token?"*

Axes: **A1 + index node · B1 · C1 · D2 · E1 · F1**

**RTDB data shape:**
```
/users/<push-key>/fcmTokens/<token> : { deviceInfo, provider }
/users/<push-key>/topics/<topic_x>  : true
/tokenOwners/<token>                : "<push-key>"      ← new node, one line per token
```

**Send flow:** broadcasts go out directly as in Design 1 (D2). 1-to-1 reads RTDB (C1).

**03:00 pruning:** read `tokenOwners/<token>` → get the push key → delete both paths
(`users/<key>/fcmTokens/<token>` and `tokenOwners/<token>`) in a single multi-path update. No query,
no scan, and **it still works even when `expired_tokens.user_id` is empty** — for instance for tokens
that failed on the broadcast path where we never knew the owner.

**Frontend:** shared module, and pre-sync **reuses `src/systems/news`** (`GetArticleDetail`) instead
of writing a new fetch.

**What it does better than the others:** the most robust pruning (it does not depend on a column that
might be empty), without adding a second database as Design 3 does, and zero duplication of article
fetching code on the frontend.

**What it bets on:** two things. First, that `tokenOwners` is written at the same moment as
`fcmTokens` — otherwise it becomes a stale index pointing at the wrong place. Second, that reusing
`src/systems/news` inside Headless JS fits within the 4-second budget; that assumption **must be
verified on your phone**, not in the sandbox.

**PRD deviations:** the `tokenOwners` node does not appear in §7.5 (an addition, not a replacement),
plus G4, G7, and module sharing.

---

### Design 5 — "Two Separate Lanes"

**The organizing idea:** stop treating broadcasts and 1-to-1 sends as one system. The PRD itself
gives them **different NFR budgets** (<30 MB / <1% for topics, <50 MB / <5% for targeted) and
**different mechanisms** (a single HTTP/2 request vs token streaming). This design simply follows
that split.

Axes: **A1 · B1 · C2 (personal lane only) · D1 (personal) + D2 (broadcast) · E1 · F2**

**Breaking-news lane (broadcast):** no worker queue, no tokens at all. Endpoint → check idempotency in
`push_queue` → one topic-condition request → done. It never touches the device list, which makes it
structurally impossible for it to load the VPS.

**Personal lane (1-to-1):** a full queue plus worker plus a `device_tokens` copy in SQLite plus the
500-row cursor. All the complexity lives here, and only here.

**RTDB data shape:** the same as Design 1 (A1), plus a `device_tokens` table in SQLite filled
**lazily** — the backend copies a given user's tokens into SQLite the first time that user is the
target of a personal send, rather than copying everything up front.

**Pruning:** two sources (`device_tokens` + `expired_tokens.user_id`), both cleaned after the RTDB
commit.

**Frontend:** same as Design 1.

**What it does better than the others:** the path that matters most to the business (breaking news)
has the least code and the fewest things that can break — and it cannot be held up by problems in the
personal lane. The PRD's NFR budgets map directly onto module boundaries.

**What it bets on:** that **two** send paths, with two different failure behaviours, are worth
maintaining. Filling `device_tokens` lazily adds one more state to reason about ("has it been copied
yet?"). This is the design with the most concepts to explain to the next developer.

**PRD deviations:** the G1 consequence (push key), G4, G7, module sharing, `device_tokens` outside
§7.1, and broadcasts not going through the queue worker as §7.1 implies.

---

### Design 6 — "As Close to the PRD Text as Reality Allows"

**The organizing idea:** minimize the number of Decision Logs. Follow the PRD text as closely as
possible without writing code that is guaranteed to fail, and deviate only where there is genuinely
no alternative. This is the "maximum conformance" pole of the set — valuable as a reference point,
because the PRD "IMPORTANT NOTE" makes deviation a **real process cost**, not a matter of taste.

Axes: **A1 · B1 · C1 · D1 · E2 · F2**

**RTDB data shape:** `users/<push-key>/fcmTokens` + `topics`, as close as possible to the §7.5
drawing.

**Send flow:** exactly §7.1–§7.4 — queue, worker, 500-row cursor, `/admin/queue-status`, and the
03:00 cron with `CHUNK_SIZE = 30`.

**Pruning:** follows the §7.3 shape, with **one mandatory correction**: the full user-collection scan
inside the chunk loop (problem G8) is replaced with a per-uid lookup via `orderByChild('uid')`.
Without that correction the code violates the PRD's own RAM NFR — so this deviation is unavoidable in
any design.

**Frontend:** `index.js` and `PushNotificationContext` **each keep their own copy** of the
save-to-inbox logic, exactly as §6.1/§6.2 write it. Notifee is called directly, with no adapter.

**What it does better than the others:** the fewest Decision Logs, the easiest line-by-line audit
against the PRD, and the lowest chance of being rejected at review for "not matching the PRD".

**What it bets on:** the frontend duplication (E2) means bug fixes have to be made twice in two
places, and forgetting one produces a bug that only appears when the app is *killed* — precisely the
state that is hardest for you to test. Calling Notifee directly also spreads the "the Notifee
repository is archived" risk (finding T2 in Phase 1 §10) across many files.

**PRD deviations:** the fewest — G4, G7, and the G8 correction. The token schema stays at
`users/<push-key>` (not `users/{uid}`), because that is the state of the existing database.

---

### Design 7 — "Backend-Owned, Single Source of Truth, Inline Send" *(added — round-2 loop-back)*

**The organizing idea:** take Design 3's one genuine advantage — the client never writes push data, so
RTDB rules can be trivial — and remove the one thing that caused all of Design 3's other problems: the
second copy of tokens in SQLite. There is exactly **one** place tokens live: RTDB. The backend writes
it *and* reads it directly.

Axes: **A2 · B2 · C1 · D2 · E1 · F2 · G** (G decided separately, §2.2)

**RTDB data shape** — same node shape as Design 3, but nothing mirrors it anywhere else:
```
/pushRegistry/<uid>/fcmTokens/<token>  : { deviceInfo, provider, updatedAt }
/pushRegistry/<uid>/topics/<topic_x> : true
```
No `device_tokens` table. SQLite is used for exactly what PRD §7.1 draws and nothing more:
`push_queue` and `expired_tokens`.

**Write flow:** the app still calls `messaging().subscribeToTopic()` itself (topic membership is
between the device and FCM and cannot be delegated — same constraint noted for Design 3). It then calls
`POST /push/devices` and `POST /push/topics`; the backend **verifies the caller's Firebase ID token
server-side** (non-negotiable — this is the same prerequisite that Step 3 §6.5 attached to Design 3's
Security score) and writes directly to `/pushRegistry`.

**Broadcast send flow:** identical to Design 1 — idempotency check in `push_queue`, one
topic-condition request to FCM, mark completed. The queue is a safety net, not the main path.

**1-to-1 send flow:** the backend streams `/pushRegistry` **directly**, using RTDB's own pagination
(`orderByKey().startAt(cursor).limitToFirst(500)`) to assemble 500-token FCM batches — SQLite is never
touched for token data. This is a legitimate literal reading of PRD §7.2's ambiguous "SQLite/Database
cursors" wording: the cursor is real, it is just a *Database* (RTDB) cursor, not a SQLite one.

**03:00 pruning:** the backend already knows the `uid` for every token it just sent to (it read them
straight from `/pushRegistry/<uid>/fcmTokens`), so a failed send logs `(token, user_id)` into
`expired_tokens` with `user_id` **always populated** — unlike Design 1, which depends on a column that
can legitimately be empty, and unlike Design 4, which needs a separate `tokenOwners` index kept in
sync. Deletion goes straight down `/pushRegistry/<uid>/fcmTokens/<token>` — no query, no scan, no index.

**Frontend:** the same shared module as Designs 1, 2, 4, 5 (`src/systems/push/`); `SocialSignIn.js`
stops writing to RTDB directly and calls the backend endpoint instead.

**What it does better than the others:** this is the design Step 3's gap analysis (§7) predicted must
exist but that round 1 never produced — Design 3's structural security **without** Design 3's silent
multi-device failure mode, because there is only ever one copy of the truth to go out of sync with
itself.

**What it bets on:** the same thing Design 1 bets on for the broadcast path — that FCM send failures
are rare enough that an inline send plus a safety-net queue is good enough, rather than the queue being
the primary recovery mechanism. If that assumption is wrong, this design tells you the least about why
(inherited weakness, shared with Design 1 via axis D2).

**PRD deviations:** `/pushRegistry` instead of `users/{uid}` (the same G1-shaped deviation Design 3
has), G4 (pre-sync endpoint), G7 (`App.jsx`), module sharing, **plus one new mandatory Decision Log**:
server-side ID token verification on `POST /push/devices` and `POST /push/topics` is not optional —
without it, this design is **worse than every design where the client writes directly**, because now
anyone who can call the endpoint can write push data for any uid.

---

### Design 8 — "Backend-Owned, Single Source of Truth, Queued + Adapter" *(added — round-2 loop-back)*

**The organizing idea:** combine Design 7's single-source-of-truth backend ownership with Design 2's
uniform queue-first send path and Notifee adapter. Every send — broadcast or 1-to-1 — goes through the
same worker; every Notifee call goes through the same one file.

Axes: **A2 · B2 · C1 · D1 · E1 (+adapter) · F2 · G** (G decided separately, §2.2)

**RTDB data shape and write flow:** identical to Design 7.

**Send flow:** identical mechanism to Design 2 — the HTTP endpoint only writes a `push_queue` row and
returns `202 Accepted`; a single recursive-`setTimeout` worker drains it in order (broadcast = one
topic-condition request; 1-to-1 = a 500-token stream read directly from `/pushRegistry`, exactly as in
Design 7 — never from SQLite).

**03:00 pruning:** identical to Design 7 — `user_id` is always known from the registry itself, so
deletion is always a direct path with no scan and no separate index.

**Frontend:** same as Design 2 — one shared module **and** every Notifee call collected behind a single
adapter file (Variant B, Phase 1 §10), so the archived-repository risk (T2 / SP-G6) is contained to one
file instead of spread across four providers.

**What it does better than the others:** on the user's own rubric
(`02-design-step-3-quality-attribute.md` §3), this is the strongest design in the entire set — it
should score **4/4 on Security** for the same structural reason as Designs 3 and 7 (client has no write
access), and it should score **3/3 on Maintainability** for the same reason as Design 2 (shared module +
Notifee adapter + one uniform send path) — without the Reliability penalty a second SQLite token copy
caused Design 3. This is, in other words, the design the illustrative "Backend-owned, single source of
truth, queued + adapter" row in `02-design-step-3-quality-attribute.md` §7.1 was gesturing at, written
out as an actual design instead of left as a hypothetical row in a table.

**What it bets on:** the same thing Design 2 bets on — that uniformity is worth one tick of delay on
breaking news, and that a single worker's head-of-line blocking (a slow 1-to-1 job holding up a
broadcast behind it) is an acceptable cost. It also carries the same non-negotiable prerequisite as
Design 7: the registration endpoints **must** verify caller identity server-side, or the Security
advantage this design is built around does not exist.

**PRD deviations:** same as Design 7 (the queue-as-main-path choice is already a locked axis option
from round 1, not a new deviation).

---

## 4. Differentiation matrix (evidence that these are not cosmetic variants)

| Axis | D1 Send First | D2 All Queued | D3 Backend Owns List | D4 Address Book | D5 Two Lanes | D6 Close to PRD | D7 Backend, Inline | D8 Backend, Queued |
|---|---|---|---|---|---|---|---|---|
| **A** Device list location | `users/<key>` | `users/<key>` | `/pushRegistry/<uid>` | `users/<key>` + index | `users/<key>` | `users/<key>` | `/pushRegistry/<uid>` | `/pushRegistry/<uid>` |
| **B** Who writes the list | app | app | **backend** | app | app | app | **backend** | **backend** |
| **C** Token source when sending | RTDB | RTDB | **SQLite** | RTDB | SQLite (personal lane) | RTDB | **RTDB** | **RTDB** |
| **D** Role of the queue | safety net | **main path** | main path | safety net | mixed | main path | safety net | **main path** |
| **E** Frontend code sharing | one module | one module + adapter | one module | one module | one module | **duplication** | one module | one module + adapter |
| **F** Pre-sync source | thin fetch | thin fetch | thin fetch | **`systems/news`** | thin fetch | thin fetch | thin fetch | thin fetch |
| **G** Legacy-user migration | open (§2.2) | open (§2.2) | open (§2.2) | open (§2.2) | open (§2.2) | open (§2.2) | open (§2.2) | open (§2.2) |
| How pruning finds the token owner | `user_id` column | `user_id` column | `device_tokens` table | **`tokenOwners` node** | two sources | `orderByChild` query | **registry itself** | **registry itself** |
| Number of places tokens are stored | 1 (RTDB) | 1 | **2** | 1 + index | 2 (partly) | 1 | **1** | **1** |
| New backend endpoints | send only | send only | send + devices + topics | send only | send (2 lanes) | send only | send + devices + topics | send + devices + topics |
| Estimated code surface | smallest | small | **largest** | small-medium | medium-large | medium | medium | medium |
| Structural Decision Logs | medium | medium | most | medium | many | **fewest** | medium (+1 auth log) | medium (+1 auth log) |

**How to read this:** these eight designs fail in different ways, and that is the point. D1 fails
*silently* (send failures are hard to see). D2 fails *slowly* (the queue backs up). D3 fails *out of
sync* (two token copies drift). D4 fails with a *stale index*. D5 fails through *confusion* (two
lanes, two behaviours). D6 fails by *forgetting one copy* (frontend duplication). **D7 fails silently
on the broadcast path only** (it inherits D1's duplicate-broadcast window, axis D2, but *never* drifts
on tokens, because axis C1 means there is nothing to drift against). **D8 fails slowly** (it inherits
D2's queue-tick delay and head-of-line blocking, axis D1) **but also never drifts on tokens**, for the
same reason as D7. Put differently: D7 and D8 are what you get when you take D1's and D2's failure
modes respectively and **subtract** the out-of-sync failure mode D3 introduced — because the thing that
caused D3 to drift (axis C2) was never adopted by D7 or D8 in the first place. Those differing failure
modes are the raw material for the ATAM re-run in Step 2.

**Why D7/D8 exist and D3 does not disappear:** D3 is kept in the set (not deleted) because it is still
the only design that literally satisfies PRD §7.2's "cursor-streamed from SQLite" wording — D7/D8 are a
*legitimate but non-literal* reading of that same ambiguous sentence (a Database cursor rather than a
SQLite one). Step 2/3 should judge that PRD-conformance trade-off explicitly rather than have it
decided by omission.

## 5. What Step 1 deliberately does NOT do

- **No judgement, scores, or recommendations.** That belongs to Steps 2 and 3.
- **No Mermaid diagrams.** Those belong to Step 4 (System Context) and Step 5 (User Journey).
- **No file names, function names, or code signatures.** Those belong to Phase 3.
- **No `package.json` changes.** The grilling was already answered in Phase 1 §4; execution is
  Phase 3.
- **No code written and no repository files touched.** This document is the only artifact.

## 6. What we still do not know, and how it affects Step 2

Three things remain open from Phase 1 §9.2. I deliberately did **not** let them block Step 1 — all
eight designs above stay valid whatever the answers are — but two of them will change the outcome of
Steps 2 and 3, so they are better answered before judging begins:

1. **The Node version on the VPS** (`node -v` on the VPS). Determines built-in `node:sqlite`
   (needs ≥ 22.13) vs `better-sqlite3`. **Orthogonal** to all eight designs — the driver choice does
   not change the shape of any design — but it affects the deployment risk that ATAM will assess.
2. **Notifee on RN 0.81.6 + New Arch + targetSdk 36** is unverified (Variant D, Phase 1 §10). If it
   fails, what changes is not the choice of design but the entire frontend side of all eight.
3. **Governance prerequisites** (the frontend `AGENTS.md` deleted in the working tree, an empty
   `CLAUDE.md`, and no backend `AGENTS.md`). It does not affect design shape, but the PRD "IMPORTANT
   NOTE" requires it settled before implementation.

**Still open from round 1, and still not resolved by this loop-back:** there is no RTDB security rules
file in either repository. Axes A and B cannot be judged fairly in Step 2 without knowing this —
Designs 3/7/8 (backend writes) yield the simplest rules (`.write: false` on `/pushRegistry`), while
Designs 1/2/4/5/6 (app writes) demand more careful rules plus `.indexOn: "uid"` so that
`orderByChild('uid')` does not scan the entire `/users` node. This item drove the Step 3 verdict
directly (Security was the user's #1 Quality Attribute) and must be tracked into whichever design wins
the re-run.

**Resolved by this loop-back, pending a decision:** axis G (§2.2) now gives the migration question a
name and three concrete options (G1/G2/G3) — it was previously an unaddressed risk (ATAM RT-6, flagged
in `02-design-step-3-quality-attribute.md` §8.3 item 2). It is not yet *decided* which option to take;
that is Step 2/3's job, same as every other axis.

---

**Next step:** evaluate the eight designs above, with special attention to whether Designs 7 and 8
actually close the gap Step 3 found (§7 of `02-design-step-3-quality-attribute.md`) — do they look like
they can get Security 4/4 without Design 3's Reliability/Maintainability penalty? If you want any
design added, merged, or dropped, or think an axis has been misread, say so now — changing the design
set here is far cheaper than changing it after the ATAM. Once you are satisfied, run `/phase-2-step-2`
to re-run the ATAM — per Step 3 §8.3 item 3, this only needs to cover Designs 7 and 8 plus axis G
against the existing six; Designs 1–6's ATAM entries in `02-design-step-2-atam.md` do not need to be
redone. I will not proceed on my own.
