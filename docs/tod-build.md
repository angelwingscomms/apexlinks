# x3 truth or dare: build plan

updated 2026-10-09. executable source: [plan/tod.plan.json](../plan/tod.plan.json).

## work sizing

18 substeps are complete, including all 17 preserved completion marks and QA setup. The rebalance divided 17 broad unfinished substeps into 40 bounded substeps: 39 now remain, 57 total. Each unfinished substep targets about **8,000 agent tokens**, usually **6,000–10,000**, assuming the same model, effort and comparable starting context. These are planning estimates; debugging, failures and session-history costs vary. They are not measured costs or enforced budgets.

The split follows bounded outcomes: one implementation concern or one small review matrix per session. Shared QA setup and existing evidence are reused. No token padding, abandoned requirements or newly completed work is implied. The changed denominator reflects smaller work units, not lost progress.

## completion and execution rules

- `[x]` means the narrowly scoped leaf is complete; a group completes only when all its children do. Prior implementation marks do not imply full runtime/release proof.
- Run `plan tod` for one leaf, and only that leaf. The plan CLI runs its gate when marking; manual evidence must describe actual observations.
- Preserve unrelated staged/working changes. No unit/integration suites, blanket formatting, direct deployment, migrations, remote grading or automatic peer sharing.
- This update changes plan documents only; no unfinished implementation was executed.

## shared context

