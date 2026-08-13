# Phase 2 Step 4 — High-Fidelity Design (System Context)

> The chosen design from Step 3 is **Design 8 — "Backend-Owned, Single Source of Truth, Queued +
> Adapter"**, with axis G resolved as **G2 (dual-read migration)**.
> Step 1 (designs): `02-design-step-1.md` · Step 2 (ATAM): `02-design-step-2-atam.md` ·
> Step 3 (scoring): `02-design-step-3-quality-attribute.md` · Stack context: `00-context.md` ·
> The specification that overrides everything else: `../PUSH_NOTIFICATION_PRD.md`.

Status: **Step 4 complete — System Context Diagram delivered. Step 5 (User Journey) not started.**

Prerequisite satisfied: Step 3 exists, is complete, and ends in a recorded decision (D8 + G2), not an
open recommendation.

---

## 1. The user's own account of the chosen design

Recorded verbatim in substance, because Step 4 asks for the user's explanation rather than mine — and
because the record should show the decision was understood, not merely accepted.

**Mechanism, as the user describes it:** the app still calls `messaging().subscribeToTopic()` itself
against FCM, then sends `POST /push/devices` and `POST /push/topics` to the backend (with Firebase ID
token verification server-side) so that the *backend* records tokens and topics into
`/pushRegistry/<uid>/fcmTokens` and `/pushRegistry/<uid>/topics` — the client never writes to RTDB
directly. For sending, neither broadcast nor 1-to-1 goes out inline: the HTTP endpoint writes one row
into `push_queue` and answers `202 Accepted`, while a single recursive-`setTimeout` worker drains that
queue in order — broadcast as one topic-condition request, 1-to-1 as a 500-token stream read directly
from `/pushRegistry` (not from SQLite). At the 03:00 pruning run, the backend already knows the owning
uid for every token because it just read them from `/pushRegistry`, so tokens that failed with
`Unregistered` can be deleted directly with no extra query or scan. On the frontend, all save-to-inbox
logic shares one module (`src/systems/push/`), and every Notifee call is collected behind a single
adapter file — so if Notifee ever has to be replaced, the change lands in one place.

