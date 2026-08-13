# Context — Push Notification System (Manado Post)

> Replaces the default skill's `.workflow/push-notification/00-context.md`. On the user's explicit
> instruction, every workflow output (analyze/design/implementation/post-mortem) lives **only** in
> `AGENT_DOCUMENTATION/push-notification/`, not in `.workflow/`.

## Platform / Stack

Two separate git repositories, worked on as a single project:

| | Frontend — `manado-post-intern` | Backend — `manado-post-backend-intern` |
|---|---|---|
| Stack | Bare React Native 0.81.0, React 19.1.4, plain JS with `@ts-check`/JSDoc (not TypeScript) | Express 5 + TypeScript |
| Package manager | Yarn 3.6.4 (with patches) | npm |
| New Architecture | **Enabled** (`newArchEnabled=true`), Hermes enabled | — |
| Infrastructure | Android (primary target), iOS (nice-to-have, no `GoogleService-Info.plist` yet) | Single VPS, 2 vCPU / 4 GB RAM, **no Redis**, PM2, HTTPS terminated in Node in production |
| Current branch | `main` | `master` |

## What we are building

A push notification system for the Manado Post regional news app: breaking-news broadcasts to
hundreds of thousands of devices, topic subscriptions, 1-to-1 alerts, rich notifications (hero image
plus action buttons), and resilience against the Indonesian Android OEMs that aggressively kill
background tasks (Xiaomi, Oppo, Vivo, Transsion). The full specification is in
`../PUSH_NOTIFICATION_PRD.md` (`RN-PUSH-CAPABILITIES-UNIFIED-V2.2`) — that document overrides every
other markdown file, including this one.

Not a single push notification module existed in either repository when this workflow started.

## Existing Services (from a direct audit of the code, not assumptions)

**Client — React Native**
- `@react-native-firebase/{messaging,database,dynamic-links,auth,storage}` v20.4.0 — installed;
  `messaging()` is currently used only for `getToken()`/`requestPermission()` in
  `src/screens/Authentication/components/SocialSignIn.js:37-38`
- `react-native-device-info` v13 — installed, not yet used for OEM detection
- `react-native-nitro-modules` v0.35 — installed (prerequisite for MMKV v3+)
- `react-native-share` — used through `src/utils/share.js` (foreground only)
- React Navigation (`native-stack` + `bottom-tabs`), `navigationRef` created via
  `createNavigationContainerRef()` at `src/App.js:83` — **never attached to `NavigationContainer`**,
  a real pre-existing bug
- `EncryptedStorage` — the established encrypted local-persistence pattern (used for login sessions)
- `src/systems/news/` — a hexagonal module (core/entities, core/interfaces, core/services,
  infra/adapters, infra/mapper), including `service.GetArticleDetail(id)`

**Server — Express backend**
- `firebase-admin` 13.5.0 → **only `admin.database()` (Realtime Database)** is used.
  `admin.messaging()` is available but unused. No Firestore anywhere.
- Dependency-injection pattern at `src/app.ts:58-68` (instantiate once) plus `src/app.ts:109-120`
  (attach to `req`)
- `pino`/`pino-http`, `helmet` with a strict CSP, PM2 (`ecosystem.config.js`)
- `src/utils/promiseQueue.ts` — chained async serialization
- `src/utils/memCache.ts` — byte-aware LRU cache
- `src/config/index.ts` — the `requiredEnv()` pattern; the server refuses to start if an env var is
  missing
- `redis` is listed in `package.json` but **used nowhere** (dead dependency)

**Third-party platforms**
- Firebase Cloud Messaging (the delivery mechanism)
- Jawa Pos RSS + GraphQL (`https://api-jjmn.jawapos.com/api-jp-graphql/`) — the article content source

**Proposed (does not exist yet, candidate new dependencies)**
- Frontend: `@notifee/react-native`, `react-native-mmkv`
- Backend: `better-sqlite3`, a 03:00 scheduler mechanism (undecided — see `01-analyze.md`)

## Governance binding this project

- `manado-post-intern/AGENTS.md` §7: any change to `package.json`/`.yarnrc.yml`/`.yarn/patches/`
  must go through the "grilling" procedure before it is executed.
- `manado-post-intern/AGENTS.md` §10: simplicity over cleverness, plain naming.
- PRD "IMPORTANT NOTE": at most 3 files per commit, a Decision Log for every deviation from the PRD,
  and `development_audits/` / `development_problems/` / `development_chat_audits/` folders per
  subproject.
- The execution sandbox is air-gapped — network calls to Firebase/GraphQL will time out locally;
  final end-to-end verification has to happen on the user's connected machine.