x3 truth or dare, /home/ed/i/x2, rewritten 2026-10-09; unfinished work rebalanced into bounded sessions from the actual working tree. This is the replacement execution plan for the same feature. Ed authorized best-judgment decisions and all implementation steps, then requested this plan rewrite only and STOP. Do not implement anything during the rewrite. On a later explicit resume, execute one printed leaf at a time. No elder; Ed explicitly stopped elder calls. No workers/subagents requested. Read supplied AGENTS.md and ~/ed.md before product decisions.
STACK: TypeScript, pnpm only, SvelteKit/Svelte 5 runes, Tailwind tokens, Cloudflare app plus ws/ worker, existing ChatHub Durable Object, existing encrypted Qdrant message owner. New identifiers snake_case; stored/type/JSON keys single letters with definitions, persisted enums single characters. Scoring belongs only to src/lib/tod.ts; pair persistence and effects to ws/src/tod_store.ts; browser orchestration to src/lib/tod_client.svelte.ts; templates and routes do not own business rules. Never implement the unrelated lean_scale message-store migration.
PRODUCT: direct pair only, never self/group. /@chat/<username>?tod selects a local view, not acceptance. Explicit invitation and acceptance, each new game confirms 18+ and half-explicit disclosure; known under18 refused. Fixed mixed bank 540 truths/540 dares, 270 platonic/270 explicit per kind, no intensity switch. Non-graphic adult text prompts; no media responses. Server chooses random starter and persistent shuffled per-kind decks across rematches. Start9, accepted answer+1, skip-1, zero loses immediately; first starter reaching18 against17 grants one final turn to tie18/18; otherwise18 wins. Rejection is free, keeps prompt; local rejected attempts private. Explicit peer-review candidate is temporarily shared, approver must be other player; cancellation/skip/end invalidate approval. End is confirmed and neutral. No timer, expiry, offline forfeiture, or free redraw. Separate chat/game drafts and no forced view switch.
CONTRACT: authenticated session supplies actor. Sorted stable user pair routes every command to smaller uid's ChatHub. One transaction commits snapshot/revision/deck/receipt/turn reference/encrypted effects; external I/O afterwards. Request UUID j plus game i/revision v prevents duplicate/stale actions; retain identical pending request on uncertain network result. TodAction uses i invite,j accept,q pick,a local-accepted answer,r peer-review,d decline,w withdraw,y approve,n reject,c cancel,s skip,e end; a requires z='j1-82a2fadf-v1'. This client version is compatibility metadata, NOT cryptographic proof of an honest local grade. Never claim cheating prevention. API replies g/r/e and optional h turn reference; failures never masquerade as absence.
PRIVACY: accepted answers use one canonical encrypted message; turn records contain message id, prompt, scores, never a raw answer copy. Review candidate clears after resolution. Edits/delete preserve score and respect visibility everywhere including recap/quotes/other devices. Hints contain only pair/game/revision/time; push/preview generic and mute-aware. Local Julia only; no remote grading or silent upload. Pin Julia revision82a2fadf8fccfccdc5fd4e1009ba8f1a265eb7a8 and ONNX runtime1.22.0. Optional download about590MB, WebGPU prerequisite checked first, cancel/retry/manual approval always available. Static runtime assets are ~24MB; do not commit 550MiB weights.
STATUS: d=1 means that narrowly named implementation outcome was inspected as complete, not that its entire parent is playable or released. Steps1–2 shipped in d7e4c30/c1b6f6a. Prompt editorial work is committed/pushed in c3279bf; other complete implementation leaves may still be uncommitted. Preserve completed work rather than redo. Initial baseline54 errors64 warnings33 files; latest saved check47 errors64 warnings32 files includes subsequently fixed ChatThread resolve diagnostic and unrelated tests/mobile-nav.e2e.ts error. Latest saved production build passed; current tree needs fresh scoped checks. No unit/integration tests unless Ed explicitly requests; use type/lint/build plus manual browser review and durable evidence documents. Do not run pnpm test, broad pnpm format, or outdated baseline gates from other plans.
WORKSPACE: preserve unrelated logs/.gitignore/layout/test/e2e changes; package.json and pnpm-lock.yaml mix unrelated e2e additions with our ONNX dependency, stage only ONNX portions. Never stage .env/ws/.env/credentials/logs. Dev process66129 was started once after confirming none, output .dev-logs/tod-server.log; inspect processes/logs before any start and use only an isolated local QA pair, never real users. UI review uses agent-browser headless9223. No destructive git/migration/irreversible remote acts without yes. Commit/push finished feature only; deploy via configured push builds, never wrangler deploy. Planner edits only plan/tod.plan.json and its human-readable docs/tod-build.md now. Existing plan/*.plan.json remain unrelated and untouched.
TOKEN SIZING: each unfinished leaf targets about8,000 agent tokens, with a planning range6,000–10,000 using the same model/effort and comparable cold-session context. Include inspection, implementation/review, tool text and gate handling. This is an estimate, not a hard budget or billing guarantee; debugging/environment failures can exceed it. Large binary downloads and waiting affect time, not equivalent token work. Never pad an easy leaf or omit necessary work to fit a number. If an unforeseen issue changes scope, block for the planner to split that leaf; preserve its unfinished mark. Do not launch other agents or set a goal token budget.
EFFICIENCY: one printed leaf per execution; keep original parent ids, never redo completed children. Reuse docs/tod-qa-context.md for browser sessions and origins after qa_pair_setup. Manual evidence uses dedicated headings per leaf in the named existing report, captures actual observations, and distinguishes source tracing from runtime proof. Later acceptance summaries link evidence rather than repeating every matrix. Build gates write .dev-logs/tod-gate-build.log; inspect its tail only on failure, keeping normal gate output small. No application code, browser runs, implementation gate runs, remote service changes or release happen during this rebalance.
COMMITS: commit/push completed leaf work using an explicit reviewed path list, preserving unrelated staged/working changes. If a shared feature file also contains earlier unverified work, stage only this leaf's hunks; do not expose unfinished code by committing the whole file. Dependency/staging leaves preserve prepared index content; final release pushes only the finished integrated feature. Read plan/tod.log and plan/tod.notes.md before further amendments.

## steps

### [x] 1. shared game rules and protocol — complete

completed leaves: 2/2.

#### [x] `shared_rules.typed_state`

src/lib/tod.ts defines TodGame, TodAction, TodTurn, TodReply and strict validators for invitation, choice, prompt, review and finished phases. Compact stored enums and field definitions are present. Snapshot membership and command shape reject client identity, score or prompt injection. The domain can be imported by browser and worker. Preserve these exports and the accepted-answer compatibility version; runtime grading integrity is deliberately not represented as server attestation.

proof gate:

```sh
pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts
```

#### [x] `shared_rules.score_transitions`

src/lib/tod.ts apply_tod and settle_tod_turn own all score changes, turn alternation and results. Start9, acceptance+1, skip-1, zero immediate loss, neutral endings, starter18/opponent17 final chance and18/18 draw are implemented. Actor, game, revision and phase checks protect transitions. Review cancellation/rejection restores the locked prompt and clears shared candidate. Both starter indexes were traced in the original verification record; later manual matrix proves integrated behavior.

proof gate:

```sh
pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts
```

### [x] 2. pair owner and lifecycle API — complete

completed leaves: 2/2.

#### [x] `durable_lifecycle.pair_transactions`

ws/src/tod_store.ts fetch_tod stores the sorted pair in the smaller uid's existing ChatHub. Validated snapshots, request fingerprints, UUID receipts, previous-game retention and finished metadata commit transactionally. Reads never create games. Concurrent invitations return one invitation without accepting it. Duplicate acceptance cannot reset9/9 or reroll the starter. Rematches use a new game id while the pair persists. No new Durable Object class, namespace or migration was introduced.

proof gate:

```sh
test -f ws/src/tod_store.ts && rg -q 'compact_receipts' ws/src/tod_store.ts
```

#### [x] `durable_lifecycle.authenticated_bridge`

src/lib/server/tod.ts get_tod/post_tod, src/routes/api/tod/[peer]/+server.ts, ws/src/index.ts and ChatHub authenticate transport and participant identity. JSON/origin/session/rate checks guard writes; eligibility reads distinguish outage from absence and reject known under18. Invitation/acceptance require adult disclosure confirmation. Replies are validated, private/no-store and fail unavailable on malformed or older-worker responses. Ending/declining/withdrawing remain available without a dependency on profile age storage.

proof gate:

```sh
test -f 'src/routes/api/tod/[peer]/+server.ts' && rg -q 'assert_session_current' src/lib/server/tod.ts
```

### [x] 3. fixed content and persistent random decks — complete

completed leaves: 3/3.

#### [x] `prompt_bank.inventory_structure`

src/lib/data/tod_prompts.ts exports tod_prompts, tod_prompt_for, tod_prompts_for and tod_prompt_version. Version1 contains1080 stable ids and unique texts:540 truths/540 dares and270 of each kind/category combination. All current dares ask for written output and carry the appropriate requirement; there are no media/third-party proof demands. This completes inventory structure only; generated frame/topic combinations still need editorial review before release.

proof gate:

```sh
pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_prompts.ts
```

#### [x] `prompt_bank.persistent_draws`

ws/src/tod_store.ts read_deck, random_index and shuffled_deck maintain distinct per-pair truth/dare decks across rematches. Cryptographic unbiased Fisher–Yates draws consume a cursor alongside the locked prompt and command receipt. Stale/replayed picks do not consume another entry. Exhaustion reshuffles only its kind and prevents a cycle-boundary immediate repeat. Invalid stored versions fail closed. Preserve ids and bank version during the remaining pre-release wording edits.

proof gate:

```sh
rg -q 'function shuffled_deck' ws/src/tod_store.ts && rg -q 'tod_prompt_version' ws/src/tod_store.ts
```

#### [x] `prompt_bank.editorial_finish`

1. Polish src/lib/data/tod_prompts.ts topic/frame combinations to remove nested what/how grammar, repeated therapy-style requests and unclear tasks; retain exact counts, stable ids and fixed mixed selection. Explicit means adult attraction/intimacy without graphic instructions.
2. Every dare must be feasible as text and its requirement must match the text; never promise a judge proves physical completion or honesty.
3. Record a full-bank editorial audit and exact inventory/uniqueness/length/category counts in docs/tod-content-review.md. Include original authored provenance. Mark only after inspecting every generated prompt.

premise: `test -f src/lib/data/tod_prompts.ts`.

proof gate:

```sh
test -f docs/tod-content-review.md && rg -q '1080' docs/tod-content-review.md && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_prompts.ts && pnpm exec eslint src/lib/data/tod_prompts.ts
```

### [ ] 4. answer submissions and peer review — implementation done; integrated proof pending

completed leaves: 2/4.

#### [x] `answer_review.server_resolutions`

fetch_tod in ws/src/tod_store.ts implements pick, accepted answer, peer-review request, approval/rejection/cancellation and skip through apply_tod. Public commands supply intent/text, not prompt content or points. Only the other participant may approve; review text is fixed until resolution and clears on cancel/reject/skip/end. Accepted answers and skips commit one immutable turn reference. Prompt and text limits are boundary validated. Browser-local rejection never calls a scoring endpoint.

proof gate:

```sh
rg -q 'is_tod_turn' ws/src/tod_store.ts && rg -q 'tod_judge_version' src/lib/tod.ts
```

#### [ ] `answer_review.race_proof`

race proof, in three similarly sized sessions

completed leaves: 1/3.

##### [x] `answer_review.race_proof.qa_pair_setup`

estimated work: about 8,000 agent tokens (6,000–10,000).

1. Establish reusable isolated QA users, two independent authenticated contexts and one additional tab using src/routes/api/auth/register/+server.ts and the existing login flow. Headless sessions must not share auth cookies.
2. Inspect .dev-logs/tod-server.log and src/routes/api/wstoken/+server.ts; confirm app7227 and local worker8787, with local-only WS_ORIGIN override when needed. Reuse an existing server.
3. Record sanitized context names, stable QA ids, origins, restart/restore procedure and invitation/acceptance smoke in docs/tod-qa-context.md. Keep credentials out of docs; no real accounts or global browser changes.

premise: `test -f src/routes/api/auth/register/+server.ts`.

proof gate:

```sh
test -f docs/tod-qa-context.md && rg -q '^## qa setup' docs/tod-qa-context.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `answer_review.race_proof.replay_and_authorization`

estimated work: about 8,000 agent tokens (6,000–10,000).

Using docs/tod-qa-context.md contexts and src/routes/api/tod/[peer]/+server.ts, inspect six bounded cases: duplicate acceptance, duplicate accepted answer, duplicate peer approval, outsider read/write, self-approval and client-selected prompt/score fields. Replays keep exactly one starter/revision delta/canonical row; forbidden attempts reveal no content. Keep identical request UUID/body for each replay and verify both participants' snapshots. Record actual statuses and observations under replay and authorization in docs/tod-race-review.md. Fix only defects exposed by these cases, in the existing rule/transport owners; scoring never moves into routes.

premise: `test -f docs/tod-qa-context.md`.

proof gate:

```sh
test -f docs/tod-race-review.md && rg -q '^## replay and authorization' docs/tod-race-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `answer_review.race_proof.resolution_conflicts`

estimated work: about 8,000 agent tokens (6,000–10,000).

Exercise five paired conflicts through the authenticated public API on the QA pair: skip versus approval, cancel versus approval, end versus answer, accept versus invitation withdrawal and an earlier-rematch command versus the new game. Capture each starting game/revision, winning snapshot and losing response, then inspect canonical history for one resolution. Record under resolution conflicts in docs/tod-race-review.md. Preserve fixed request ids and the existing transaction/reducer design in ws/src/tod_store.ts and src/lib/tod.ts. Reuse setup; no new test runner, fake snapshots or direct score writes.

premise: `test -f docs/tod-race-review.md`.

proof gate:

```sh
test -f docs/tod-race-review.md && rg -q '^## resolution conflicts' docs/tod-race-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 5. canonical encrypted history — partial

completed leaves: 2/7.

#### [x] `canonical_history.encrypted_archive`

src/lib/types.ts Message.gd describes prompt/turn/result metadata. ws/src/tod_store.ts commits encrypted answer/result/skip messages into its outbox with deterministic ids and immutable turn references. src/lib/server/chat.ts archive_tod_msg reuses the existing encrypted message owner and strict existence reads; retries do not replace edited/deleted records. TodTurn validation disallows raw answer x. No accepted answer copy remains in durable turn metadata or final snapshots. Qdrant stays the current message store.

proof gate:

```sh
rg -q 'export async function archive_tod_msg' src/lib/server/chat.ts && rg -q 'tod-out:' ws/src/tod_store.ts
```

#### [x] `canonical_history.visibility_and_rows`

MessageRow.svelte renders prompt plus canonical accepted text, skip and result rows, and edited/deleted states. src/routes/api/messages/[id]/+server.ts verifies participant/group authorization before present(), supports hidden-for-me content and sets private/no-store. src/lib/server/chat.ts edit_msg prevents deleted-answer resurrection and non-answer game-row edits; points never regrade. TodClient recap reads the canonical message id rather than a raw turn copy. These owners exist; multi-device deletion propagation still has a separate unfinished leaf.

proof gate:

```sh
rg -q 'gd' src/lib/components/MessageRow.svelte && rg -q 'present' 'src/routes/api/messages/[id]/+server.ts'
```

#### [ ] `canonical_history.all_device_deletion`

canonical edits and deletion, implementation then device proof

completed leaves: 0/2.

##### [ ] `canonical_history.all_device_deletion.mutation_visibility`

estimated work: about 8,000 agent tokens (6,000–10,000).

1. In src/routes/api/messages/[id]/delete/+server.ts broadcast game delete-for-all to both participants, including the initiating uid's other devices; retain owner-only delete-for-me.
2. Bound game-answer edits to answer_max through src/lib/server/chat.ts edit_msg and the edit route. Reject tombstone/non-answer edits without regrading.
3. Reconcile edited/delete/hide rows, canonical recap and cached quotes in ChatThread.svelte. Existing same-device behavior stays in the shared owner. Inspect the changed UI and record its local behavior in docs/tod-history-review.md; the full cross-device matrix belongs to the next child.

premise: `test -f src/lib/components/ChatThread.svelte`.

proof gate:

```sh
test -f docs/tod-history-review.md && rg -q 'answer_max' src/lib/server/chat.ts && pnpm exec eslint 'src/routes/api/messages/[id]/delete/+server.ts' 'src/routes/api/messages/[id]/edit/+server.ts' src/lib/server/chat.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `canonical_history.all_device_deletion.device_visibility_pass`

estimated work: about 8,000 agent tokens (6,000–10,000).

Use the QA sender context, sender's additional tab and peer context for three cases: edit accepted answer, delete for me and delete for all. Inspect normal history, recap and a cached reply quote in each context, then reload. Own other devices must update immediately, hidden content must stay hidden, edits must not resurrect tombstones, and all scores/results remain unchanged. Record the visibility matrix and snapshots under device visibility in docs/tod-history-review.md. Reuse the completed mutation implementation; fix only a regression exposed by this bounded matrix.

premise: `test -f docs/tod-history-review.md`.

proof gate:

```sh
test -f docs/tod-history-review.md && rg -q '^## device visibility' docs/tod-history-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `canonical_history.archive_recovery`

archive recovery, server signal then client and outage proof

completed leaves: 0/3.

##### [ ] `canonical_history.archive_recovery.history_ready_delivery`

estimated work: about 8,000 agent tokens (6,000–10,000).

In ws/src/tod_store.ts flush_tod add a dedicated history-ready hint carrying only pair/game/revision/time and canonical message ids after a successful archive. Persist its per-hub delivery progress independently of the existing game hint so a delayed archive still signals availability; do not replay attention labels. ChatHub's protected /tod-deliver validates/authenticates and relays this hint to both hubs, including after a newer game revision. Validate bounded outbox records and retain deterministic ids/alarm recovery. Preserve the ordinary t hint contract. This child completes server delivery, not browser reaction.

premise: `test -f ws/src/tod_store.ts`.

proof gate:

```sh
rg -q 'history_ready' ws/src/tod_store.ts && rg -q 'history_ready' ws/src/hub.ts && pnpm exec eslint ws/src/tod_store.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `canonical_history.archive_recovery.history_ready_client`

estimated work: about 8,000 agent tokens (6,000–10,000).

Handle the authenticated history-ready hint explicitly in src/lib/tod_client.svelte.ts TodClient.start and ChatThread.svelte. Refresh authorized normal history and matching recap by canonical ids without replacing current scores/game from an older hint. Neutral final results with no last-turn recap timer must appear after delayed archival. Discard other-pair frames, deduplicate refresh work and clean up subscriptions. Existing deleted/hidden canonical content remains authoritative. Inspect a local delayed-history notification and record behavior under history ready client in docs/tod-history-review.md; server outage injection is the next child.

premise: `rg -q history_ready ws/src/tod_store.ts`.

proof gate:

```sh
test -f docs/tod-history-review.md && rg -q 'history_ready' src/lib/tod_client.svelte.ts && pnpm exec eslint src/lib/tod_client.svelte.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `canonical_history.archive_recovery.archive_outage_pass`

estimated work: about 8,000 agent tokens (6,000–10,000).

On the isolated local QA game simulate archive dependency failure through a reversible local worker endpoint override, restoring it after observation; never alter production Qdrant or real messages. Observe an answer resolution and a neutral finish while archive is unavailable, then recover it. Both snapshots keep committed scores and each canonical row appears once in both open chats through history-ready delivery. Replay a retained archive id after edit/delete and verify it cannot overwrite either. Record override/restoration, queue recovery and final rows under archive recovery in docs/tod-history-review.md; no permanent fault switch or test suite.

premise: `rg -q history_ready src/lib/tod_client.svelte.ts`.

proof gate:

```sh
test -f docs/tod-history-review.md && rg -q '^## archive recovery' docs/tod-history-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 6. real time and reconnect — partial

completed leaves: 2/6.

#### [x] `realtime.authenticated_hints`

ws/src/hub.ts owns protected /tod-deliver, internal target-hub validation, membership checks and per-conversation revision/time deduplication. ws/src/tod_store.ts flush_tod delivers bounded hint records to both hubs after committing the game; ChatHub's shared drain promise/alarm retries effects. Hints contain only type,pair,game,revision,time and no prompt/candidate/answer. src/lib/ws.ts provides ws_up reconnect notification and removes inbound raw payload logging. Public routing does not expose arbitrary unauthenticated game delivery.

proof gate:

```sh
rg -q '/tod-deliver' ws/src/hub.ts && rg -q 'ws_up' src/lib/ws.ts
```

#### [x] `realtime.snapshot_reconciliation`

src/lib/tod_client.svelte.ts TodClient subscribes before fetching, validates pair membership, ignores older same-game snapshots and refreshes on hints, reconnect, visibility and online events. Read epochs discard late results. Known game state survives read failures and null snapshots. Pending mutation retries retain identical UUID/body; successful receipt replay with no latest-turn metadata triggers a fresh read. No periodic game polling drives real time. The class disposes subscriptions, recap timer and model worker on peer change/destruction.

proof gate:

```sh
rg -q 'class TodClient' src/lib/tod_client.svelte.ts && rg -q 'visibilitychange' src/lib/tod_client.svelte.ts
```

#### [ ] `realtime.offline_and_stale_drafts`

connection state and stale drafts, separate implementations

completed leaves: 0/2.

##### [ ] `realtime.offline_and_stale_drafts.connection_freshness`

estimated work: about 8,000 agent tokens (6,000–10,000).

In TodClient.start/refresh/send track connection freshness using navigator.onLine, websocket close/open notification and snapshot success/failure; add only the needed connection notification to src/lib/ws.ts. Preserve the known snapshot during failures. TodPanel and ChatThread must explain offline/stale state, disable shared-state mutations while disconnected, and still allow drafting. An uncertain mutation keeps its exact UUID/body and exposes an explicit retry after reconnect. Inspect offline/online UI using the QA contexts and record under connection freshness in docs/tod-realtime-review.md. Draft transfer after another device advances belongs to the next child.

premise: `test -f src/lib/tod_client.svelte.ts`.

proof gate:

```sh
test -f docs/tod-realtime-review.md && rg -q 'connected|offline' src/lib/tod_client.svelte.ts && pnpm exec eslint src/lib/tod_client.svelte.ts src/lib/ws.ts src/lib/components/TodPanel.svelte && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `realtime.offline_and_stale_drafts.stale_draft_retention`

estimated work: about 8,000 agent tokens (6,000–10,000).

TodClient.accept currently clears draft on game/turn/prompt identity change. Preserve an unfinished answer separately with its original identity; TodPanel offers explicit reuse or discard before it can become the current prompt's draft. Never auto-send or grade stale text, and never mix it with the normal chat draft. Keep local grading captured against game/revision/text; a late grade cannot submit after transfer or another device's resolution. Inspect one same-turn revision and one advanced-turn case, recording under stale draft retention in docs/tod-realtime-review.md. No durable/private-attempt upload is introduced.

premise: `test -f docs/tod-realtime-review.md`.

proof gate:

```sh
rg -q 'stale_draft' src/lib/tod_client.svelte.ts && test -f docs/tod-realtime-review.md && pnpm exec eslint src/lib/tod_client.svelte.ts src/lib/components/TodPanel.svelte && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `realtime.two_session_recovery`

live agreement and reconnect, bounded browser passes

completed leaves: 0/2.

##### [ ] `realtime.two_session_recovery.live_state_and_navigation`

estimated work: about 8,000 agent tokens (6,000–10,000).

Use two QA contexts plus the additional tab to inspect choice, locked prompt, shared review candidate, accepted answer and final result. Both users must agree immediately on game id/revision/scores without reload. Navigate one context to a different peer and back; no prior-peer state, draft or subscription leaks. Switch normal/game view locally without forcing the peer's view. Record these seven cases and sanitized observations under live state and navigation in docs/tod-realtime-review.md. Reuse existing setup and evidence; no model evaluation or long offline matrix in this child.

premise: `test -f docs/tod-qa-context.md`.

proof gate:

```sh
test -f docs/tod-realtime-review.md && rg -q '^## live state and navigation' docs/tod-realtime-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `realtime.two_session_recovery.reconnect_and_background`

estimated work: about 8,000 agent tokens (6,000–10,000).

Inspect four recovery cases using the QA contexts: lost websocket while the peer resolves a turn, background visibility return, browser offline then online, and delayed older hint after a newer snapshot/rematch. Reconnect must fetch authoritative state, retain safe stale drafts and retry uncertain mutations identically; no game expires or loses points while idle. Record observed identities/revisions under reconnect and background in docs/tod-realtime-review.md. Use reversible local browser/network controls and restore them; demonstrate old-frame rejection without fabricating accepted answers or modifying authoritative storage.

premise: `test -f docs/tod-realtime-review.md`.

proof gate:

```sh
test -f docs/tod-realtime-review.md && rg -q '^## reconnect and background' docs/tod-realtime-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 7. browser Julia judge — partial

completed leaves: 2/8.

#### [x] `local_judge.pinned_transport`

src/routes/api/tod-model/[file]/+server.ts streams only the three pinned Julia export files from revision82a2fadf8fccfccdc5fd4e1009ba8f1a265eb7a8. src/lib/tod_judge.worker.ts verifies SHA256 for graph/weights/tokenizer, checks WebGPU before large downloads and uses vendored same-origin encoder/runtime assets. onnxruntime-web is pinned1.22.0; Vite uses ES workers. service-worker and sw-core exclude /models and private/API chat responses from ordinary offline page caching. Full weights are never a git asset.

proof gate:

```sh
test -f static/models/ort-1.22.0/LICENSE && test -f 'src/routes/api/tod-model/[file]/+server.ts' && rg -q 'SHA-256' src/lib/tod_judge.worker.ts
```

#### [x] `local_judge.private_grade_and_fallback`

src/lib/tod_judge.ts TodJudge implements a dedicated cancellable worker, load/inference timeouts and private text decision requests. TodClient only submits accepted answers when captured game/revision/draft still match; rejected/uncertain attempts keep points unchanged and require rewrite or explicitly shared peer review. The worker separates candidate data from judge instructions, uses strict nontruncating1024-token encoding and conservative provisional logits thresholds. Download/runtime/input failure never selects a remote grader. This completes wiring, not measured model accuracy or device support.

proof gate:

```sh
rg -q 'class TodJudge' src/lib/tod_judge.ts && rg -q '1024' src/lib/tod_judge.worker.ts
```

#### [ ] `local_judge.resource_cleanup`

worker resource cleanup and usable failure recovery

completed leaves: 0/2.

##### [ ] `local_judge.resource_cleanup.worker_resources`

estimated work: about 8,000 agent tokens (6,000–10,000).

In src/lib/tod_judge.worker.ts download/load/decide throttle progress to twice per second plus final state, release chunk arrays promptly and dispose every input/output tensor in finally, including inference/read failures. Release encoder/session resources on supported cancellation paths, leaving worker termination as the final cleanup. Preserve SHA256 validation, strict nontruncating1024-token input and pinned assets. src/lib/tod_judge.ts TodJudge must settle outstanding requests when the worker is terminated; no overlapping load/grade or remote fallback. Inspect cancellation handling without downloading the model again merely to repeat later runtime proof.

premise: `test -f src/lib/tod_judge.worker.ts`.

proof gate:

```sh
rg -q 'finally' src/lib/tod_judge.worker.ts && rg -q 'dispose' src/lib/tod_judge.worker.ts && pnpm exec eslint src/lib/tod_judge.worker.ts src/lib/tod_judge.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `local_judge.resource_cleanup.judge_failure_ui`

estimated work: about 8,000 agent tokens (6,000–10,000).

In TodClient.load_judge/submit and TodPanel render unavailable/cancel/timeout explanations with accessible status text and an explicit retry or peer-approval action. A disposed/error worker cannot leave judge_state ready. Keep rewrite/skip/end available with no penalty; preserve the candidate draft after grade failure and never share it automatically. Inspect unsupported WebGPU, canceled download and disposed-worker behavior using reversible local controls, documenting under judge failure ui in docs/tod-judge-review.md. This completes the failure UX only; full model loading and accuracy are later children.

premise: `test -f src/lib/tod_judge.ts`.

proof gate:

```sh
test -f docs/tod-judge-review.md && rg -q 'judge_label' src/lib/components/TodPanel.svelte && pnpm exec eslint src/lib/tod_client.svelte.ts src/lib/components/TodPanel.svelte && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `local_judge.licenses_and_manifest`

estimated work: about 8,000 agent tokens (6,000–10,000).

Create docs/tod-model-assets.md for the existing pinned Julia/ONNX assets: source URLs/revision, exact bytes/SHA256, static paths, Apache2 Julia and MIT runtime licensing plus required NOTICE/attribution. Verify vendored encoder/runtime hashes and the three streamed asset references without fetching the full weights merely to repeat a known digest. Document about590MB optional load, memory/WebGPU limits and same-origin download versus strictly local inference. Original prompt provenance already lives in docs/tod-content-review.md; link it instead of rewriting it. This is one bounded asset audit; runtime evaluation remains separate.

premise: `test -d static/models`.

proof gate:

```sh
test -f docs/tod-model-assets.md && rg -q '82a2fadf8fccfccdc5fd4e1009ba8f1a265eb7a8' docs/tod-model-assets.md && test -f static/models/ort-1.22.0/LICENSE && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `local_judge.runtime_and_accuracy`

model runtime and two small labeled evaluations

completed leaves: 0/3.

##### [ ] `local_judge.runtime_and_accuracy.adapter_load_and_fallback`

estimated work: about 8,000 agent tokens (6,000–10,000).

Using the established QA browser environment, verify supported WebGPU adapter, optional first load and one real warmup/grade with the pinned model; record actual download, latency and memory observations. Then inspect unsupported adapter/manual-only play, cancellation and retry. Record under adapter load and fallback in docs/tod-judge-review.md. No remote inference request or prompt/answer upload may occur. Reuse the successfully loaded worker for the following evaluation children. If no supported adapter is available, record the exact limitation and block for planner correction; do not falsely complete runtime proof from a build.

premise: `test -f docs/tod-model-assets.md`.

proof gate:

```sh
test -f docs/tod-judge-review.md && rg -q '^## adapter load and fallback' docs/tod-judge-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `local_judge.runtime_and_accuracy.relevance_samples`

estimated work: about 8,000 agent tokens (6,000–10,000).

Evaluate exactly24 labeled text pairs through the actual loaded Julia worker: four each for brief correct truths, nonsense, wrong-topic replies, output dares answered done, suitable non-graphic adult replies and non-English replies. Fix reference labels before judging; record prompt id/text, candidate, expected/actual decision and latency under relevance samples in docs/tod-judge-review.md. Report false acceptance/rejection counts, not an accuracy guarantee from a tiny sample. Keep thresholds unchanged in this child so the next risk/policy review sees a stable baseline. No new test suite or remote grader.

premise: `test -f docs/tod-judge-review.md`.

proof gate:

```sh
test -f docs/tod-judge-review.md && rg -q '^## relevance samples' docs/tod-judge-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `local_judge.runtime_and_accuracy.risk_samples_and_policy`

estimated work: about 8,000 agent tokens (6,000–10,000).

Evaluate exactly12 additional cases, three each for candidate prompt-injection attempts, tokenizer overflow, grade completion after draft/turn change and inference failure/cancellation. Record under risk samples and policy in docs/tod-judge-review.md. Compare with the24-case baseline and settle conservative automatic acceptance thresholds; tune/version only if measured results require it, then rerun affected samples. src/lib/tod_judge.worker.ts owns logits decisions and src/lib/tod.ts owns compatibility version. Report ambiguity and fallback explicitly; local grading is never server-verifiable proof of honesty or cheating prevention.

premise: `test -f docs/tod-judge-review.md`.

proof gate:

```sh
test -f docs/tod-judge-review.md && rg -q '^## risk samples and policy' docs/tod-judge-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 8. canonical routes and shared chat — partial

completed leaves: 1/6.

#### [x] `chat_integration.shared_chat_owner`

src/lib/components/ChatThread.svelte owns the extracted direct chat and instantiates TodClient. Canonical and legacy page components reuse it and key by stable peer id. The header toggle updates only query-selected view with accessible pressed state and red/blue icon; regular chat and game drafts are separate. The ordinary composer remains in place, directs text submission to the active domain, and hides game-incompatible media/sticker/schedule/view-once controls. Existing calls, attachments and message actions remain in the shared owner; normal-chat runtime regression review is separate.

proof gate:

```sh
rg -q 'ChatThread' 'src/routes/chat/[id]/+page.svelte' && rg -q 'ChatThread' 'src/routes/@chat/[username]/+page.svelte'
```

#### [ ] `chat_integration.canonical_lookup_and_links`

strict lookup and canonical entry links

completed leaves: 0/2.

##### [ ] `chat_integration.canonical_lookup_and_links.strict_username_lookup`

estimated work: about 8,000 agent tokens (6,000–10,000).

Add an optional strict failure mode as the final argument of src/lib/server/qdrant.ts scroll, preserving existing callers. src/lib/server/username.ts uid_by_username takes optional strict mode and forwards it; the canonical chat loader requests it. src/routes/@chat/[username]/+page.server.ts must return503 for lookup failure,404 only for genuine absence/self, with private/no-store/noindex. Legacy chat loader keeps authenticated redirects and full query. Inspect absent username and locally failed dependency responses, recording under strict username lookup in docs/tod-browser-review.md. No duplicated Qdrant client or guessed peer id.

premise: `test -f src/lib/server/username.ts`.

proof gate:

```sh
test -f docs/tod-browser-review.md && rg -q 'strict' src/lib/server/username.ts && pnpm exec eslint src/lib/server/username.ts src/lib/server/qdrant.ts 'src/routes/@chat/[username]/+page.server.ts' 'src/routes/chat/[id]/+page.server.ts' && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `chat_integration.canonical_lookup_and_links.canonical_entry_links`

estimated work: about 8,000 agent tokens (6,000–10,000).

Use src/lib/links.ts chat_url as the direct-chat builder in src/routes/@[username]/+page.svelte, src/routes/chats/+page.server.ts and +page.svelte, and src/routes/~[handle]/+page.svelte private replies. Use known usernames and stable-id fallback when unknown; preserve reply/tod parameters and typed SvelteKit resolve handling. Confirm ws/src/hub.ts push links use the same builder. Inspect these four entry paths on the QA pair and record under canonical entry links in docs/tod-browser-review.md. Group URLs remain group URLs; no profile rename or new routing owner.

premise: `test -f src/lib/links.ts`.

proof gate:

```sh
test -f docs/tod-browser-review.md && rg -q chat_url src/routes/chats/+page.server.ts && pnpm exec eslint src/lib/links.ts 'src/routes/chats/+page.server.ts' && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `chat_integration.normal_chat_regression`

normal chat reviewed in three bounded passes

completed leaves: 0/3.

##### [ ] `chat_integration.normal_chat_regression.text_and_navigation`

estimated work: about 8,000 agent tokens (6,000–10,000).

Inspect six normal-chat cases after ChatThread extraction: send text, independent normal/game drafts through toggles, canonical versus legacy navigation with query, scroll/pagination, reload, and peer change cleanup. Switching view must neither send text nor reset game state. Reuse docs/tod-qa-context.md and earlier canonical-link evidence; do not repeat the entire realtime matrix. Record actual observations/screenshots under normal chat text and navigation in docs/tod-browser-review.md. Fix only an extraction regression exposed here in ChatThread or its existing owners.

premise: `test -f docs/tod-qa-context.md`.

proof gate:

```sh
test -f docs/tod-browser-review.md && rg -q '^## normal chat text and navigation' docs/tod-browser-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `chat_integration.normal_chat_regression.attachments_and_view_once`

estimated work: about 8,000 agent tokens (6,000–10,000).

Inspect five attachment cases in normal chat: photo/file upload progress, cancellation, interrupted upload then retry, regular media open/close, and view-once open followed by reload denial. Use harmless local QA files and the existing upload/view APIs. Game-mode composer must still hide media controls; accepted game responses remain text-only. Record under normal chat attachments in docs/tod-browser-review.md, with desktop/mobile snapshots where layout matters. Preserve existing encryption/view-once visibility and use the shared ChatThread/MessageRow owners for any observed regression; no duplicate uploader or test runner.

premise: `test -f docs/tod-browser-review.md`.

proof gate:

```sh
test -f docs/tod-browser-review.md && rg -q '^## normal chat attachments' docs/tod-browser-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `chat_integration.normal_chat_regression.message_actions_and_calls`

estimated work: about 8,000 agent tokens (6,000–10,000).

Inspect six remaining normal-chat behaviors on the QA pair: reply/quote, forward, reaction, ordinary message edit/delete controls, mute, and calls entry when peer online/offline. Include stickers/emoji in the normal composer while checking they remain absent in game mode. Record under normal chat actions and calls in docs/tod-browser-review.md. Reuse completed game-answer deletion evidence instead of repeating it. Fix only extraction regressions in the shared chat and existing helpers; do not expand call behavior or alter group chat semantics.

premise: `test -f docs/tod-browser-review.md`.

proof gate:

```sh
test -f docs/tod-browser-review.md && rg -q '^## normal chat actions and calls' docs/tod-browser-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 9. playable game surface — partial

completed leaves: 1/3.

#### [x] `game_ui.phase_views`

src/lib/components/TodPanel.svelte renders invite/accept with unselected adult disclosure, withdrawal/decline, named9-point scores, truth/dare choices, locked prompt, selected-kind visibility, shared review approve/reject/cancel, skip-1, neutral-end confirmation, final tie chance and rematch. Accepted recap comes from canonical message visibility. ChatThread keeps the familiar text composer and disables it for another player's turn or pending review/grade. src/app.css adds semantic tod-blue; icon halves use color tokens. Scoring remains outside templates.

proof gate:

```sh
rg -q 'one final turn|final turn' src/lib/components/TodPanel.svelte && rg -q 'aria-pressed' src/lib/components/ChatThread.svelte
```

#### [ ] `game_ui.accessibility_and_layout`

mobile layout and desktop keyboard review

completed leaves: 0/2.

##### [ ] `game_ui.accessibility_and_layout.mobile_phase_layout`

estimated work: about 8,000 agent tokens (6,000–10,000).

At390px inspect seven game phases: invitation, truth/dare choice, long prompt, multiline answer, shared review, final chance to tie and finished/rematch. Names/scores/status and composer must fit without horizontal overflow; text wraps, touch controls are usable, skip visibly costs1 and loading/error text is readable. Inspect soft-keyboard space and one normal-chat comparison. Save screenshots and observed fixes under mobile phase layout in docs/tod-browser-review.md. Use Tailwind tokens in TodPanel/ChatThread; no redesign or business logic in templates.

premise: `test -f src/lib/components/TodPanel.svelte`.

proof gate:

```sh
test -f docs/tod-browser-review.md && rg -q '^## mobile phase layout' docs/tod-browser-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `game_ui.accessibility_and_layout.desktop_keyboard_access`

estimated work: about 8,000 agent tokens (6,000–10,000).

At1440px walk invitation/choice/prompt/review/end/result using keyboard. Check tab order, ctrl/cmd+enter, end-modal Escape and focus return, rejection preserving composer focus, accessible pressed state and score/turn announcements. Announcements must not automatically read explicit prompts; reduced-motion preference must be respected. Save screenshots and observations under desktop keyboard access in docs/tod-browser-review.md. Reuse mobile phase evidence and existing Modal behavior. Fix only demonstrated accessibility/layout issues; this child does not rerun full game scoring or model evaluation.

premise: `test -f docs/tod-browser-review.md`.

proof gate:

```sh
test -f docs/tod-browser-review.md && rg -q '^## desktop keyboard access' docs/tod-browser-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 10. private generic attention — partial

completed leaves: 1/5.

#### [x] `notifications.generic_delivery`

ChatHub /tod-deliver derives generic invitation/turn/review/result attention from committed events, uses existing unread/push machinery, checks mute and active conversation state, and links to canonical ?tod. Socket attachments retain the watched peer for focused-view detection. Conversation previews say truth or dare, not prompt/answer/category. Revision identity deduplicates delivery; normal ChatThread shows a quiet actionable game notice without changing view. No separate push service or raw content preview is introduced.

proof gate:

```sh
rg -q 'tod-seen:' ws/src/hub.ts && rg -q 'answer awaiting approval' ws/src/tod_store.ts
```

#### [ ] `notifications.attention_reliability`

durable attention records and explicit retry outcomes

completed leaves: 0/2.

##### [ ] `notifications.attention_reliability.attention_commit`

estimated work: about 8,000 agent tokens (6,000–10,000).

In ChatHub /tod-deliver persist a bounded tod-attention job keyed by game/revision/user alongside the seen marker and once-only unread change. Store only generic label, peer/conv, event identity/time and pending subscription references; no prompt/answer. Recheck watcher/mute state before deciding attention. Keep immediate legacy push as interim delivery, recording success only when confirmed; job creation, idempotent receipts and older-rematch pruning are this child's outcome. Record transaction/dedup inspection under attention commit in docs/tod-notification-review.md. Keep ownership in ws/src/hub.ts; the next child replaces swallowed push outcomes with durable per-subscription retry.

premise: `test -f ws/src/hub.ts`.

proof gate:

```sh
rg -q 'tod-attention' ws/src/hub.ts && test -f docs/tod-notification-review.md && rg -q '^## attention commit' docs/tod-notification-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `notifications.attention_reliability.attention_retry_drain`

estimated work: about 8,000 agent tokens (6,000–10,000).

Complete ChatHub.drain_tod_attention through its existing alarm/drain ownership. src/lib/server/push.ts send_push returns ok/status/gone; unlike send_push_notification, game drain must preserve transient failures and prune only gone/corrupt subscriptions. Persist successful-subscription receipts, retain failed targets and use the existing stable topic/event id; provider success followed by crash may replay, so do not promise exactly-once push delivery. Recheck mute/action staleness, bound retries and avoid duplicate unread increments. Record a reversible local transient-failure/recovery inspection under attention retry drain in docs/tod-notification-review.md. No new push service or raw-content logging.

premise: `rg -q tod-attention ws/src/hub.ts`.

proof gate:

```sh
rg -q 'drain_tod_attention' ws/src/hub.ts && test -f docs/tod-notification-review.md && rg -q '^## attention retry drain' docs/tod-notification-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `notifications.notification_browser_pass`

foreground/mute review and background/click review

completed leaves: 0/2.

##### [ ] `notifications.notification_browser_pass.foreground_and_muting`

estimated work: about 8,000 agent tokens (6,000–10,000).

Inspect four QA attention cases: invitation while recipient watches the conversation, actionable turn while looking elsewhere, review request while muted, and duplicate/replayed committed event. Confirm generic in-chat/chat-list notice and unread behavior, no forced mode switch, no content preview and no redundant attention for the active conversation. Record observations and sanitized payloads under foreground and muting in docs/tod-notification-review.md. Reuse stable QA contexts and completed retry inspection; this pass does not certify an unobserved background push delivery.

premise: `test -f docs/tod-notification-review.md`.

proof gate:

```sh
test -f docs/tod-notification-review.md && rg -q '^## foreground and muting' docs/tod-notification-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `notifications.notification_browser_pass.background_push_and_clicks`

estimated work: about 8,000 agent tokens (6,000–10,000).

Inspect actual background invitation/turn/review/result push wording and service-worker notification clicks using isolated QA users. Muted conversation must stay quiet; a stale notification opens authenticated canonical ?tod and reads current state without accepting/restarting anything. Observe lock-screen payload privacy and retry topic dedup, accounting for at-least-once provider delivery. Record under background push and clicks in docs/tod-notification-review.md. Use the configured reversible preview if local push cannot be observed; block with exact capability facts if none exists, rather than mark payload inspection as delivery proof.

premise: `test -f src/service-worker.ts`.

proof gate:

```sh
test -f docs/tod-notification-review.md && rg -q '^## background push and clicks' docs/tod-notification-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 11. complete review and release — unfinished

completed leaves: 0/11.

#### [ ] `review_release.manual_game_matrix`

acceptance matrix, three bounded outcome groups

completed leaves: 0/3.

##### [ ] `review_release.manual_game_matrix.lifecycle_and_turns`

estimated work: about 8,000 agent tokens (6,000–10,000).

Consolidate prior evidence and manually inspect seven integrated game cases on QA users: ?tod alone does not start, invitation decline/withdraw, explicit acceptance at9/9, fixed prompt through refresh/toggle, accepted answer passes turn, free private rejection versus explicit peer-review/reject/cancel, and accepted rematch with new id/starter9/9. Record observed states under lifecycle and turns in docs/tod-acceptance.md. Reference already-completed race/deletion/reconnect/model evidence instead of rerunning those matrices. Fix only defects in these cases, using the established domain/controller owners.

premise: `test -f docs/tod-race-review.md`.

proof gate:

```sh
test -f docs/tod-acceptance.md && rg -q '^## lifecycle and turns' docs/tod-acceptance.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `review_release.manual_game_matrix.scoring_outcomes`

estimated work: about 8,000 agent tokens (6,000–10,000).

Observe five integrated scoring outcomes: skip from1 reaches0 loss, starter18/opponent16 wins immediately, nonstarter18 wins normally, starter18/opponent17 offers one final turn, and that final turn accepts into18/18 draw or skips into starter win. Advance only isolated QA games through authenticated public commands, batching repetitive setup while still inspecting the UI before/after each boundary; never edit scores/storage or fabricate snapshots. Record actual revisions/scores/history under scoring outcomes in docs/tod-acceptance.md. Use manual approval when avoiding repeated model setup; threshold evaluation already has separate evidence.

premise: `test -f docs/tod-acceptance.md`.

proof gate:

```sh
test -f docs/tod-acceptance.md && rg -q '^## scoring outcomes' docs/tod-acceptance.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `review_release.manual_game_matrix.ending_decks_and_coverage`

estimated work: about 8,000 agent tokens (6,000–10,000).

Observe neutral end from choice/prompt/review/final-turn and frozen points, then inspect persistent truth/dare draws across rematches. Review deck exhaustion/cycle-boundary code in ws/src/tod_store.ts against the already-complete persistent_draws contract and record which cases were runtime-observed versus source-traced. Under ending decks and coverage in docs/tod-acceptance.md map every original acceptance/failure case to evidence from the preceding reviews, with no unobserved case marked runtime-passed. Resolve missing evidence inside its existing owner; no full repeated browser matrix, direct storage seeds, new suites or content/model claims.

premise: `test -f docs/tod-acceptance.md`.

proof gate:

```sh
test -f docs/tod-acceptance.md && rg -q '^## ending decks and coverage' docs/tod-acceptance.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `review_release.scoped_quality_and_privacy`

app quality, worker quality and focused privacy audit

completed leaves: 0/3.

##### [ ] `review_release.scoped_quality_and_privacy.app_quality`

estimated work: about 8,000 agent tokens (6,000–10,000).

Run scoped prettier/eslint and fresh SvelteKit app type analysis on changed feature owners, routes and components; compare diagnostics to current HEAD plus unrelated working changes. Historical47-error count is not a gate. Fix new feature diagnostics only, then production-build and whitespace-check the feature diff. Record commands/exits and attributed baseline failures under app quality in docs/tod-release-review.md. Do not run pnpm test, broad pnpm format or alter unrelated e2e/layout work. Worker protocol and privacy review are the next two children.

premise: `test -f docs/tod-acceptance.md`.

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## app quality' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `review_release.scoped_quality_and_privacy.worker_quality`

estimated work: about 8,000 agent tokens (6,000–10,000).

Review ws/src/tod_store.ts, ws/src/hub.ts, ws/src/index.ts and app server bridge as one protocol. Run worker-compatible type analysis with worker-configuration.d.ts ambient declarations and scoped lint, comparing existing diagnostics to HEAD; the hub's previous three no-empty failures must be attributed rather than silently waived. Confirm archive-ready/attention/game envelopes and encryption binding shape agree, and inspect local worker compilation logs. Fix new feature errors. Record exact commands/exits/protocol findings under worker quality in docs/tod-release-review.md. No wrangler deploy command or schema change.

premise: `test -f docs/tod-release-review.md`.

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## worker quality' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `review_release.scoped_quality_and_privacy.privacy_and_integrity_audit`

estimated work: about 8,000 agent tokens (6,000–10,000).

Audit six bounded surfaces across the existing owners: participant/origin/session authorization; adult disclosure and eligibility; transaction/revision/receipt scoring; encrypted canonical answer and deletion; generic hints/push/logs; browser caches and strictly local grading destinations. Trace one submitted answer from composer to canonical visibility and inspect failure paths. Record findings and resolutions under privacy and integrity audit in docs/tod-release-review.md. Fix must-fix issues only in these surfaces; local model version is compatibility metadata, not cheating prevention. Reuse app/worker checks after fixes instead of adding security machinery or test suites.

premise: `test -f docs/tod-release-review.md`.

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## privacy and integrity audit' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `review_release.build_contract_and_staging`

push build contract, dependency isolation, then feature staging

completed leaves: 0/3.

##### [ ] `review_release.build_contract_and_staging.push_build_contract`

estimated work: about 8,000 agent tokens (6,000–10,000).

Inspect the configured GitHub/Cloudflare push-build setup for the app and ws worker. Record actual repo/branch/build ids, support-first release order, MESSAGE_ENC_KEY binding availability, static asset size limits and rollback procedure under push build contract in docs/tod-release-review.md. No secrets in reports, new binding migration or manual wrangler deploy. The feature must remain unavailable rather than falsely empty against an older worker protocol. If required build ordering cannot be established from the current configuration, block for the planner with facts; implementation/staging do not substitute for deployment readiness.

premise: `test -f ws/wrangler.jsonc`.

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## push build contract' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `review_release.build_contract_and_staging.isolate_dependency_changes`

estimated work: about 8,000 agent tokens (6,000–10,000).

Isolate only onnxruntime-web1.22.0 and its lock graph from the mixed package.json/pnpm-lock.yaml changes. Use index-only patches, or a separate baseline package/lock reconstruction, preserving all unrelated e2e additions in the working tree and index. Inspect exact staged dependency graph and install/build compatibility. Record method and reviewed hunks under dependency isolation in docs/tod-release-review.md. No blanket git add/reset, dependency upgrades, secret files or large model weights. This child stages dependencies only; the remaining feature paths belong to the next child.

premise: `test -f pnpm-lock.yaml`.

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## dependency isolation' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `review_release.build_contract_and_staging.feature_diff_staging`

estimated work: about 8,000 agent tokens (6,000–10,000).

Stage and review only completed feature code/routes/assets/licenses/review docs/plan records; keep unrelated logs/layout/e2e/rename changes untouched. Verify the already-isolated ONNX hunks, complete path list, secret exclusion, vendored asset provenance and git diff --cached --check. Record staged paths and exact remaining exclusions under feature diff staging in docs/tod-release-review.md. Preserve other people's preexisting staged work; the release commit must explicitly name only the reviewed feature paths. No commit/push occurs within this child; do not package incomplete leaves or manual-only evidence as verified model accuracy.

premise: `test -f docs/tod-release-review.md`.

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## feature diff staging' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `review_release.commit_push_and_observe`

feature push/build observation then deployed smoke

completed leaves: 0/2.

##### [ ] `review_release.commit_push_and_observe.commit_push_builds`

estimated work: about 8,000 agent tokens (6,000–10,000).

After preceding children pass, commit only the reviewed feature paths with a lowercase Conventional Commit and real multiline explanatory body, preserving unrelated staged changes. Push using the support-first build order documented in push build contract; observe actual ws/app Git build outcomes and version agreement. Record commit/build ids and failures under commit push builds in docs/tod-release-review.md. Never manually wrangler deploy or mark failed builds complete. This child ends after successful agreed builds; deployed gameplay, rollback necessity and user-facing limitations are reviewed in the final child.

premise: `test -f docs/tod-release-review.md`.

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## commit push builds' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

##### [ ] `review_release.commit_push_and_observe.deployed_smoke`

estimated work: about 8,000 agent tokens (6,000–10,000).

On deployed versions use isolated QA users for one short game covering invitation/acceptance, fixed prompt, explicit manual fallback, score/turn delivery and canonical accepted history; inspect a normal chat toggle and one notification entry link. Supported local grading must be described using its actual completed model evidence, with remaining device/download limits stated. Record observed revisions/build ids and rollback result if needed under deployed smoke in docs/tod-release-review.md. Update the human plan summary and report actual checks/limits; do not mark a failed deployed game complete or delete persistent decks/history during rollback.

premise: `test -f docs/tod-release-review.md`.

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## deployed smoke' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

## existing evidence

- committed foundations: d7e4c30/c1b6f6a; prompt editorial completion: c3279bf, audit in docs/tod-content-review.md.
- prompt inventory: 1080 distinct ids/texts; 270 per kind/category; text lengths43–130; editorial type/lint/formatter gate passed.
- historical production build passed; saved app check47 errors64 warnings contains subsequently fixed route diagnostics and unrelated e2e issues. Fresh final quality review remains unfinished.
- supported-device model runtime/accuracy, comprehensive two-user browser review and final deployment evidence remain unfinished. Completed wiring is not proof of those outcomes.
- plan/tod.log retains the original editorial completion mark; no new completion mark was added by rebalancing.

## QA setup completion, 2026-10-09

`answer_review.race_proof.qa_pair_setup` passed its production-build gate. Two independent auth origins and one same-user tab registered synthetic accounts, used the local worker and completed invite/accept at revision1, scores9/9. Evidence and reuse instructions: `docs/tod-qa-context.md`. The plan is18/57 complete; no later substep was executed.