**Reasoning, as the user gives it:** D8 combines backend ownership of the device list (client has no
write access at all, so RTDB rules can be `".write": false`) with the queue-first pattern and Notifee
adapter from Design 2, producing Security 4/4, Maintainability 3/3, Reliability 2/2 — the three
highest-priority attributes. It stores only one copy of tokens (unlike Design 3's two), so there is no
out-of-sync risk causing a device to silently stop receiving notifications. D8 is Pareto-dominant over
its strongest rivals (D2 and D3), meaning no reweighting of the four quality attributes can put another
design ahead. The only compromise is Delivery Latency (0/1, because everything is queued) — and that is
the user's lowest-priority attribute, so the trade is worthwhile.

**Assessment of this account:** accurate against `02-design-step-1.md` §3 and
`02-design-step-3-quality-attribute.md` §5–§6, including the Pareto-dominance argument (§6.0), which is
the strongest single justification in the record. One qualification follows in §2.1 — the Reliability
score of 2 is *conditional*, not unconditional, and the condition is now pinned down.

---

## 2. Deep analysis of Design 8

### 2.1 Resolving the last open score question (Step 3 follow-up item 8)

Step 3's banner left one item open: whether D8's Reliability should be 2 or 1, given finding **F5** —
that `subscribeToTopic`/`unsubscribeFromTopic` becomes a two-step operation in D8 (call FCM, then
mirror the change to our backend), where the second step can fail alone and leave FCM and
`/pushRegistry` disagreeing. The Reliability rubric's anchor for **2** requires *"no silent per-device
failure mode"*, and the attribute's own description includes *"topic preferences survive token
rotation"* — so F5 lands directly on this attribute rather than glancing off it.

**Resolution: the score depends entirely on whether the client-side outbox is built.**

| Configuration | What happens when the mirror-write fails | Reliability | D8 total | Consequence |
|---|---|---|---|---|
| **With the outbox** (Phase 3 item 4) | The failure is *written down* in MMKV and retried on the next successful app activity; FCM's own subscription already changed, so delivery behaviour is already correct. Residual harm is bounded and self-healing: `/pushRegistry`'s `topics` map stays stale only until the retry lands, and only matters if a token rotation happens first | **2** | **9** | D8 stands as chosen |
| **Without the outbox** | Nothing records the failure. `/pushRegistry` silently disagrees with FCM indefinitely; on token rotation the restore logic can re-subscribe a topic the user muted | **1** | **8** | **D7 + adapter (9) would overtake D8** — see Step 3 §6.3 |

This mirrors exactly how Step 3 §6.5 already treats the Security score of 4 (conditional on endpoint
auth). It converts a vague open item into a precise, checkable condition, and it raises the outbox from
"good practice" to **a load-bearing part of why D8 was selected**. If the outbox is ever cut from scope
during Phase 3, the design decision itself has to be revisited — that is now written down rather than
discovered later.

### 2.2 What actually gets built, by repository

D8's footprint is deliberately small. Nothing here is speculative; every item traces to a PRD
requirement or to a decision already recorded in Steps 1–3.

| Repository | Piece | Why it exists |
|---|---|---|
| Backend | Send-request intake (HTTP) | Accepts a broadcast or 1-to-1 request, writes one queue row, answers immediately (PRD §7.1) |
| Backend | Job list on disk | `push_queue` + `expired_tokens`, WAL mode — used exactly as PRD §7.1 draws them, with no extra tables |
| Backend | Sending worker | One recursive `setTimeout` loop draining the queue in order (PRD §1 item 12; scheduler choice = Phase 1 decision #4) |
| Backend | Device registration endpoints | `POST /push/devices`, `POST /push/topics` with server-side ID token verification — **the piece the PRD never anticipated** (finding F6) |
| Backend | Nightly cleanup at 03:00 | `LIMIT 1000`, chunks of 30, RTDB first then SQLite (PRD §7.3, with the mandatory G8 correction) |
| Backend | Admin status endpoint | `/admin/queue-status` (PRD §7.4, F8) |
| App | Start-up hooks at root scope | `setBackgroundMessageHandler` + `notifee.onBackgroundEvent` in `index.js` (PRD §1 item 5, §6.1) |
| App | Four capability providers | Exactly the four PRD §5 names and the `{capabilities, dispose}` DTO shape |
| App | Shared notification module | One copy of the save-to-inbox logic under `src/systems/push/` (axis E1) |
| App | Notification drawing adapter | The only file that imports `notifee` (axis E1 + adapter; Phase 1 Variant B) |
| App | Two edits to existing files | `src/App.js` (`ref` + `onReady`) and `SocialSignIn.js` (stop writing tokens, call the endpoint instead) |

### 2.3 The data-ownership map — D8's defining property

This is the single decision that produced D8's Security 4/4 and removed D3's worst failure mode, so it
is worth stating precisely:

| Data | Who writes it | Where it lives | Copies |
|---|---|---|---|
| Which phone follows which topic | The phone itself, via FCM's SDK | Google's infrastructure | 1 (authoritative for delivery) |
| Which device tokens belong to a user | **The backend, and only the backend** | `/pushRegistry/<uid>/fcmTokens` | **1** |
| A user's topic preferences (for restoring after token rotation) | **The backend, and only the backend** | `/pushRegistry/<uid>/topics` | 1 (a mirror of FCM's state, not a second authority) |
| Pending send jobs and failed tokens | The backend | SQLite `push_queue` / `expired_tokens` | 1 |
| Received notifications, pre-synced articles | The app | MMKV on the device | 1 |

Two consequences follow directly, and both were decisive in Step 3:

- **No token record has a second copy to drift against.** SP-D3.1 — the sharpest reliability
  sensitivity point found anywhere in the ATAM — has no expression in D8 (N-D8.2).
- **The client is not a writer of push data at all**, so RTDB rules for `/pushRegistry` reduce to
  `".write": false` (N-D8.1). Security stops depending on rules being written carefully and starts
  depending on the shape of the system.

The one nuance the user's summary should carry forward: `/pushRegistry/<uid>/topics` is a **mirror**
of FCM's state, not a competing authority. FCM decides delivery; our copy exists only so preferences
can be restored when a token rotates. That distinction is why F5's residual risk is narrow (§2.1) —
a stale mirror never causes a missed notification, only a wrongly-restored preference later.

### 2.4 Trust boundaries

Three boundaries matter, and D8 moves exactly one of them relative to today's code:

1. **Phone ↔ our backend** *(moved by D8)* — previously the app wrote to RTDB directly with its own
   credentials. Now it must ask the backend, and the backend must prove the caller is who it claims to
   be. This is the boundary that earns Security 4/4, and the boundary whose failure (SP-D8.1) makes D8
   worse than every alternative. Non-negotiable.
2. **Phone ↔ FCM** *(unchanged)* — topic subscription stays a direct phone-to-Google operation. It
   cannot be delegated to the backend, and D8 does not try to.
3. **Backend ↔ RTDB** *(unchanged in mechanism, changed in exclusivity)* — the backend already talks to
   RTDB with admin credentials; what changes is that it becomes the *only* writer of push data.

### 2.5 The three timing constraints, and how they differ

D8 has three independent clocks, and confusing them is the most likely source of a wrong number during
implementation:

| Clock | Bound | Source | How the number gets decided |
|---|---|---|---|
| Worker tick | Fast enough for acceptable breaking-news delay; slow enough not to spend CPU budget on polling an empty table | SP-D8.2 + PRD §7.2's CPU ceiling | **Measure on the real VPS** (Phase 3 item 5) — not a guess |
| Headless JS window | Hard 4 seconds for article pre-sync | PRD §5 Module 4, SP-G4 | Fixed by the PRD; also caps the background mirror-write timeout (F4) |
| Nightly pruning | 03:00, `LIMIT 1000`, chunks of 30 | PRD §7.3, Phase 1 decision #2 | Already fixed |

### 2.6 What D8 deliberately does not build

Recorded explicitly because the workflow's hard constraint is to avoid overengineering, and because
several of these were *considered and rejected* rather than overlooked:

- **No second token store.** No `device_tokens` table (that was D3's choice, and its cost).
- **No separate index node.** No `/tokenOwners` (that was D4's choice); pruning finds the owner from
  the registry read that produced the token in the first place.
- **No second send lane.** One queue, one worker (D5's two-lane split was rejected as more concepts
  than the problem needs).
- **No inbox UI.** Raw storage only, capped at 100 items — PRD §1 item 11 is explicit that building UI
  here would be over-engineering.
- **No new scheduler dependency.** Recursive `setTimeout`, per Phase 1 decision #4.
- **No Samsung/OnePlus OEM handling in v1.** Deferred by Phase 1 decision #8 (gap G10).

### 2.7 Known conditions carried into Phase 3

D8's strong score is conditional, and the conditions compound (ATAM TP-D8.3). All are already recorded
in `02-design-step-3-quality-attribute.md`'s status banner; repeated here as the checklist Step 4 hands
forward:

| # | Condition | Protects | If skipped |
|---|---|---|---|
| 1 | Server-side Firebase ID token verification on both new endpoints | Security 4/4 | Security drops to 1; D8 becomes the *worst* design in the set |
| 2 | Client-side outbox for failed mirror-writes | Reliability 2/2 | Reliability drops to 1; D7+adapter overtakes D8 (§2.1) |
| 3 | `AbortController` + timeout on every backend call from a background context | PRD §6.1 compliance | Violates the PRD's own "Hanging Headless Worker Trap" prohibition |
| 4 | Notifee adapter discipline — no direct `notifee` import outside the adapter | Maintainability 3/3 | S11 collapses back to D6-level exposure |
| 5 | Worker tick interval measured, not assumed | Delivery delay + CPU budget | An invented number that fails one bound or the other |
| 6 | `POST /push/devices` / `POST /push/topics` written into the Phase 1 roadmap | Schedule honesty | Unscheduled work discovered mid-implementation |
| 7 | PRD §9 Phase 5 Test 1 rewritten for RTDB pagination | Verifiability | The official acceptance test cannot be executed as written |
| 8 | G2 dual-read spanning two root paths | Existing users' targeted notifications | Installed users silently lose 1-to-1 delivery after release |

---

## 3. System Context Diagram

**How to read this:** the dashed box is the boundary of what this project builds. Everything outside it
either already exists in the two repositories or is a service we do not control. Boxes are named by
what they *do*, not by their class or file name; §3.1 maps each plain-language name to its real
artifact.

```mermaid
flowchart TB
    editor(["Newsroom editor<br/>publishes breaking news"])
    reader(["Reader<br/>with the app on an Android phone"])

    subgraph SCOPE["What this project builds — Push Notification System"]
        direction TB
        sending["Sending side<br/>accepts a send request, parks it in a job list,<br/>and hands one job at a time to Google"]
        keeper["Device record keeper<br/>the only thing allowed to write<br/>who owns which device"]
        receiving["Receiving side in the app<br/>draws the notification, remembers it offline,<br/>and works even when the app is closed"]
    end

    subgraph EXISTING["Already exists — we only connect to it"]
        direction TB
        appshell["The existing app<br/>sign-in, article screens, navigation"]
        apishell["The existing backend<br/>Express server and admin pages"]
    end

    subgraph OUTSIDE["Services we do not control"]
        direction TB
        fcm["Google's notification delivery<br/>knows which phone follows which topic"]
        rtdb["Firebase Realtime Database<br/>stores users and device records"]
        content["Jawa Pos article service<br/>supplies the article text"]
    end

    editor -->|"presses Send"| sending
    sending -->|"one request per broadcast"| fcm
    sending -->|"reads the device list<br/>when sending to one person"| rtdb
    fcm -->|"delivers to every phone that follows the topic"| receiving
    receiving -->|"shows the banner and its buttons"| reader
    reader -->|"taps Bookmark, Mute Topic or Share"| receiving
    receiving -->|"asks Google to stop a topic"| fcm
    receiving -->|"reports this device and its topics"| keeper
    keeper -->|"writes the only copy"| rtdb
    receiving -->|"pre-loads the article before it is opened"| content

    appshell -.->|"hosts, and opens the right article"| receiving
    apishell -.->|"hosts"| sending
    apishell -.->|"hosts"| keeper

    style SCOPE stroke-dasharray: 6 4
```

### 3.1 Legend — plain-language name to real artifact

| Name in the diagram | What it actually is |
|---|---|
| Sending side | Backend: send intake endpoint + `push_queue`/`expired_tokens` (WAL) + the recursive-`setTimeout` worker + the 03:00 cleanup + `/admin/queue-status` |
| Device record keeper | Backend: `POST /push/devices`, `POST /push/topics`, both behind server-side Firebase ID token verification, writing `/pushRegistry/<uid>/fcmTokens` and `/pushRegistry/<uid>/topics` |
| Receiving side in the app | App: root-scope handlers in `index.js`, the four PRD §5 capability providers, the shared `src/systems/push/` module, and the single Notifee adapter |
| The existing app | `manado-post-intern` — including the two files D8 touches: `src/App.js` and `SocialSignIn.js` |
| The existing backend | `manado-post-backend-intern` — the Express app the new routes and worker live inside |
| Google's notification delivery | Firebase Cloud Messaging: evaluates the topic condition and fans out to devices |
| Firebase Realtime Database | Existing `/users` tree plus the new `/pushRegistry` node |
| Jawa Pos article service | The existing GraphQL path behind `src/systems/news` (gap G4 — the PRD's `api.news.id` does not exist) |

### 3.2 What the boundary deliberately excludes

- **Topic membership itself.** It lives inside FCM and is written by the phone, not by us. Our
  `/pushRegistry/<uid>/topics` is a mirror kept for restoring preferences after a token rotation
  (§2.3) — drawing it inside our boundary as an authority would misrepresent how delivery works.
- **Article content and the news backend.** We read from it during background pre-sync; we do not own
  or change it.
- **Sign-in and identity.** We consume the Firebase ID token that existing sign-in already produces.
  D8 adds *verification* of that token on the backend, but does not add an identity system.
- **iOS delivery.** Out of scope in practice — there is no `GoogleService-Info.plist` in the repo
  (Phase 1 §2A). Only the `requestIosPermissions` handle with a platform guard is in scope.

---

## 4. What this step does NOT do

- **No User Journey diagram** — that is Step 5 (`/phase-2-step-5`), deliberately not started here.
- **No component-internal detail, file signatures, or function names** — that is Phase 3.
- **No code, no `package.json` changes, no repository files touched.** This document is the only
  artifact.
- **It does not reopen the design decision.** §2.1 sharpens a score condition; it does not change which
  design was chosen, and D8 remains selected.

---

**Next step:** review this System Context Diagram — particularly whether the boundary in §3.2 matches
your understanding of what this project owns versus merely connects to. Once satisfied, run
`/phase-2-step-5` for the User Journey diagram. I will not proceed on my own.
