# Phase 1: Analyze — Push Notification System

Status: **selected working candidate (§9.1 #9): Candidate 2 — RTDB-Native, Backend-First.** Three
questions remain open in §9.2 (governance prerequisites, the §10 variant selection, and the VPS Node
version) before moving on to Phase 2.

> [!WARNING]
> **Revision 2 changed the recommendation.** This document was re-audited line by line against
> `PUSH_NOTIFICATION_PRD.md`. Seven deviations were found; the most serious one: the original
> analysis assumed the PRD's token schema was Firestore-based and treated the current single-token
> schema as a neutral choice — when in fact PRD §7.5 already draws an RTDB-shaped multi-token map.
> As a result the recommendation flipped from Candidate 4 to **Candidate 2/3**. The gap summary is
> in §5.1, the framing corrections in §6, the revised assessment in §7, and the new recommendation
> in §9.

---

## 1. Task summary

Build a production push notification system for the Manado Post news app, spanning two repositories:
breaking-news broadcasts to hundreds of thousands of devices (topic-based, zero VPS CPU load),
1-to-1 alerts (comment replies and similar), rich notifications with a hero image plus 3 action
buttons, resilience against Indonesian Android OEMs, and raw local storage for future use (with no
inbox UI). Full details: `PUSH_NOTIFICATION_PRD.md`.

The full context (stack, existing services) is in `00-context.md` and is not repeated here.

## 2. Constraints found by exploring the codebase

This is not a pure greenfield project — two production repositories are already running, each with
its own strict conventions. The constraints below bind *how* we implement, not *what* we build:

### 2A. Repository-level technical constraints

- **The frontend is plain JS, not TypeScript.** All new code uses `@ts-check` + JSDoc. This aligns
  with PRD §1 item 2 ("Zero Abstract Interfaces & Typed DTOs"), which *forbids* formal TypeScript
  interfaces and ES6 classes for providers — so there is no conflict here; the two reinforce each
  other.
- **Hexagonal structure is mandatory for new features** (`AGENTS.md` §4A), as demonstrated in
  `src/systems/news/`. This is consistent with the PRD's 4-capability-provider pattern
  (`{capabilities, dispose}`), so again no conflict.
- **Diff minimization** (`AGENTS.md` §1) — running a global formatter or tidying lines you did not
  touch is forbidden.
- **Grilling is mandatory before changing `package.json`** (`AGENTS.md` §7) — see §4. The PRD's
  "IMPORTANT NOTE" extends that grilling obligation to *every* decision that deviates from the PRD,
  not just dependencies.
- **New Architecture is already enabled** (`newArchEnabled=true`) on Android — good news for MMKV v3+
  (which requires New Arch) and it lowers the native-module linking risk.
- **There is no iOS Firebase configuration** (`GoogleService-Info.plist` is missing) — so the PRD's
  iOS scope ("nice-to-have", PRD §1 item 13) is in practice *not actionable* until that
  configuration is added. **Correction:** this does not mean iOS is 100% out of scope — PRD §5
  Module 1 requires the `requestIosPermissions` handle to exist in the DTO with a
  `Platform.OS === 'ios'` guard (returning `true` on Android). That handle costs nothing and must
  still be implemented.
- **The backend uses RTDB, with no Firestore** — PRD §2 itself says *"Primary Database: Firebase
  Realtime Database / Firestore"*, so using RTDB is **not a deviation from the PRD**. The only thing
  that deviates is the §7.3 cron pseudo-code, which literally calls `firebaseAdmin.firestore()`.
  See gap **G1** in §5.1 — this is the single most significant architectural decision point in this
  entire analysis.
- **The implementation sandbox is air-gapped** (`AGENTS.md` §8) — code that touches
  Firebase/FCM/GraphQL cannot be tested end to end inside the agent environment; real verification
  happens on the user's machine. Direct consequence: PRD Phase 5 (Verification & OEM Load Testing)
  **can only be run by the user**, not by the agent.
- **`NavigationContainer` at `src/App.js:248` receives neither `ref` nor `onReady`** — `navigationRef`
  is already created at `src/App.js:83` via `createNavigationContainerRef()` but is never attached.
  **Important correction:** fixing it is not a "side effect" or a bonus — PRD §1 item 9 and §6.3
  require it explicitly (`ref={navigationRef}` + `onReady={handleNavigationReady}`). That means this
  fix is **mandatory in every candidate that touches the frontend**, not a differentiating advantage
  of any one of them.

### 2B. Governance constraints from the PRD "IMPORTANT NOTE" (binding, and easily missed)

This section binds *how we work* during implementation and was **not reflected** in earlier versions
of this analysis. All of it affects candidate selection and estimates directly:

- **PRD supremacy** — the PRD takes priority over every other markdown file, including this analysis.
  If this document contradicts the PRD, the PRD wins.
- **At most 3 files per commit, staged and committed immediately** every time a file is
  created/modified/deleted. This makes candidates with a large code surface more expensive as a
  *process*, not just as code.
- **A Decision Log is mandatory** in `<subproject>/development_audits/<YYYY-MM-DD>.md` for *every*
  deviation from the PRD text. See §5.1 — at least 6 unavoidable deviations are already identified,
  so the Decision Log will be in use from day one.
- **Problem logs** go to `<subproject>/development_problems/<YYYY-MM-DD>_<summary>.md` for every
  runtime blocker or pitfall the user reports.
- **Chat transcripts** are stored in `<subproject>/development_chat_audits/`, or a Decision Log has
  to explain why that was not possible.
- **AGENTS.md must carry a pointer to the PRD on its very first line** — and here we have a **real
  finding**: `manado-post-intern/AGENTS.md` is **deleted in the working tree** (`git status` →
  ` D AGENTS.md`; the content still exists in `HEAD`), `manado-post-intern/CLAUDE.md` is **empty
  (0 bytes)**, and `manado-post-backend-intern` **has no AGENTS.md at all**. Every "AGENTS.md §N"
  reference in this document is accurate in content, but the file is not on disk.
  **Phase 3 prerequisite**: restore the frontend AGENTS.md, create the backend AGENTS.md, and insert
  the PRD pointer at the top of both.

## 3. Requirements

### Functional (from PRD §4, mapped to the real state of the code)

| # | Requirement (numbers and names exactly as in the PRD) | Status in the real code |
|---|---|---|
| F1 | Mass broadcasting via FCM topic condition with negation (`'topic_breaking' in topics && !('topic_muted_sports' in topics)`), **a single HTTP/2 request** to FCM, zero VPS CPU load | Does not exist. `admin.messaging()` is available but unused. |
| F2 | Targeted 1-to-1 push, cursor-streamed from SQLite in **chunks of 500 tokens** (PRD §7.2) | There is no SQLite in the backend at all. |
| F3 | Rich notification: `AndroidStyle.BIGPICTURE` + 3 action buttons (`Bookmark`, `Mute Topic`, `Share`), **working even when the app is killed** via `notifee.onBackgroundEvent` at root scope (PRD §6.1) | No Notifee. |
| F4 | Background article pre-sync into MMKV via Headless JS, **`AbortController` with a maximum 4-second timeout** (PRD §5 Module 4) | No MMKV. The article fetch path (`GetArticleDetail`) already exists and can be reused — but the PRD specifies the REST endpoint `https://api.news.id/...`; see gap **G4**. |
| F5 | Raw storage inbox (no UI), capped at `MAX_INBOX_ITEMS = 100`, **property merging required** on update (must not overwrite `isBookmarked`/`isRead`) | Does not exist. |
| F6 | OEM detection (Xiaomi/Redmi/Poco, Oppo/Realme, Vivo, Transsion) + a **multi-intent fallback chain** into Auto-Start settings, **plus** battery-optimization exemption via Notifee (`isBatteryOptimizationEnabled`, `openBatteryOptimizationSettings`) | Does not exist. `react-native-device-info` is already installed as a detection base. |
| F7 | iOS/APNs nice-to-have — at minimum a `requestIosPermissions` handle with a platform guard | Does not exist, and neither does the iOS Firebase configuration. The DTO handle is still mandatory (§2A). |
| F8 | Admin endpoint `/admin/queue-status` (pending jobs, `process.memoryUsage()`, expired token count) | Does not exist. There is precedent for a separate admin route (`/admoon`). |

### Binding architectural requirements (from PRD §1, as mandatory as F1–F8)

This section was **missing** from earlier versions of the analysis, even though the PRD calls it
"Core Architectural Principles" and it locks down the shape of the code. Several of these are
cross-repository contracts, so they directly affect candidate selection in §6:

| # | Requirement | Why it binds |
|---|---|---|
| A1 | **FCM payloads must be DATA-ONLY** (no top-level `notification` key) for Android news pushes | PRD §1 item 6, §6.1, §7.5. This is a **cross-repository contract**: the backend must send data-only, and the frontend must refuse to render via Notifee if `remoteMessage.notification` is present (the double-banner guard). If either side breaks it → duplicate notifications or missing action buttons. |
| A2 | **Headless scope isolation** — `setBackgroundMessageHandler` and `notifee.onBackgroundEvent` are registered at `index.js` root scope, not inside a component's `useEffect` | PRD §1 item 5, §6.1. Put them in the wrong place and the handlers do not run when the app is killed — exactly the condition that matters most for Indonesian OEMs. |
| A3 | **React State, not `useRef`**, for `systemCapabilities` in `PushNotificationContext.jsx` | PRD §1 item 3. With `useRef`, consumers read `null` forever with no re-render. |
| A4 | **Deterministic async teardown** — an `isMounted` flag plus a `cleanupFns` array, with every `dispose()` executed | PRD §1 item 4. Prevents zombie native listeners. |
| A5 | **Atomic navigation readiness flush** — `flushPendingIntents()` checks `navigationRef.current?.isReady()` **before** calling `shift()`, and is triggered by `onReady` | PRD §1 item 9, §5 Module 3, §6.3. This is what closes the bug in §2A. |
| A6 | **The `topic_` namespace** is standardized through `FORMAT_TOPIC`; sending raw strings is forbidden | PRD §5 Module 1 ("Hardcoded Topic Trap"). |
| A7 | **Idempotency guard** `hasInit` in all four providers; a second `init()` returns `{capabilities: null, dispose: noop}` | PRD §5 Modules 1–4, consistent across all modules. |

### Non-Functional (from PRD §4 and §7, feeding directly into the ATAM in §7)

- **VPS baseline: 2 vCPU / 4 GB RAM, with no Redis at all** (PRD §2) — this is the premise behind
  every number below
- VPS RAM < 50 MB and CPU < 5% during a 200,000+ token broadcast; the topic-condition path in
  PRD §7.2 is stricter still: **RAM < 30 MB, CPU < 1%**
- Client: Hermes ~30–60 MB RAM, ~200–600 ms background runtime
- Article pre-sync: **hard 4-second timeout** (`AbortController`) so it fits inside the Android
  Headless JS window
- MMKV serialization **< 5 ms**, guaranteed by the 100-item cap — zero main-thread jank
- Idempotency: `SHA256(article_id + broadcast_timestamp)` as the `idempotency_key UNIQUE` in the
  `push_queue` table, surviving backend restarts
- SQLite must run `PRAGMA journal_mode = WAL` + `PRAGMA synchronous = NORMAL` so that
  `/admin/queue-status` can read without locking the push worker
- Token hygiene: daily pruning at 03:00 off-peak, `LIMIT 1000` per run, **chunks of 30 items**
  (the Firestore `in` operator limit — see gap **G3**; this limit disappears if G1 is resolved as
  RTDB)
- Mandatory deletion order: commit to Firebase **first**, then `DELETE` from SQLite (to avoid
  orphaned records)

## 4. Library/dependency analysis (satisfying the "grilling" procedure in AGENTS.md §7)

This section is **not** an execution of `package.json` changes — that only happens in Phase 3. It is
the up-front answer to AGENTS.md's three mandatory questions, so that Phase 3 does not have to stop
for a fresh round of discussion.

### 4.0 Verified baseline (read from disk, not assumed)

| Fact | Value | Source |
|---|---|---|
| React Native | **0.81.6** | `node_modules/react-native/package.json` |
| React | 19.1.4 | same |
| New Architecture | **enabled** (`newArchEnabled=true`) | `android/gradle.properties` |
| Hermes | enabled (`hermesEnabled=true`) | same |
| minSdk / compileSdk / targetSdk | **24 / 36 / 36** | `android/build.gradle` |
| Kotlin | 2.1.20 | same |
| `react-native-nitro-modules` | **0.35.10 (already installed)** | `node_modules/.../package.json` |
| `@react-native-firebase/messaging` | 20.5.0 | same |
| Frontend package manager | **Yarn 3.6.4 Berry**, `nodeLinker: node-modules`, 2 active patches | `package.json`, `.yarnrc.yml`, `.yarn/patches/` |
| Backend `engines` | **absent entirely** | `manado-post-backend-intern/package.json` |
| Node on the dev machine | v24.13.0 | `node -v` |
| Node on the VPS | ❓ **unknown — must be checked** | no `.nvmrc`, no `engines` |

> **Revision 3 correction:** an earlier version stated *"the backend `package.json` sets
> `engines.node >= 18`"*. That is **wrong** — `engines.node >= 18` is in the **frontend**
> `package.json`. The backend has no `engines` field at all, which means the Node version on the VPS
> is entirely uncontrolled until we pin it ourselves.

### 4.1 Per-dependency grilling

| Dependency | Why we need it | Is there an existing native API instead? | Compatibility and risk (verified August 2026) |
|---|---|---|---|
| `@notifee/react-native` **9.1.8** | BigPicture style + 3 action buttons + Android background event handling are not available from `@react-native-firebase/messaging` alone (it only receives payloads; it does not render rich or interactive UI). | Nothing off the shelf. The only realistic alternative is **writing our own Android native module** with `NotificationCompat.BigPictureStyle` + `addAction` (~150–250 lines of Kotlin). | ✅ New Architecture is **supported** (`newArchitecture: true` in the React Native Directory), `peerDependencies: {react-native: "*"}` — nothing blocks RN 0.81.6. <br>⚠️ **SIGNIFICANT NEW RISK:** the `invertase/notifee` repository is **`archived: true`** on GitHub and the React Native Directory marks it **`unmaintained: true`**. The last npm release was 9.1.8 (Dec 2024), there is no deprecation notice, and downloads are still ~1.66M/week. In other words: **it works, but it is frozen** — there will be no future fixes for RN or Android. |
| `react-native-mmkv` **4.3.2** | A fast synchronous KV store for Headless JS pre-sync. `AsyncStorage` is async — it cannot meet the <5 ms NFR in PRD §5 Module 4. `EncryptedStorage` is designed for sensitive session data and carries encryption overhead. | `AsyncStorage` (installed, but async → fails the NFR). | ✅ **The most convincing compatibility story of the three.** MMKV 4.3.2 is built and tested against `react-native-nitro-modules` **0.35.9**; this repo already has **0.35.10** — same minor line, so the Nitro ABI matches. New Arch is already on (prerequisite met). <br>ℹ️ **Correction:** this document previously said "MMKV v3". The current line is **v4.x**; v3 is outdated. |
| `better-sqlite3` **13.0.3** | PRD §2 and §7.1 explicitly require SQLite WAL for a Redis-free queue. Synchronous API, mature. | ✅ **Node's built-in `node:sqlite`** — see the next row. This is a real alternative, not a theoretical one. | ⚠️ `engines.node: ">=22"`. It has no `prebuild-install` dependency and no `install` script, so installation depends on **compiling with `node-gyp` on the VPS** (requiring Python and a C++ toolchain). A backend with no `engines` means the VPS Node version is unverified. **This is the highest deployment risk of the three dependencies.** |
| **`node:sqlite`** (Node built-in — *replacement candidate*) | Meets exactly the same need: `DatabaseSync` (synchronous API), `db.exec('PRAGMA journal_mode = WAL')`, prepared statements. | — (this *is* the built-in API alternative the grilling procedure asks about) | ✅ **Zero new dependencies, zero native compilation, zero `node-gyp` risk.** Status: **Release Candidate (stability 1.2)**, no longer experimental since Node v22.13/v23.4, and it needs **no flags**. <br>ℹ️ **Revision 3 correction:** an earlier version called it "still experimental" — that is no longer accurate. <br>💡 Key logic: `better-sqlite3` 13.x **itself** requires Node ≥ 22, and `node:sqlite` has been available since Node 22.5. So any VPS capable of running `better-sqlite3` 13 **necessarily** also has `node:sqlite`. The dependency is therefore pure addition with no new capability. |
| 03:00 cron scheduler | PRD §7.3 needs a daily off-peak job. | **Achievable with no new dependency**: compute the milliseconds until the next 03:00 and use a recursive `setTimeout` inside the Express process, which PM2 keeps always-on. | ✅ **DECIDED by the user (§9): recursive `setTimeout`.** Zero dependency impact. Implementation note: recompute the delta on every cycle (do not use a 24-hour `setInterval`) so it does not drift or break across DST. |

### 4.2 Grilling conclusions

- **`react-native-mmkv`** — **low** risk, recommendation: install it. The Nitro prerequisite is
  already satisfied in the repo.
- **`better-sqlite3`** — **medium-to-high** risk, and **entirely avoidable**. Recommendation: replace
  it with `node:sqlite` and set `engines.node: ">=22"` in the backend. That removes one native
  dependency, one deployment failure point, and one piece of technical debt in a single move.
- **`@notifee/react-native`** — **medium** risk, but of a different kind: not an *installation* risk
  (New Arch is supported, RN 0.81 is not blocked) but a *long-term* one, because the repository is
  archived. There is no drop-in replacement that supports New Architecture:
  `react-native-notifications` (Wix) does **not** support New Arch yet; `expo-notifications` requires
  Expo Modules infrastructure; OneSignal/Braze/CleverTap are third-party push platforms that would
  **replace FCM** — a major PRD deviation and vendor lock-in at the same time. See §10 for how we
  handle it.

Note: `redis` in the backend `package.json` is a dead dependency (referenced nowhere but a comment).
Out of scope for push notifications, but worth recording as a separate cleanup item.

## 5. Existing vs Proposed Services & Gap Analysis

The service inventory is already documented in full, tiered by client / server / third-party /
proposed, in `00-context.md` §"Existing Services" — referenced here, not duplicated.

### 5.1 Gaps between the PRD and the real code (G1–G7)

An earlier version of this document referred to "gap G1" three times without ever defining it. Here
is the complete list. **Every gap whose resolution deviates from the PRD text requires a Decision
Log** (PRD "IMPORTANT NOTE") — the last column marks the ones that definitely will.

| # | Gap | What the PRD says | What is actually true | Decision Log? |
|---|---|---|---|---|
| **G1** | **FCM token schema** | §7.5 shows the schema `users/{user_id}/fcmTokens/{token}: {deviceInfo, provider}` plus `topics/{topic}: true`. That JSON shape is **RTDB-shaped**, and §2 does say "Realtime Database / Firestore". But §7.3 literally calls `firebaseAdmin.firestore()`. **The PRD is inconsistent with itself.** | RTDB stores **a single scalar token**: `token: <string>` at `SocialSignIn.js:47`, and users are stored under an auto-generated push key with `uid` as a child field — not at `users/{uid}` directly. Neither the `fcmTokens` map nor the `topics` map **exists yet**. | Yes, whichever way we go — because no path satisfies §7.3 and §7.5 simultaneously |
| **G2** | **Per-user `topics` map** | §7.5 requires `topics: { topic_breaking: true, ... }` stored per user | Does not exist at all. **Revision 3 correction:** this map is **not** required for `ACTION_MUTE` to work — `messaging().unsubscribeFromTopic()` (§6.1) talks directly to FCM, and the F1 topic-condition negation is evaluated by FCM against the device's subscriptions, not against our database. The real consequence of skipping G2: **topic preferences (including mutes) are lost when a token rotates, the user reinstalls, or switches devices** — because the new token is born with no subscriptions and there is nowhere to restore them from | Yes if skipped (deviates from §7.5) |
| **G3** | **`CHUNK_SIZE = 30`** | §1 item 12 and §7.3 lock the chunk at 30 because of the Firestore `in` operator limit | If G1 is resolved as RTDB, that Firestore limit **does not apply** — the number 30 has no basis (RTDB uses multi-path updates, not `in` queries) | Yes, if G1 = RTDB |
| **G4** | **Article pre-sync endpoint** | §5 Module 4 hardcodes the REST URL `https://api.news.id/v1/articles/{id}/summary` | This repo has no such endpoint. What exists is the Jawa Pos GraphQL path via `src/systems/news/` → `service.GetArticleDetail(id)` | Yes — the PRD endpoint is a placeholder and must be replaced |
| **G5** | **Navigation route name** | §5 Module 3 and §6.2 hardcode `navigate('ArticleDetailScreen', { articleId, category })` | The real route is named **`Article`** (`src/routes/index.js:281`), with params `Article: { articleId?: number \| string }` — **there is no `category` param** | Yes — screen name and params must be adjusted |
| **G6** | **Share URL** | §6.1 hardcodes `https://news.id/article/{id}` | The real domain differs; `src/utils/share.js` already exists (foreground only) and can be reused | Yes |
| **G7** | **`App.jsx` vs `App.js`** | §6.3 writes `App.jsx` and assumes `navigationRef = useRef(null)` is created inside `App()` | The real file is `src/App.js`; `navigationRef` is created at module scope (`src/App.js:83`) via `createNavigationContainerRef()`, not `useRef` — and this pattern is **more correct** for React Navigation and does not need to change | Yes (deviates from the text, but in the better direction) |
| **G9** | 🚨 **`POST_NOTIFICATIONS` is nowhere to be found** | The PRD only covers **iOS** permissions (`requestIosPermissions`, §5 Module 1). It **never mentions** Android notification permissions at all | `android/app/src/main/AndroidManifest.xml` only declares `INTERNET`, `CAMERA`, and `ACCESS_FINE_LOCATION`. **`POST_NOTIFICATIONS` is not declared**, even though `targetSdkVersion = 36`. Since Android 13 (API 33), apps targeting SDK ≥ 33 **must** declare this permission *and* request it at runtime — without it **notifications are silently blocked and nothing appears at all**. This is not an OEM problem; it applies to every Android 13+ device including Pixels | **Yes — a blocker, not merely a gap.** Must be in Phase 3/4 scope |
| **G10** | **The PRD's OEM list is incomplete for the Indonesian market** | §1 "Context & Scale" and §5 Module 2 only handle Xiaomi, Oppo, Vivo, and Transsion | According to the dontkillmyapp.com rankings, **Samsung sits at #4 with the worst score (5💩)** — more aggressive than Oppo (#8), Vivo (#11), or Transsion (#15) — yet it is **absent from the PRD list** despite a large Indonesian market share. OnePlus (#3, 5💩) is also missing. Huawei (#1) is a different case: its newer devices ship without Google Play Services, so FCM **does not work at all** rather than merely being throttled | **⏸ DEFERRED — user decision (2026-08-12): do not add Samsung for now.** F6 scope stays at the 4 brands in the PRD text (Xiaomi, Oppo, Vivo, Transsion). This gap is knowingly left open and can be revisited when a physical Samsung device is available to verify its Intent Activity |
| **G8** | **The §7.3 cron pseudo-code cannot be used as written** | §7.3 puts `firestore().collection('users').get()` — **a full scan of the entire user collection** — *inside* the chunk loop. With `LIMIT 1000` and `CHUNK_SIZE = 30`, that is 34 full scans every night. For hundreds of thousands of users that means millions of document reads nightly, which violates §7.3's own warning ("Unbounded Memory Loading Trap") and the VPS RAM NFR. Worse, its own comment says "STRICT FIRESTORE `in` OPERATOR QUERY LIMIT" while the pseudo-code **never uses an `in` query** — it scans everything and filters in JS, so the number 30 serves no purpose in that code | Yes, in every candidate — including candidate 5, whose whole point is literalism |

**The most important implication for §6:** because the PRD's §7.5 schema is **already** a multi-token
map, "keep the single-token schema as is" is a **deviation from the PRD**, not a neutral option.
Conversely, `/users/{uid}/fcmTokens/{token}` in RTDB is actually the **closest** thing to the PRD
text. The earlier version of this analysis had that relationship backwards, which is why it
recommended the wrong candidate.

## 6. Five candidate development paths

The PRD is already highly prescriptive about *architecture* (the 4-provider pattern, the SQL schema,
the topic-condition syntax) — so the five candidates below **do not propose five different
architectures** (that would violate PRD supremacy). Instead they are five different strategies for
closing the real gaps in §5.1: primarily **G1 (token schema)** and the ordering/phasing of work
across the two repositories.

**Two framing corrections from the previous version**, both arising from re-reading the PRD:

1. **"PRD-literal" ≠ "Firestore".** PRD §2 says *"Realtime Database / Firestore"* and the §7.5 schema
   is an RTDB-style JSON tree. Only the §7.3 cron pseudo-code calls `firestore()`. So an RTDB
   candidate is **not** a PRD deviation — candidate 5 below is more accurately described as
   "§7.3-literal", not "PRD-literal".
2. **Work ordering is not a free choice.** PRD §9 gives an explicit phased roadmap: Phases 1–2 are
   backend (SQLite WAL → `/admin/queue-status` → topic condition → 500-token cursor → 03:00 cron),
   Phases 3–4 are frontend (4 providers → `index.js` → context → `onReady`), Phase 5 is verification,
   and Phase 6 is a 10%→25%→100% canary rollout. A candidate that reverses this ordering deviates
   from the PRD and needs a Decision Log.

| # | Name | G1 resolution | Work ordering | PRD conformance | Core strategy |
|---|---|---|---|---|---|
| **1** | **Broadcast-Only MVP** | *Sidestepped* — topic broadcasts need no token storage at all (FCM manages topic membership) | Backend topic dispatch first, then a minimal Notifee frontend | **Partial** — aligned with §9 (backend first) but cuts F2/F5 and the Phase 2 cron; G2 is still needed for `ACTION_MUTE` | Send breaking news via topic condition and display BigPicture. **Defer** 1-to-1, the SQLite queue, the cron, and the MMKV inbox to a later iteration. |
| **2** | **RTDB-Native, Backend-First** | **Conforms to §7.5**: `/users/{uid}/fcmTokens/{token}` plus a `topics` map — exactly the PRD schema shape, staying in RTDB, and therefore multi-device | Backend finished and `curl`-able first, frontend follows | **Highest** — the schema matches §7.5 *and* the ordering matches the §9 roadmap. The only deviation left is G3 (chunk 30) | The backend becomes a demonstrable slice first; native-module risk (Notifee/MMKV) is deferred. |
| **3** | **RTDB-Native, Contract-First Parallel** | Same as #2 (conforms to §7.5) | Freeze the data-only FCM payload contract first (in writing), then work both repositories in parallel against it | **High** — schema conforms; ordering deviates mildly from §9 (parallel rather than sequential) | Suits two separate git repositories. **Specific added value:** requirement A1 (data-only payload) genuinely is a cross-repository contract — freezing it up front closes the double-banner risk the PRD warns about repeatedly. |
| **4** | **RTDB Single-Token As-Is, Frontend-First** | ⚠ **Deviates from §7.5** — keeps the scalar `token: <string>`; neither the `fcmTokens` map nor the `topics` map is created | Frontend first: `ref`+`onReady`, build the 4 providers, then the backend | **Second lowest after #5** — violates the §7.5 schema **and** reverses the §9 roadmap. Requires 2 structural Decision Logs | Smallest backend diff. **Correction:** fixing the `NavigationContainer` bug is **not** an advantage of this candidate — PRD §6.3 requires it in every candidate that touches the frontend. |
| **5** | **§7.3-Literal + Firestore** | Follow the §7.3 pseudo-code: add Firestore specifically for tokens/topics | Contract-first parallel, like #3 | **Illusory** — conforms only to §7.3 while violating the single-source-of-truth principle and adding operational surface | The code closest to the §7.3 text, but it introduces a second source of truth (RTDB + Firestore) to satisfy one piece of pseudo-code that the PRD itself does not enforce consistently. |

## 7. ATAM — Utility Tree and Per-Candidate Evaluation

The quality attributes are taken directly from numbers the PRD has **already** committed to (not
invented by me), so the ATAM scenarios have concrete acceptance criteria:

- **Performance/Scalability** — VPS RAM<50MB, CPU<5% @ a 200k broadcast (topic path: <30MB/<1%);
  client Hermes 30–60MB/200–600ms
- **Reliability & Delivery Guarantees** — SHA256 idempotency, WAL crash recovery, atomic nav flush
- **Maintainability** — aligned with AGENTS.md §10 (simplicity), diff minimization, hexagonal reuse
- **Security** — no hardcoded secrets, env-only
- **OEM/Battery Resilience** — purely client-side
- **Time-to-first-verifiable-slice** — how quickly there is one end-to-end flow that can actually be
  demonstrated or tested (relevant because the implementation sandbox is air-gapped — the sooner a
  real slice exists, the sooner the user can verify it on a real device)
- **PRD Conformance** *(new attribute)* — how many structural Decision Logs must be written because
  of deviations from the PRD text. This is a legitimate quality attribute on this project, because
  the PRD "IMPORTANT NOTE" makes deviation a real process cost (grilling + audit + the risk of the
  branch not being merged), not merely a matter of style.

| Candidate | Performance | Reliability | Maintainability | Security | OEM/Battery | Time-to-first-slice | PRD Conformance |
|---|---|---|---|---|---|---|---|
| 1. Broadcast-Only MVP | High — topic conditions are designed to put zero load on the VPS | Medium — no 1-to-1 idempotency, because that feature is deferred rather than implemented badly | **High** — smallest code surface, easiest to review | Same across all candidates | Untouched (independent of G1) | **Highest** — an end-to-end broadcast can be demonstrated with no SQLite or cron at all | Medium — ordering follows §9, but F2/F5 are cut from the release scope |
| 2. RTDB Backend-First | High | High — idempotency and WAL fully implemented | Medium | Same | Deferred to iteration 2 (no frontend slice yet) | Medium — the backend is demonstrable via curl, but there is no end-to-end proof reaching a device | **Highest** — §7.5 schema ✓, §9 roadmap ✓; only G3 needs a Decision Log |
| 3. RTDB Contract-First Parallel | High | High | Medium — needs extra discipline to keep two repositories in sync with the contract | Same | Progresses alongside the frontend | Medium-High — both sides progress together, but real integration only happens at the end | High — schema conforms; the parallel ordering deviates mildly from §9 |
| 4. RTDB Single-Token, Frontend-First | High (backend performance unchanged) | **Medium-Low** — F2 (1-to-1) only reaches the last device that logged in; without the `topics` map (G2), topic preferences and mutes are lost every time a token rotates or the user reinstalls | Medium — zero schema migration now, but the migration to §7.5 still has to happen later | Same | Same as the other candidates — **correction:** the nav-ref bug fix is required by PRD §6.3 in every frontend candidate, so it is not a differentiator | Medium — the frontend providers can be demonstrated visually first, **but the frontend is precisely the part that cannot be verified in the air-gapped sandbox**, so this is the longest unverified stretch of work | **Low** — 2 structural deviations (§7.5 schema + §9 ordering) |
| 5. §7.3-Literal + Firestore | High | High by design, **but** two sources of truth (RTDB+Firestore) add long-term consistency *risk* | **Low** — violates single-source-of-truth, adds operational surface (Firestore provisioning, new security rules, cost) | Larger surface for misconfiguring Firestore security rules | Same | Low — Firestore provisioning plus migrating `SocialSignIn.js` must happen before anything can be demonstrated | Illusory — satisfies §7.3 at the cost of §2 and data consistency |

The most significant **sensitivity point**: the G1 decision (candidates 2/3 vs 4 vs 5) moves *five*
attributes at once (multi-device reliability, the durability of topic preferences via G2,
maintainability, time-to-slice, and the security surface) — which is what makes G1 worth an explicit
user decision rather than an assumption of mine.

**Tradeoff point**: Candidate 1 (MVP) wins decisively on maintainability and time-to-slice, but
*sacrifices* functional coverage (F2 and F5 deferred) — valid if the priority is shipping breaking
news as fast as possible, less valid if 1-to-1 notifications are an urgent business need.

**Second tradeoff point (specific to candidate 3)**: the "parallel" advantage is only real if **more
than one person** is working. For one person working alone, the two repositories still get worked on
alternately — so candidate 3 effectively collapses into candidate 2 *plus* one extra contract
document to maintain. Its real value is not the parallelism but **freezing the A1 contract
(data-only payload) before any code is written**.

**Non-tradeoff (correcting the previous version)**: the `NavigationContainer` ref bug is not a
differentiating variable. PRD §1 item 9 and §6.3 require `ref` + `onReady` in every candidate that
touches the frontend, so counting it as a plus for Candidate 4 was an analysis error, not a real
trade-off.

**Cross-candidate risk**: Notifee's compatibility with RN 0.81 New Arch is unverified (§4) — an
equally large risk in any candidate that touches the frontend, and it must be verified at the very
start of Phase 3 before other code is built on top of it.

## 8. SQALE — Quality Risk Projection (not a measured score)

**Methodological note:** real SQALE measures *remediation cost* from actual code plus static tooling
(e.g. the SonarQube plugin). There is no code in this repository yet, so the table below is a
**projection of technical-debt risk** per candidate based on design, not a measured SQALE index. It
will be replaced with real scores once there is code for a static analyzer to look at.

| Candidate | Changeability (easy to change later?) | Testability (given the air-gapped sandbox) | Reliability debt | Portability/dependency debt |
|---|---|---|---|---|
| 1. Broadcast-Only MVP | High — small surface | High — few moving parts to trace manually | Low | Low — minimal dependencies for now |
| 2. RTDB Backend-First | High | Medium — the backend can be tested via curl without a physical device, which is friendlier to the sandbox | Low | Medium |
| 3. RTDB Contract-First Parallel | Medium — the contract document has to be maintained | Medium | Low, provided the contract is honoured | Medium |
| 4. RTDB Single-Token, Frontend-First | **Low-Medium** — migrating to the §7.5 schema later requires schema rework *plus* backfilling existing users' tokens; the debt grows with the user count | Low — the new frontend providers are only genuinely tested on a physical, non-sandbox device | Medium-High (the v1 limitation is deliberate, but the missing G2 makes F3 incomplete) | Medium |
| 5. §7.3-Literal + Firestore | **Low** — two sources of truth is a permanent synchronization failure point, and the debt grows with every new feature touching user data | Low | **High** — RTDB↔Firestore drift risk | **High** — Firebase project configuration grows more complex |

**Debt that applies to every candidate** (from §5.1): G4–G7 are PRD placeholders (`api.news.id`,
`news.id/article`, `ArticleDetailScreen`, `App.jsx`) that must be replaced with the repository's real
values. Small debt, but *certain*, and each replacement needs a Decision Log.

## 9. Recommendation & Open Questions

> [!IMPORTANT]
> **This recommendation has been revised.** The previous version recommended Candidate 4. After
> re-reading PRD §7.5 and §9, that recommendation was **wrong**: Candidate 4 is in fact the
> candidate that deviates most from the PRD (both the token schema *and* the roadmap ordering), and
> one of its main justifications (fixing the `NavigationContainer` bug) turns out to be required by
> the PRD in every candidate and therefore is not a differentiator. Correction details are in §5.1,
> §6, and §7.

**My recommendation** (not a final decision — that is yours): **Candidate 2 (RTDB-Native,
Backend-First)**, with **Candidate 3** as an equally valid variant if you want to work both
repositories in parallel. The reasons:

- **Highest PRD conformance.** The `/users/{uid}/fcmTokens/{token}` schema plus the `topics` map is
  *exactly* the shape PRD §7.5 draws, and backend-first ordering is *exactly* the PRD §9 roadmap
  (Phases 1–2 backend, Phases 3–4 frontend). Only one deviation remains (G3, chunk 30), and that one
  is unavoidable in any RTDB candidate.
- **Full functional coverage** (F1–F6, F8) with no multi-device limitation, and G2 (the `topics` map)
  is solved along the way so that `ACTION_MUTE` in F3 actually has somewhere to store its state.
- **Friendly to the air-gapped sandbox.** The backend can be verified with `curl` on your machine
  without a physical device; the frontend, which genuinely cannot be tested in the sandbox, is done
  later once the payload contract is settled.
- The `NavigationContainer` bug still gets fixed — not because of the candidate, but because PRD §6.3
  requires it in Phase 4.

**I recommend rejecting Candidate 5 (Firestore)** unless there is a concrete business need that
cannot wait. It only satisfies the §7.3 pseudo-code while violating §2 and the single-source-of-truth
principle — and its long-term maintainability cost is real (§7, §8).

**Candidate 4 remains selectable**, but only with eyes open: it needs two structural Decision Logs,
it leaves behind a schema migration debt that grows with the user count, and it makes F3 incomplete
without G2.

### 9.1 User decisions — ANSWERED (2026-08-12)

| # | Question | User decision | Consequence |
|---|---|---|---|
| 1 | G1 — token schema | **Yes** — move to the `fcmTokens` + `topics` maps per PRD §7.5 | Candidate 4 is eliminated. Multi-device is supported. `SocialSignIn.js` will be touched; a backfill strategy for existing users is required |
| 2 | G3 — pruning chunk | **Keep 30** | ✅ **G3 is removed from the deviation list.** `CHUNK_SIZE = 30` is kept exactly as §1 item 12 and §7.3 specify. On RTDB this number is merely conservative (34 multi-path operations for 1000 tokens instead of 2) — the cost is negligible, and in exchange we get full PRD conformance and zero Decision Logs for this item |
| 3 | v1 scope | **Required** — F2 and the pruning cron are in the first release | Candidate 1 (MVP) is eliminated. SQLite/WAL, `push_queue`, `expired_tokens`, the 500-token cursor, and the 03:00 cron are all in v1 |
| 4 | Cron scheduler | **Recursive `setTimeout`** | Zero new dependencies. `node-cron` will not be used |
| 5 | Timeline | *Not to be asked about* | This document will contain no calendar dates. The phase ordering is laid out without assuming deadlines |
| 6 | Dependency approval | **Compatibility analysis first** | Done — the results are in §4.0–§4.2 (verified August 2026). It produced two findings that changed the plan: Notifee's **repository is archived**, and `better-sqlite3` **can be replaced by the built-in `node:sqlite`** |
| 7 | AGENTS.md governance prerequisite | ⏳ **not yet answered** | Still open — see §9.2 |
| 8 | G10 — expand the OEM list | **No — deferred** | `OemBatteryProvider` (F6, §5 Module 2) stays at the 4 brands in the PRD text. Samsung is not added for now; it can be revisited if a physical device is available for verification |
| 9 | **Working candidate** | **✅ Candidate 2 (RTDB-Native, Backend-First)** | Candidate 3 will not be taken. The work ordering follows the PRD §9 roadmap exactly: finish and verify the backend via `curl` first, then the frontend. **Open note:** my recommendation is not to run "plain" C2 — combine it with Variant E (freeze the payload contract in writing) and Variant D (a Notifee verification gate early in Phase 3) from §10, so that the two risks that usually justify choosing C3 (cross-repository payload mismatch, and wasted backend work if Notifee fails) are also closed without actually working both repositories in parallel. This is not yet confirmed by the user — see §9.2 |

**Selected working candidate: Candidate 2 (RTDB-Native, Backend-First)** — decision #9 above.
Candidates 1, 3, 4, and 5 will not be taken.

However, the §4 findings (Notifee archived, `node:sqlite` available) open an improvement space that
**no candidate covers on its own** — because all of them treat the PRD dependency stack as fixed.
§10 addresses this, and decision #9 has already borrowed part of it.

### 9.2 Questions still open

1. **Governance prerequisites (§2B)** — `manado-post-intern/AGENTS.md` is deleted in the working
   tree, `CLAUDE.md` is empty, and the backend has no AGENTS.md. May I restore the frontend
   AGENTS.md from `HEAD`, create the backend AGENTS.md, and insert the PRD pointer at the top of
   both as the first step of Phase 3, per the PRD "IMPORTANT NOTE"?
2. **Which §10 variants to run on top of Candidate 2** — my recommendation is at minimum Variant D
   (the Notifee verification gate) plus Variant E (the payload contract frozen in writing), see
   decision #9. Variant A (`node:sqlite`) and Variant C (frontend additive-only) are also
   recommended but not urgent to confirm now. Do you agree with D+E as the minimum, or take all
   five, or none at all (plain C2)?
3. **The Node version on the VPS** — unknown, and there is no `.nvmrc` or `engines` in the backend.
   Run `node -v` on the VPS; the number determines whether `node:sqlite` is usable (it needs
   ≥ 22.13). Relevant mainly if Variant A is taken.

---

## 10. Five low-risk variants (on top of the already-selected Candidate 2/3)

The five candidates in §6 treat the PRD dependency stack as a constant. After the §4 verification,
two of those assumptions turned out to be improvable. The five variants below **do not replace**
Candidate 2/3 — all of them keep RTDB multi-token (decision #1), keep `CHUNK_SIZE = 30`
(decision #2), keep the full scope including F2 and the cron (decision #3), and keep the recursive
`setTimeout` (decision #4).

The only thing being varied is **how we reduce the risk of breakage and technical debt**, as
requested. All five rest on four verified findings:

- **T1** — `node:sqlite` (Release Candidate, no flags) meets 100% of the PRD's SQLite WAL needs with
  no native addon. Any VPS that can run `better-sqlite3` 13 necessarily has `node:sqlite`.
- **T2** — the Notifee repository is **archived**; it works today, but it will not be fixed tomorrow.
- **T3** — MMKV 4.3.2 is built against Nitro **0.35.9**; this repo has **0.35.10**. Compatible.
- **T4** — Yarn 3.6.4 Berry with 2 active patches. Every frontend dependency addition touches a
  `yarn.lock` that already carries patches — the area most likely to break a currently working build.

### Variant A — **Zero-Native-Addon Backend** ⭐ lowest breakage risk on the backend

**Change:** replace `better-sqlite3` with the built-in `node:sqlite`. Set
`engines.node: ">=22.13"` in the backend `package.json` (a field that currently does not exist).

| Advantages | Disadvantages |
|---|---|
| **Zero new backend dependencies.** The SQL schema, `PRAGMA journal_mode = WAL`, `synchronous = NORMAL`, prepared statements, and the synchronous API of PRD §7.1 are all supported by `DatabaseSync` | Release Candidate status (stability 1.2) — the API *could* change in a future Node release, though it is no longer experimental |
| Removes the biggest deployment risk: no `node-gyp`, no Python or C++ toolchain needed on the VPS | Requires Node ≥ 22.13 on the VPS — **must be verified first** (§9.2 no. 3) |
| Closes a real gap: a backend with no `engines` means the VPS Node version is uncontrolled. This variant forces that contract to exist | If the VPS turns out to run Node 18/20, this variant is out — but `better-sqlite3` 13 (`engines: >=22`) **would also be out**, so it is not a relative loss |
| Lowest technical debt: code that is never written cannot break | Slightly fewer examples and tutorials online than `better-sqlite3` |

**PRD deviation:** PRD §2/§7.1 names `better-sqlite3` explicitly. Requires **1 Decision Log**. Every
*behavioural* requirement (WAL, synchronous NORMAL, synchronous API, table schema) is still met 100%
— only the implementor changes.

### Variant B — **Notifee Version-Pinned + Adapter Seam** ⭐ tames T2

**Change:** install Notifee at an **exactly pinned** version (`9.1.8`, no `^`), and then **never call
the Notifee API directly from feature code**. All calls go through one thin adapter
(`infra/adapters/notificationRenderer.js`) exposing only the 4 functions actually used:
`displayRichBanner`, `cancelNotification`, `createChannel`, `onBackgroundEvent`.

| Advantages | Disadvantages |
|---|---|
| **If Notifee is ever broken by an Android/RN update, the surface to replace is a single file**, not something spread across 4 providers plus `index.js` | One extra layer of indirection (~60 lines) |
| Pinning prevents `yarn install` from pulling an unexpected version — relevant because the repo uses Yarn Berry with active patches (T4) | It does not remove the dependency, only makes it replaceable |
| Consistent with AGENTS.md §4A (hexagonal): Notifee is *infrastructure*, and `infra/adapters/` is exactly where it belongs | Requires discipline: one direct `import notifee` outside the adapter and the benefit leaks away |
| Zero cost now, pays off when needed | |

**PRD deviation:** none. PRD §5 Module 1 actually requires a DTO with pre-bound handles — this
adapter is the most direct way to satisfy that.

### Variant C — **Frontend Additive-Only** ⭐ lowest breakage risk on the frontend

**Change:** commit to the rule that the entire push system consists of **new files only**, with
exactly **two** touch points on existing files:
1. `src/App.js:248` — add `ref={navigationRef}` + `onReady={...}` (required by PRD §6.3)
2. `src/screens/Authentication/components/SocialSignIn.js` — write the token into the `fcmTokens` map

Everything else (the `index.js` handlers, the 4 providers, the context) lives in new files under
`src/systems/push/`.

| Advantages | Disadvantages |
|---|---|
| **The blast radius against the production app is limited to two files that can be counted and reviewed line by line** | `SocialSignIn.js` still has to be touched — unavoidable after decision #1 |
| Exactly in line with AGENTS.md §1 (diff minimization) and §4A (a new feature is its own hexagonal module) | Requires the discipline to resist "while I'm here, let me tidy this up" |
| Fits the PRD's ≤3-files-per-commit rule — new files are easy to split across commits | The new folder structure has to be agreed up front |
| Easy rollback: delete the folder and revert two lines | |
| **Mitigates T4:** touching as few existing files as possible reduces the chance of colliding with the 2 active Yarn patches | |

**PRD deviation:** G7 — PRD §6.3 writes `App.jsx` and `useRef`; reality is `src/App.js` with
`createNavigationContainerRef()` at module scope. Already recorded, **1 Decision Log**.

### Variant D — **Dependency-Gated Phasing** ⭐ prevents wasted work

**Change:** insert **one verification gate** at the very start of Phase 3, before a single line of
frontend code is written: install Notifee + MMKV, build a debug APK, and display **one** BigPicture
notification with **one** action button on a physical device. If it fails → stop, report, and
re-plan. Only once it passes do we build the 4 providers.

| Advantages | Disadvantages |
|---|---|
| **Directly answers the biggest air-gapped-sandbox risk**: the frontend cannot be verified by the agent, so this gate moves verification to the earliest and cheapest possible point | Adds one manual step on your phone before the main work starts |
| If Notifee turns out to have problems with RN 0.81.6/targetSdk 36 (T2: nobody is fixing it any more), you find out **before** writing 4 providers rather than after | Feels "slow" at the beginning |
| Tests T3 (Nitro 0.35.10 ↔ MMKV 4.3.2 compatibility) in the real world rather than on paper | |
| Tests T4 (`yarn.lock` conflicts with active patches) earlier | |

**PRD deviation:** none. PRD §9 Phase 5 already requires these tests; this variant simply moves part
of them forward into Phase 3.

### Variant E — **Contract-Frozen Data-Only Payload** ⭐ closes the only cross-repository bug class

**Change:** before any code, write one contract file (`push-payload-contract.md`) freezing the
data-only payload shape from PRD §7.5, then **enforce it on both sides with code**: the backend has
exactly one payload builder function (the only place a payload is constructed), and the frontend has
an explicit guard `if (remoteMessage.notification) return;` before calling Notifee.

| Advantages | Disadvantages |
|---|---|
| **Closes the only class of bug that genuinely crosses two separate git repositories.** If the backend mistakenly includes a `notification` key, the result is a duplicate banner **and** the loss of all 3 action buttons — the PRD warns about this in §1 item 6, §6.1, and §7.5 | One more document artifact to keep in sync |
| Enforcement through code (single builder + guard), not just good intentions in a document | The full benefit only shows up at integration time |
| Lets the backend be tested via `curl` against a settled contract, without waiting for the frontend | |
| This is the core value of Candidate 3 — obtainable **without** actually working two repositories in parallel | |

**PRD deviation:** none. This enforces the PRD rather than deviating from it.

### 10.1 Are the five mutually exclusive?

**No.** They are designed to be **complementary** and can all be taken at once:

| Variant | Addresses | Conflicts with other variants? |
|---|---|---|
| A | Backend native-addon risk | No |
| B | Notifee-archived risk | No |
| C | Risk of breaking the production app | No |
| D | Risk of wasted work | No |
| E | Cross-repository bug risk | No |

**My recommendation: take all five**, running on top of **Candidate 2** (backend-first, per the PRD
§9 roadmap). The combination satisfies all of F1–F8 and A1–A7, honours all four of your decisions,
and its total PRD deviation count is actually **lower** than plain Candidate 2 — because variants B,
D, and E enforce the PRD, while A and C each add only 1 Decision Log that is already recorded.

If you would rather take only some of them, the priority order by size of risk closed is:
**D → A → E → C → B**.
