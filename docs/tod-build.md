# x3 truth or dare: live build plan

updated 2026-10-09. executable source: [plan/tod.plan.json](../plan/tod.plan.json).

## direction and status

This revision follows Pi session `01a121e9-49f3-7d7b-be7f-6989fe465341` and Ed's explicit approval: **adopt the live-call game with visible dares and peer judgement, replacing text-only play, competitive points and Julia.** Prompts and answers remain private.

The previous **18 completed leaf objects are preserved unchanged at their original paths**, including the QA pair setup. They describe version 1 work, some committed and some still in the working tree. They do not imply that the new live game is finished. The old unfinished tail is superseded by **58 new unfinished substeps**. The CLI therefore shows **18/76 complete**; the new live tail is **0/58 complete**. The historical log is unchanged. This revision executes and marks no feature work.

## comparable token sizing

Each remaining substep targets **about 8,000 agent tokens**, with an estimated **6,000–10,000** range at the same model, effort and comparable cold-session context. The estimate includes reading, edits or observations, tool output and gate handling. Actual runtime accounting, repeated context, cache use, debugging and environment failures can change the cost; identical token bills cannot be guaranteed.

The boundaries follow work rather than word counts. Each content substep authors and audits 90 original cards in one cell; engineering substeps own one protocol/persistence/UI boundary; QA substeps inspect a small related matrix and reuse earlier setup/evidence. Large binary downloads are removed with Julia. An easy substep is never padded; a surprisingly large one remains unfinished and goes back to the planner for a split. Where the runtime supplies comparable usage, record it with completed-step notes and use the first three observations to refine the unfinished estimates.

| remaining group                         | substeps |                       estimated tokens per substep |
| --------------------------------------- | -------: | -------------------------------------------------: |
| live rules and protocol                 |        4 |                                       6,000–10,000 |
| authored live content                   |       14 |                                       6,000–10,000 |
| durable live store                      |        4 |                                       6,000–10,000 |
| calls, leases and presence              |        6 |                                       6,000–10,000 |
| controller and model retirement         |        4 |                                       6,000–10,000 |
| live UI                                 |        4 |                                       6,000–10,000 |
| private retention and legacy visibility |        3 |                                       6,000–10,000 |
| reliable attention                      |        2 |                                       6,000–10,000 |
| canonical entry and ordinary chat       |        2 |                                       6,000–10,000 |
| live QA                                 |        9 |                                       6,000–10,000 |
| release                                 |        6 |                                       6,000–10,000 |
| **total unfinished**                    |   **58** | **about 464,000 total; estimated 348,000–580,000** |

These totals are estimates of agent work, not measured usage, prices or enforced budgets.

## what changed after the pi critique

| surface         | version 1 historical work                  | approved version 2 target                                                    |
| --------------- | ------------------------------------------ | ---------------------------------------------------------------------------- |
| presence        | asynchronous text turns                    | explicitly joined live video with pause/recovery                             |
| stakes          | start9; accepted+1; skip−1;18 wins;0 loses | being witnessed within 18 finite turns; neutral finish                       |
| acknowledgement | Julia relevance grade or manual fallback   | partner witnesses the spoken/performed/optional typed attempt                |
| cards           | random mixed written templates             | individually authored cards, shuffled within three successive stages         |
| progression     | score thresholds                           | six alternating turns per stage; both agree before going deeper              |
| refusal         | score loss                                 | free skip uses the current card/turn; immediate pause/end                    |
| privacy         | canonical encrypted answer chat rows       | one temporary encrypted typed candidate; no live answer/transcript archive   |
| return/share    | rematch and generic notices                | jointly accepted private name, renewed rematch consent, generic site sharing |
| download        | optional~590MB classifier                  | no model requirement or model requests                                       |

Reusable engineering remains: pair ownership, transactional revisions/receipts, deck logic, authenticated bridges, generic hints, encryption helpers, chat extraction and existing WebRTC calls. Version 1 compatibility readers, decks and completed chat messages remain available; no automatic conversion or destructive data reset is planned.

## research, inference and limits

The Pi session and [its local research notes](/home/ed/search/truth-or-dare-first-principles.md) supplied the critique. Primary sources were checked during this revision:

- Aron and colleagues studied a 45-minute procedure combining escalating reciprocal disclosure and relationship activities. It produced greater immediate reported closeness than their small-talk comparison. That supports trying gradual reciprocal stages; it does not establish that video is necessary, text is ineffective, points are harmful, or this 18-turn design will create long-term attachment. [original paper](https://stafforini.com/pdfs/aron-1997-experimental-generation-interpersonal.pdf).
- Garcia-Rada, Sezer and Norton studied relationship rituals and shared recognition of them. That motivates a mutually accepted private game name and rematch invitation as a product hypothesis; accepting a name is not evidence that users have formed a meaningful ritual. [original paper](https://www.hbs.edu/ris/Publication%20Files/garcia-rada%20sezer%20norton_c5106adb-2f23-4725-bb74-d0ab4f755a5b.pdf).
- WebRTC statistics expose video frame counters. They can support a fresh-media readiness check, never identify a person or prove an honest dare. The existing app already uses Cloudflare TURN; the plan reuses it and observes its actual relay behavior. [W3C statistics specification](https://www.w3.org/TR/webrtc-stats/), [Cloudflare TURN documentation](https://developers.cloudflare.com/realtime/turn/).

The live design is a chosen product direction. No fetched study proves this app will be high-stakes, more viral, more intimate or more frequently used. Shame, punishment, exposure or coerced disclosure are not acceptance criteria. Actual closeness, return and generic-share uptake need later voluntary observation; this build adds no surveillance, answer analytics or fabricated success metrics.

## settled product contract

- Direct pair only. `/@chat/<username>?tod` and the red/blue circle select the local view; neither accepts an invitation nor starts media.
- Both explicitly confirm 18+ and the fixed mixed adult content at every invitation/acceptance. Known under 18 is refused. Missing profile age requires confirmation and is not described as verified age.
- Three stages: warm, personal, close. Each has six alternating turns,18 total and nine opportunities per player. Random starter; each active player chooses truth/dare. Before the first card and before stages 2/3, both choose to continue.
- 540 truths and 540 dares; each kind has270 platonic and270 non-graphic adult cards. Each kind/stage/category cell has90 individually authored cards. No intensity switch. Live dares are clothed, immediately audible/visible and feasible; no nudity, sexual acts, danger or third-party exposure is required.
- A choice locks a card. The actor speaks/performs or offers optional text, then the partner witnesses or asks for another attempt. Try-again/cancel keeps the card. Free skip consumes the current turn/card; end/leave is immediate and neutral. No score, winner, punishment, idle forfeit or automatic countdown.
- Video readiness pauses when the camera is off, frames stop, connection drops, the view is hidden or control moves to another tab. Ordinary audio/chat may continue. Rejoining does not reroll a card or replay acceptance.
- Optional text is encrypted at rest, shared only with the current pair and cleared after resolution/end or nine idle days. Idle text clearance never advances a turn. No live answer/prompt/transcript chat rows, recordings, uploads, auto-forwarding or content previews are produced.
- The optional private name is accepted through invite/accept and offered at rematch. Sharing is a deliberate generic public-site action, excluding names, pair/game ids, private label, cards and answers. Other people can still take external screenshots/recordings; the app does not claim to prevent them.

```mermaid
flowchart TD
  I[invitation] -->|both accept| L[lobby]
  L -->|both joined and assent| C[truth or dare choice]
  C -->|one committed draw| P[locked card]
  P -->|spoken/performed or optional text| R[peer acknowledgement]
  R -->|try again or actor cancels| P
  R -->|witnessed| T[resolve one turn]
  P -->|free skip| T
  R -->|free skip| T
  T -->|next ordinary turn| C
  T -->|after 6 or12| B[both choose to continue]
  B -->|both assent with fresh media| C
  T -->|after 18| F[neutral finish]
  L -->|either ends| F
  P -->|either ends| F
  R -->|either ends| F
```

Pause preserves the current phase/card. Safe end/leave is also available during choice, stage boundaries and any connection problem.

## execution and compatibility

Run `plan tod` for one leaf; do only that printed outcome. New leaves carry exact owners, bounded requirements, premise checks and proof gates. Their gates run only when that leaf is marked, never during this rewrite. Reports distinguish source traces, synthetic media/control observations and actual real-device observations.

The shared JSON preamble is the contract printed in every cold execution session. It specifies compact shapes, version 2 negotiation, actor lease tokens, candidate encryption, six persistent decks, privacy, environment traps and release order. The owner files are:

| domain                                                    | owner                                                   |
| --------------------------------------------------------- | ------------------------------------------------------- |
| rules and validators                                      | `src/lib/tod.ts`                                        |
| pair storage, encrypted candidates, leases, decks, outbox | `ws/src/tod_store.ts`                                   |
| authenticated app bridge                                  | `src/lib/server/tod.ts`                                 |
| browser game state and drafts                             | `src/lib/tod_client.svelte.ts`                          |
| DM call orchestration                                     | `src/lib/chat_call.svelte.ts` using existing `CallMesh` |
| call transport/media facts                                | `src/lib/call.ts`                                       |
| authored bank registry                                    | `src/lib/data/tod_live_prompts.ts`                      |
| existing hub delivery, attention and alarms               | `ws/src/hub.ts`                                         |

Version 2 uses `x-tod-version:2` and separate `tod2:<pair>` keys in the same smaller-uid ChatHub. UUID receipts and expected revisions remain mandatory. Turn-specific commands include the controlling tab/lease epoch; observer tabs cannot mutate turns. Heartbeats run every 5 seconds with 20-second leases and do not increment game revision. Readiness is an authenticated client declaration, not server proof of video, identity or performance.

`TOD_LIVE_ENABLED=0` in both committed Wrangler configurations keeps unfinished gameplay hidden. Private local QA configuration enables it only for local observation. Release ships compatible code with both flags 0, then enables the worker and observes its build, then enables the app. Existing version 1 games must be explicitly ended before live invitations; their decks and canonical encrypted history are not converted or deleted.

Use the existing [QA context](tod-qa-context.md). Credentials stay outside the repo. Inspect the running 7227 app/8787 worker and their log before starting anything; do not reset `.wrangler` for a transient cold SQLite lock. Preserve unrelated staged/working changes and other plans. No elder, new tests, blanket formatting, direct deployments, domain/OAuth changes or destructive data migration is authorized by this plan rewrite.

## historical completed work

These are preserved version 1 implementation records. Their original leaf definitions remain unchanged in the executable plan; completion here does not replace the live acceptance gates.

- [x] `shared_rules.typed_state` — legacy game types and strict input validators.
- [x] `shared_rules.score_transitions` — legacy score, turn and result rules.
- [x] `durable_lifecycle.pair_transactions` — pair transactions, revisions and request receipts.
- [x] `durable_lifecycle.authenticated_bridge` — authenticated API/worker bridge and eligibility checks.
- [x] `prompt_bank.inventory_structure` — version 1 bank inventory and stable ids.
- [x] `prompt_bank.persistent_draws` — persistent shuffled legacy decks.
- [x] `prompt_bank.editorial_finish` — version 1 prompt wording audit and polish.
- [x] `answer_review.server_resolutions` — legacy answer, peer review, skip and resolution transactions.
- [x] `answer_review.race_proof.qa_pair_setup` — isolated reusable QA identities, sessions and invite/accept smoke.
- [x] `canonical_history.encrypted_archive` — encrypted canonical legacy game message archive.
- [x] `canonical_history.visibility_and_rows` — legacy row presentation and canonical visibility.
- [x] `realtime.authenticated_hints` — protected generic game hints.
- [x] `realtime.snapshot_reconciliation` — legacy browser revision and snapshot reconciliation.
- [x] `local_judge.pinned_transport` — pinned optional Julia model transport.
- [x] `local_judge.private_grade_and_fallback` — private local relevance grade and explicit peer fallback.
- [x] `chat_integration.shared_chat_owner` — shared canonical/legacy ChatThread owner.
- [x] `game_ui.phase_views` — legacy invitation, turn, review and result views.
- [x] `notifications.generic_delivery` — generic mute-aware game delivery foundation.

## unfinished live work

Every leaf below is unfinished and targets about 8,000 tokens, estimated 6,000–10,000. Parent groups derive completion from their children.

### [ ] 12. live domain and compatible protocol

#### [ ] `live_rules.types_and_validators`

1. Add TodLivePrompt, TodLiveGame, TodLiveAction and TodLiveReply with parse_tod_live_action, is_tod_live_game and is_tod_live_reply in src/lib/tod.ts; retain version 1 exports unchanged. Use the shared compact version 2 contract and distinguish absent spoken completion from nonempty normalized typed text.
2. Reject unknown keys, injected actors/prompts, invalid stage/count/assent combinations, out-of-range values and malformed names/UUIDs. Define explicit unsupported, paused and lease-conflict faults.
3. Keep the module browser/worker pure and unused by live routes until the bridge leaf; document field meanings at their definitions.

premise:

```sh
test -f src/lib/tod.ts
```

proof gate:

```sh
rg -q 'parse_tod_live_action' src/lib/tod.ts && rg -q 'is_tod_live_reply' src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts
```

#### [ ] `live_rules.invitation_and_stage_rules`

1. Add invite_tod_live and apply_tod_live lifecycle branches in src/lib/tod.ts. Invitation acceptance confirms the private name and adult disclosure, selects the server-provided starter and enters lobby with no card drawn.
2. Starting and stage advances require both explicit assent flags; six resolved turns enter the next-stage boundary, eighteen finish neutrally. Decline, withdraw and end clear transient assent and candidate references.
3. Replay, wrong actor/revision/game and invalid phases produce deterministic faults; caller supplies authenticated readiness as a precondition. Preserve version 1 scoring functions and do not wire storage or media here.

premise:

```sh
rg -q TodLiveGame src/lib/tod.ts
```

proof gate:

```sh
rg -q 'invite_tod_live' src/lib/tod.ts && rg -q 'apply_tod_live' src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts
```

#### [ ] `live_rules.turn_and_witness_rules`

1. Finish apply_tod_live and add settle_tod_live_turn in src/lib/tod.ts. A choice locks one stage-matching card; completion enters peer acknowledgement; only the other player may witness or request another attempt.
2. Witness and free skip each consume one turn, alternate the actor and clear the attempt. Try-again and actor cancellation retain the prompt; no numerical score, winner or timed deadline exists.
3. Verify transitions for both starter indexes and boundaries6/12/18 through a documented source trace in docs/tod-live-rules.md. Storage and browser observations belong to later leaves.

premise:

```sh
rg -q apply_tod_live src/lib/tod.ts
```

proof gate:

```sh
rg -q 'settle_tod_live_turn' src/lib/tod.ts && test -f docs/tod-live-rules.md && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts
```

#### [ ] `live_rules.version_negotiation`

1. In src/lib/server/tod.ts get_tod/post_tod and src/routes/api/tod/[peer]/+server.ts validate x-tod-version:2, forwarding protocol metadata through the authenticated worker bridge. Define unsupported-version replies that cannot look like absent games.
2. Extend ws/src/index.ts and ChatHub routing to dispatch version 2 to fetch_tod_live while preserving protected transport, actor/session/origin/rate checks and private/no-store responses. Initially return explicit unavailable until its store exists.
3. Add TOD_LIVE_ENABLED=0 in app/worker Wrangler vars and optional environment types; local QA uses1 in private development configuration. Hide live entry/reject new live invitations while disabled. Preserve version 1 reads and neutral ending capability; do not accept version 2 commands in the old parser or start a live game by visiting ?tod.

premise:

```sh
test -f src/lib/server/tod.ts
```

proof gate:

```sh
test -f src/lib/server/tod.ts && rg -q 'x-tod-version' src/lib/server/tod.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 13. authored live cards and staged inventory

#### [ ] `live_content.schema_and_registry`

1. Create src/lib/data/tod_live_prompts.ts exporting tod_live_prompts, tod_live_prompt_for, tod_live_prompts_for and tod_live_prompt_version=2. Registry draws use kind and stage; preserve src/lib/data/tod_prompts.ts version 1 ids and text.
2. Define the twelve authored cell files under src/lib/data/tod_v2 using TodLivePrompt from src/lib/tod.ts, stable ids and spoken/visible requirements. Unfinished cells stay unregistered until populated; live store remains unavailable meanwhile.
3. In docs/tod-live-content.md settle stage purposes, original-author provenance,90-card cell inventory and clothed, feasible, voluntary task boundaries. Avoid copying research questionnaires or generating topic/frame combinations.

premise:

```sh
rg -q TodLivePrompt src/lib/tod.ts
```

proof gate:

```sh
test -f src/lib/data/tod_live_prompts.ts && rg -q 'tod_live_prompt_version' src/lib/data/tod_live_prompts.ts && test -f docs/tod-live-content.md && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts
```

#### [ ] `live_content.truth_one_platonic`

1. Author exactly 90 distinct platonic truth cards in src/lib/data/tod_v2/truth_one_platonic.ts, exporting truth_one_platonic; ids t2_1_p_001 through t2_1_p_090, k=t, e=0, l=1. Stage 1 is warm: playful introductions, attraction preferences and harmless visible play. Write each card individually, without frame/topic generators.
2. Each truth invites a specific spoken disclosure, permits refusal and avoids assumptions about gender, relationship status or past experiences. Platonic cards remain usable by friends without romantic/sexual assumptions and avoid trauma, secrets about third parties or humiliating demands.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under truth_one_platonic in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/truth_one_platonic.ts");const a=m.truth_one_platonic;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="t"||p.e!==0||p.l!==1||!p.i.startsWith("t2_1_p_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## truth_one_platonic$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/truth_one_platonic.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.truth_one_adult`

1. Author exactly 90 distinct adult truth cards in src/lib/data/tod_v2/truth_one_adult.ts, exporting truth_one_adult; ids t2_1_e_001 through t2_1_e_090, k=t, e=1, l=1. Stage 1 is warm: playful introductions, attraction preferences and harmless visible play. Write each card individually, without frame/topic generators.
2. Each truth invites a specific spoken disclosure, permits refusal and avoids assumptions about gender, relationship status or past experiences. Adult cards concern non-graphic attraction/intimacy with clothed participation; no sexual acts, coercion, nudity or disclosures about identifiable third parties.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under truth_one_adult in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/truth_one_adult.ts");const a=m.truth_one_adult;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="t"||p.e!==1||p.l!==1||!p.i.startsWith("t2_1_e_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## truth_one_adult$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/truth_one_adult.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.truth_two_platonic`

1. Author exactly 90 distinct platonic truth cards in src/lib/data/tod_v2/truth_two_platonic.ts, exporting truth_two_platonic; ids t2_2_p_001 through t2_2_p_090, k=t, e=0, l=2. Stage 2 is personal: chosen vulnerability, boundaries, affection and expressive performance. Write each card individually, without frame/topic generators.
2. Each truth invites a specific spoken disclosure, permits refusal and avoids assumptions about gender, relationship status or past experiences. Platonic cards remain usable by friends without romantic/sexual assumptions and avoid trauma, secrets about third parties or humiliating demands.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under truth_two_platonic in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/truth_two_platonic.ts");const a=m.truth_two_platonic;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="t"||p.e!==0||p.l!==2||!p.i.startsWith("t2_2_p_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## truth_two_platonic$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/truth_two_platonic.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.truth_two_adult`

1. Author exactly 90 distinct adult truth cards in src/lib/data/tod_v2/truth_two_adult.ts, exporting truth_two_adult; ids t2_2_e_001 through t2_2_e_090, k=t, e=1, l=2. Stage 2 is personal: chosen vulnerability, boundaries, affection and expressive performance. Write each card individually, without frame/topic generators.
2. Each truth invites a specific spoken disclosure, permits refusal and avoids assumptions about gender, relationship status or past experiences. Adult cards concern non-graphic attraction/intimacy with clothed participation; no sexual acts, coercion, nudity or disclosures about identifiable third parties.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under truth_two_adult in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/truth_two_adult.ts");const a=m.truth_two_adult;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="t"||p.e!==1||p.l!==2||!p.i.startsWith("t2_2_e_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## truth_two_adult$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/truth_two_adult.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.truth_three_platonic`

1. Author exactly 90 distinct platonic truth cards in src/lib/data/tod_v2/truth_three_platonic.ts, exporting truth_three_platonic; ids t2_3_p_001 through t2_3_p_090, k=t, e=0, l=3. Stage 3 is close: present desires, values, intimacy and meaningful partner-directed gestures. Write each card individually, without frame/topic generators.
2. Each truth invites a specific spoken disclosure, permits refusal and avoids assumptions about gender, relationship status or past experiences. Platonic cards remain usable by friends without romantic/sexual assumptions and avoid trauma, secrets about third parties or humiliating demands.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under truth_three_platonic in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/truth_three_platonic.ts");const a=m.truth_three_platonic;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="t"||p.e!==0||p.l!==3||!p.i.startsWith("t2_3_p_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## truth_three_platonic$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/truth_three_platonic.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.truth_three_adult`

1. Author exactly 90 distinct adult truth cards in src/lib/data/tod_v2/truth_three_adult.ts, exporting truth_three_adult; ids t2_3_e_001 through t2_3_e_090, k=t, e=1, l=3. Stage 3 is close: present desires, values, intimacy and meaningful partner-directed gestures. Write each card individually, without frame/topic generators.
2. Each truth invites a specific spoken disclosure, permits refusal and avoids assumptions about gender, relationship status or past experiences. Adult cards concern non-graphic attraction/intimacy with clothed participation; no sexual acts, coercion, nudity or disclosures about identifiable third parties.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under truth_three_adult in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/truth_three_adult.ts");const a=m.truth_three_adult;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="t"||p.e!==1||p.l!==3||!p.i.startsWith("t2_3_e_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## truth_three_adult$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/truth_three_adult.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.dare_one_platonic`

1. Author exactly 90 distinct platonic dare cards in src/lib/data/tod_v2/dare_one_platonic.ts, exporting dare_one_platonic; ids d2_1_p_001 through d2_1_p_090, k=d, e=0, l=1. Stage 1 is warm: playful introductions, attraction preferences and harmless visible play. Write each card individually, without frame/topic generators.
2. Each dare is directly audible or visible to the partner now, has a clear finish and permits seated/low-mobility performance; do not substitute typing, done reports or off-camera errands. Platonic cards remain usable by friends without romantic/sexual assumptions and avoid trauma, secrets about third parties or humiliating demands.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under dare_one_platonic in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/dare_one_platonic.ts");const a=m.dare_one_platonic;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="d"||p.e!==0||p.l!==1||!p.i.startsWith("d2_1_p_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## dare_one_platonic$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/dare_one_platonic.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.dare_one_adult`

1. Author exactly 90 distinct adult dare cards in src/lib/data/tod_v2/dare_one_adult.ts, exporting dare_one_adult; ids d2_1_e_001 through d2_1_e_090, k=d, e=1, l=1. Stage 1 is warm: playful introductions, attraction preferences and harmless visible play. Write each card individually, without frame/topic generators.
2. Each dare is directly audible or visible to the partner now, has a clear finish and permits seated/low-mobility performance; do not substitute typing, done reports or off-camera errands. Adult cards concern non-graphic attraction/intimacy with clothed participation; no sexual acts, coercion, nudity or disclosures about identifiable third parties.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under dare_one_adult in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/dare_one_adult.ts");const a=m.dare_one_adult;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="d"||p.e!==1||p.l!==1||!p.i.startsWith("d2_1_e_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## dare_one_adult$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/dare_one_adult.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.dare_two_platonic`

1. Author exactly 90 distinct platonic dare cards in src/lib/data/tod_v2/dare_two_platonic.ts, exporting dare_two_platonic; ids d2_2_p_001 through d2_2_p_090, k=d, e=0, l=2. Stage 2 is personal: chosen vulnerability, boundaries, affection and expressive performance. Write each card individually, without frame/topic generators.
2. Each dare is directly audible or visible to the partner now, has a clear finish and permits seated/low-mobility performance; do not substitute typing, done reports or off-camera errands. Platonic cards remain usable by friends without romantic/sexual assumptions and avoid trauma, secrets about third parties or humiliating demands.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under dare_two_platonic in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/dare_two_platonic.ts");const a=m.dare_two_platonic;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="d"||p.e!==0||p.l!==2||!p.i.startsWith("d2_2_p_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## dare_two_platonic$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/dare_two_platonic.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.dare_two_adult`

1. Author exactly 90 distinct adult dare cards in src/lib/data/tod_v2/dare_two_adult.ts, exporting dare_two_adult; ids d2_2_e_001 through d2_2_e_090, k=d, e=1, l=2. Stage 2 is personal: chosen vulnerability, boundaries, affection and expressive performance. Write each card individually, without frame/topic generators.
2. Each dare is directly audible or visible to the partner now, has a clear finish and permits seated/low-mobility performance; do not substitute typing, done reports or off-camera errands. Adult cards concern non-graphic attraction/intimacy with clothed participation; no sexual acts, coercion, nudity or disclosures about identifiable third parties.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under dare_two_adult in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/dare_two_adult.ts");const a=m.dare_two_adult;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="d"||p.e!==1||p.l!==2||!p.i.startsWith("d2_2_e_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## dare_two_adult$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/dare_two_adult.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.dare_three_platonic`

1. Author exactly 90 distinct platonic dare cards in src/lib/data/tod_v2/dare_three_platonic.ts, exporting dare_three_platonic; ids d2_3_p_001 through d2_3_p_090, k=d, e=0, l=3. Stage 3 is close: present desires, values, intimacy and meaningful partner-directed gestures. Write each card individually, without frame/topic generators.
2. Each dare is directly audible or visible to the partner now, has a clear finish and permits seated/low-mobility performance; do not substitute typing, done reports or off-camera errands. Platonic cards remain usable by friends without romantic/sexual assumptions and avoid trauma, secrets about third parties or humiliating demands.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under dare_three_platonic in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/dare_three_platonic.ts");const a=m.dare_three_platonic;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="d"||p.e!==0||p.l!==3||!p.i.startsWith("d2_3_p_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## dare_three_platonic$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/dare_three_platonic.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.dare_three_adult`

1. Author exactly 90 distinct adult dare cards in src/lib/data/tod_v2/dare_three_adult.ts, exporting dare_three_adult; ids d2_3_e_001 through d2_3_e_090, k=d, e=1, l=3. Stage 3 is close: present desires, values, intimacy and meaningful partner-directed gestures. Write each card individually, without frame/topic generators.
2. Each dare is directly audible or visible to the partner now, has a clear finish and permits seated/low-mobility performance; do not substitute typing, done reports or off-camera errands. Adult cards concern non-graphic attraction/intimacy with clothed participation; no sexual acts, coercion, nudity or disclosures about identifiable third parties.
3. Review every card for clarity, feasibility, repetition and its declared m requirement; record counts and observations under dare_three_adult in docs/tod-live-content.md. Register the cell in src/lib/data/tod_live_prompts.ts; leave other unfinished cells untouched.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const m=await import("./src/lib/data/tod_v2/dare_three_adult.ts");const a=m.dare_three_adult;if(a.length!==90||new Set(a.map(p=>p.i)).size!==90||new Set(a.map(p=>p.x)).size!==90||a.some(p=>p.k!=="d"||p.e!==1||p.l!==3||!p.i.startsWith("d2_3_e_")||!p.x.trim()||p.x.length>900||!["s","v"].includes(p.m)))process.exit(1)' && rg -q '^## dare_three_adult$' docs/tod-live-content.md && pnpm exec eslint src/lib/data/tod_v2/dare_three_adult.ts src/lib/data/tod_live_prompts.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/data/tod_live_prompts.ts
```

#### [ ] `live_content.full_inventory_and_progression`

1. Finish src/lib/data/tod_live_prompts.ts inventory assertions:1080 unique ids/texts,540 per kind,270 per category/kind and90 per kind/stage/category. Every reference resolves; requirements agree with authored tasks.
2. Review adjacent-stage transitions and semantic repetition across all cells in docs/tod-live-content.md, referencing completed cell audits instead of reauthoring them. Resolve misplaced intensity or duplicated tasks in their existing cells.
3. Add runtime inventory validation at registry initialization so an incomplete/corrupt bank fails unavailable before draws. Preserve version 1 content; do not claim the resulting game reproduces Aron's experiment or guarantees closeness.

premise:

```sh
test -f src/lib/data/tod_v2/dare_three_adult.ts
```

proof gate:

```sh
node --experimental-strip-types --input-type=module -e 'const fs=await import("node:fs/promises");const dir="./src/lib/data/tod_v2/";const names=(await fs.readdir(dir)).filter(f=>f.endsWith(".ts"));const a=(await Promise.all(names.map(async f=>Object.values(await import(dir+f)).filter(Array.isArray).flat()))).flat();if(names.length!==12||a.length!==1080||new Set(a.map(p=>p.i)).size!==1080||new Set(a.map(p=>p.x)).size!==1080||["t","d"].some(k=>[1,2,3].some(l=>[0,1].some(e=>a.filter(p=>p.k===k&&p.l===l&&p.e===e).length!==90))))process.exit(1)' && rg -q '1080' src/lib/data/tod_live_prompts.ts && rg -q '^## full inventory$' docs/tod-live-content.md && pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 14. durable live lifecycle and private attempts

#### [ ] `live_store.transactions_and_receipts`

1. Implement fetch_tod_live in ws/src/tod_store.ts using tod2:<pair>, TodLiveRecord and existing hash/UUID/transaction helpers; enforce TOD_LIVE_ENABLED for new live invitations; no second domain owner or new Durable Object namespace. Support authenticated reads, invite/accept/stage/end and current/previous receipts.
2. Commit snapshot, revision, name acceptance and generic effect intent atomically. Receipt replay returns original outcome plus current snapshot; stale/mismatched UUID content never repeats an effect.
3. Require explicit neutral end of any version 1 active game before a new invitation; signal that condition without converting, resetting or deleting existing history. Leave choices unavailable until staged decks are integrated.

premise:

```sh
test -f ws/src/tod_store.ts
```

proof gate:

```sh
test -f ws/src/tod_store.ts && rg -q 'fetch_tod_live' ws/src/tod_store.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_store.encrypted_completion_candidates`

1. Add offer/witness/try-again/cancel/skip processing to fetch_tod_live in ws/src/tod_store.ts. Optional typed text is encrypted before its transactional commit using src/lib/server/msg_crypto.ts encrypt_text; spoken completion stores no invented transcript.
2. Bind the candidate to game/turn/revision and decrypt only its current authorized presentation. Recheck inside transactions after async encryption so stale cancellation/end cannot restore text.
3. Resolution deletes the candidate and retains metadata-only turn references/receipts. No version 2 path calls archive_tod_msg with an answer or prompt. Missing encryption bindings fail unavailable, preserving the pending UUID and prior state.

premise:

```sh
rg -q fetch_tod_live ws/src/tod_store.ts
```

proof gate:

```sh
test -f ws/src/tod_store.ts && rg -q 'TodLiveRecord' ws/src/tod_store.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_store.stage_decks_and_draw_commit`

1. Extend ws/src/tod_store.ts with live_deck/read_live_deck/shuffled_live_deck for six kind/stage decks, each180 cards drawn from src/lib/data/tod_live_prompts.ts. Persist cursors across rematches independently of legacy deck keys.
2. Use unbiased cryptographic Fisher–Yates, validate full inventory/version, prevent cycle-boundary immediate repeats and commit one card/cursor with its snapshot/receipt. Stale or retried picks cannot consume another card.
3. Integrate apply_tod_live/settle_tod_live_turn, stage gates and the 18-turn finish. Record cursor/resolution transaction traces in docs/tod-live-store.md; preserve version 1 card references and avoid storage seeding or migrations.

premise:

```sh
test -f src/lib/data/tod_live_prompts.ts
```

proof gate:

```sh
test -f ws/src/tod_store.ts && rg -q 'shuffled_live_deck' ws/src/tod_store.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_store.legacy_end_and_upgrade_boundary`

1. Complete version negotiation in ws/src/tod_store.ts fetch_tod and fetch_tod_live, src/lib/server/tod.ts and ChatHub. Once live clients switch, version 1 state remains readable and explicit neutral end remains possible; new version 1 invitations/scored mutations receive upgrade-required faults.
2. Neutral end clears any pending version 1 review text, preserves completed encrypted chat messages and deck cursors, and emits a generic hint. No automatic game conversion or receipt rewrite occurs.
3. Add a supported-version field to replies so older worker/app combinations fail unavailable. Record rollout/legacy contracts in docs/tod-live-store.md; browser upgrade presentation comes later.

premise:

```sh
test -f ws/src/tod_store.ts
```

proof gate:

```sh
test -f ws/src/tod_store.ts && rg -q 'fetch_tod_live' ws/src/tod_store.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 15. call ownership, presence and controlling tab

#### [ ] `live_call.extract_dm_call_owner`

1. Extract existing DM start/answer/hangup, streams, mic/video and TURN orchestration from src/lib/components/ChatThread.svelte into src/lib/chat_call.svelte.ts DmCall. Reuse src/lib/call.ts CallMesh; keep rooms and stranger-call scaffolds unchanged.
2. DmCall owns subscription cleanup and exposes streams, phase, errors and user-triggered controls. Maintain ordinary voice/video, incoming-call consent, minimize and reconnection behavior; no duplicate call instance or second getUserMedia acquisition.
3. ChatThread and CallOverlay delegate without call policy in markup. Inspect existing normal-call behavior and document extraction boundaries in docs/tod-call-review.md; game binding and readiness are subsequent leaves.

premise:

```sh
test -f src/lib/components/ChatThread.svelte
```

proof gate:

```sh
test -f src/lib/chat_call.svelte.ts && rg -q 'class DmCall' src/lib/chat_call.svelte.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_call.game_binding_and_signal_scope`

1. Add DmCall.bind_game/join_game and ctx=tod,i=game id signaling through existing CallMesh. A game join explicitly binds an existing DM call or starts one; both participants must consent before media is acquired/bound. Late dm/tod signals from prior bindings cannot hang up or renegotiate the new session.
2. In ws/src/hub.ts validate authenticated participants, accepted live game, signal discriminant, bounded SDP/ICE shape and rate before relay. Protected /signal transport must not accept fabricated sender identity.
3. Keep ordinary/group signaling compatible and prevent glare using existing deterministic offer ownership. No media recording, server face inspection or new signaling service.

premise:

```sh
rg -q DmCall src/lib/chat_call.svelte.ts
```

proof gate:

```sh
test -f src/lib/chat_call.svelte.ts && rg -q 'bind_game' src/lib/chat_call.svelte.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_call.connection_and_frame_readiness`

1. Extend src/lib/call.ts CallMesh with connection/media-change callbacks and readonly readiness facts. Track connected state, enabled/live local video and fresh inbound video frames within 10 seconds; use getStats or frame callbacks with cleanup.
2. DmCall combines these facts with bound game, explicit local join and visible game view. Incoming stream/ontrack or nonzero historical videoWidth alone cannot declare readiness; blocked autoplay, camera-off, frozen video or disconnect clears it.
3. Rejoining restores readiness after fresh media without rerolling the prompt. Expose accessible recovery causes rather than a generic ready badge. Do not claim media activity proves identity, honesty or completed dares.

premise:

```sh
test -f src/lib/chat_call.svelte.ts
```

proof gate:

```sh
test -f src/lib/call.ts && rg -q 'onconnection' src/lib/call.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_call.durable_tab_leases`

1. Add fetch_tod_live_presence and lease validation in ws/src/tod_store.ts. One tab UUID/epoch controls each participant's live game for20 seconds; claim/heartbeat/release are idempotent, takeover is explicit and older epochs cannot refresh/release a new owner.
2. Validate each turn command o={c,e} against the actor lease so observing tabs cannot act. Heartbeats carry authenticated readiness declarations, never camera data and never advance game revision. Within pick/offer/witness/stage transactions, both leases must be current and ready; skip/cancel/try-again require ownership without media readiness, and end requires no lease.
3. Present peer readiness and only the actor's ownership facts. Read expiry using server time, bound records and preserve game/card on expiry. No permanent lock or last-write-wins control acquisition.

premise:

```sh
rg -q fetch_tod_live ws/src/tod_store.ts
```

proof gate:

```sh
test -f ws/src/tod_store.ts && rg -q 'fetch_tod_live_presence' ws/src/tod_store.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_call.authenticated_presence_bridge`

1. Add src/routes/api/tod/[peer]/presence/+server.ts and src/lib/server/tod.ts post_tod_presence using the existing authenticated bridge to fetch_tod_live_presence. Validate origin, active session, pair/game, tab UUID, epoch, operation and bounded payload.
2. Use existing RL_SEND with key tod-presence:<actor> for the 5-second cadence; RL_SEARCH permits only10/min and would reject healthy heartbeats. Responses are private/no-store, and fail unavailable on malformed/missing ownership. The browser cannot supply another actor or a perpetual expiry.
3. Return fresh readiness/own lease presentation with supported protocol metadata. Keep presence faults distinct from stale game mutations, and leave normal chat/call endpoints unchanged. Document the bridge envelope in docs/tod-live-store.md.

premise:

```sh
rg -q fetch_tod_live_presence ws/src/tod_store.ts
```

proof gate:

```sh
test -f src/lib/server/tod.ts && rg -q 'post_tod_presence' src/lib/server/tod.ts && test -f 'src/routes/api/tod/[peer]/presence/+server.ts' && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_call.browser_lease_and_takeover`

1. Extend src/lib/tod_client.svelte.ts TodClient with explicit claim/heartbeat/release using DmCall readiness and a per-tab UUID. Send every 5 seconds while joined, release/pause on hidden view/pagehide/camera loss and refresh on foreground/reconnect.
2. Observing tabs stay readonly; take over here requires an explicit click, a fresh epoch and renewed media consent. A former owner stops heartbeats/media game control without ending the partner's game.
3. Expose paused, reconnecting and controlled-elsewhere states and never count a heartbeat as a game revision. View toggling preserves card/state and ordinary call audio; retry uncertain game commands separately from presence recovery.

premise:

```sh
test -f src/lib/chat_call.svelte.ts
```

proof gate:

```sh
test -f src/lib/tod_client.svelte.ts && rg -q 'claim' src/lib/tod_client.svelte.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 16. live controller, drafts and model retirement

#### [ ] `live_client.snapshots_and_command_retries`

1. Convert src/lib/tod_client.svelte.ts TodClient to TodLiveReply and x-tod-version:2 for game traffic, including the current o={c,e} control token on turn-specific commands. Reconcile UUID receipts, monotonic revisions, game identity and request epochs without accepting late prior-game data.
2. Keep the exact pending UUID/payload across uncertain writes, including typed candidates; stale definitive replies clear pending state and refresh without silently replaying intent against a new turn. Generic hints trigger authorized snapshot reads.
3. Expose supported/legacy-active/unavailable states and an explicit legacy end action. Remove automatic archive recap fetches from live state; use canonical historical reading only for existing version 1 rows. Presence ownership remains the preceding leaf's responsibility.

premise:

```sh
rg -q is_tod_live_reply src/lib/tod.ts
```

proof gate:

```sh
test -f src/lib/tod_client.svelte.ts && rg -q 'x-tod-version' src/lib/tod_client.svelte.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_client.ephemeral_composer_and_stale_draft`

1. TodClient.submit becomes optional text completion offered directly for peer acknowledgement; spoken/performed completion uses mark_done without fabricated text. Keep private draft separate from ordinary chat and serialize only an explicit offer.
2. Associate drafts with game/turn/card. Remote resolution preserves an unsent draft as outdated; explicit discard/reuse prevents accidental answers to a new question. No localStorage/IndexedDB persistence, autosave upload or judge loading exists.
3. Clear shared text after resolution and clear private text on deliberate leave/logout; uncertainty retains the owned draft/pending payload. ChatThread never routes a game-mode send through ordinary send_msg or uploads attachments.

premise:

```sh
test -f src/lib/tod_client.svelte.ts
```

proof gate:

```sh
test -f src/lib/tod_client.svelte.ts && rg -q 'mark_done' src/lib/tod_client.svelte.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_client.offline_and_outdated_intent`

1. TodClient tracks snapshot freshness separately from socket connection and media readiness. On offline/background/out-of-order replies pause pick/offer/witness/stage commands immediately; preserve the locked card, private draft and exact uncertain request.
2. Reconnect refreshes supported snapshot and ownership before enabling actions. Safe end/skip/cancel expose retry state without falsely claiming server completion; local leave always stops media immediately even while its end intent is pending.
3. Reconcile duplicate hints and old-game notifications without accepting invitations or restarting games. Record the browser state contract in docs/tod-live-client.md; full multi-session observations come in the QA matrix.

premise:

```sh
test -f src/lib/tod_client.svelte.ts
```

proof gate:

```sh
test -f src/lib/tod_client.svelte.ts && rg -q 'fresh' src/lib/tod_client.svelte.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_client.retire_julia_assets_and_dependencies`

1. Remove live references to TodJudge, Julia compatibility acceptance and model status UI from TodClient/ChatThread/TodPanel. Retire src/lib/tod_judge.ts, src/lib/tod_judge.worker.ts, src/routes/api/tod-model/[file]/+server.ts and feature-owned static/models assets once no imports remain.
2. Remove only the feature's onnxruntime-web dependency/lock additions and model-specific Vite/cache allowances; preserve unrelated e2e dependencies, scripts and all existing app cache protections. Move disposable untracked drafts/assets to Trash according to AGENTS.md.
3. Record reviewed paths, dependency isolation and zero model requests in docs/tod-live-client.md. Keep legacy record compatibility, completed-plan history and unrelated local model files intact.

premise:

```sh
test -f src/lib/tod_client.svelte.ts
```

proof gate:

```sh
test -f docs/tod-live-client.md && rg -q '^## model retirement$' docs/tod-live-client.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 17. live game surface and closing ritual

#### [ ] `live_ui.invitation_lobby_and_consent`

1. Update src/lib/components/TodPanel.svelte invitation/lobby for the live18-turn game, mixed adult disclosure, unchecked18+ confirmation, optional private name max54 characters and explicit join/start controls. Acceptance confirms the same proposed name.
2. Show which partner has joined/assented and clear camera/mic permission/recovery actions. ?tod and incoming invitations never start media or a game automatically. A current ordinary call may be bound without creating another stream.
3. Present legacy-active upgrade/end and controlled-elsewhere/takeover states. Skip/end/privacy explanations are concise and accurate; no score, intensity selector, model download wall or strangers-match entry is added.

premise:

```sh
test -f src/lib/components/TodPanel.svelte
```

proof gate:

```sh
test -f src/lib/components/TodPanel.svelte && rg -q 'join' src/lib/components/TodPanel.svelte && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_ui.call_stage_and_shared_card`

1. Add an optional game slot to src/lib/components/CallOverlay.svelte using the existing CallTile streams, with TodPanel supplying shared kind/card, active player, stage 1/2/3 and turns remaining. Keep controls accessible while video remains visible at mobile and desktop widths.
2. Stage boundaries ask both to continue; no automatic deeper card or forced countdown. Paused state retains the same card and explains the media/ownership cause; recovery does not consume a draw.
3. Keep the red/blue circle and local ?tod toggle in ChatThread, preserve ordinary call minimize/PiP and stop the stranger question ladder/timer from appearing in DM games.

premise:

```sh
test -f src/lib/components/CallOverlay.svelte
```

proof gate:

```sh
test -f src/lib/components/CallOverlay.svelte && rg -q 'game' src/lib/components/CallOverlay.svelte && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_ui.witness_controls_and_text_composer`

1. TodPanel and ChatThread expose mark done, optional text send, peer witnessed/try again, actor cancel, free skip and immediate leave. Only the current controlling player offers completion; only the other current participant acknowledges it.
2. Show the optional encrypted candidate only while that exact attempt is pending. No score approval wording, automatic truth claim or completion verification is shown. Rejection stays on the card with a neutral retry message; skip/end remain available during acknowledgement.
3. The familiar composer remains usable for optional text with media/sticker controls absent in game mode. Disabled states identify wrong turn, paused media, stale snapshot or uncertain request; decisions stay in TodClient/domain owners.

premise:

```sh
test -f src/lib/components/TodPanel.svelte
```

proof gate:

```sh
test -f src/lib/components/TodPanel.svelte && rg -q 'witness' src/lib/components/TodPanel.svelte && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_ui.ending_rematch_and_generic_share`

1. Render neutral completion/early ending in TodPanel with turns completed and an explicit play-again invitation; each new game renews adult/live consent and draws from persistent stage decks. No winner, loser, streak penalty or automatic replay exists.
2. The jointly accepted private name is offered on rematch; a changed name becomes shared only through the next invitation/acceptance. Prompt/answer/candidate details disappear from result UI.
3. Add user-initiated share/copy using generic x3 site copy and public site URL only, excluding pair names/ids/private game label and all content. Preserve ordinary chat draft/view and offer immediate call leave or continued ordinary conversation.

premise:

```sh
test -f src/lib/components/TodPanel.svelte
```

proof gate:

```sh
test -f src/lib/components/TodPanel.svelte && rg -q 'play again' src/lib/components/TodPanel.svelte && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 18. private retention and legacy visibility

#### [ ] `live_privacy.candidate_expiry_and_metadata_only_effects`

1. Extend flush_tod and the existing ChatHub alarm owner for version 2 generic hints and candidate cleanup. Candidate expiry after nine idle days clears text only; it never skips, advances, ends or forfeits a game. Resolution/leave already clears immediately.
2. Version 2 completed metadata and summaries contain no answer, transcript or prompt text; no live answer outbox invokes archive_tod_msg. Prune completed prior-version 2 records/receipts after their nine-day window, preserving persistent decks and accepted private name.
3. Bound cleanup/drain work and alarms alongside presence/attention. Record actual storage/encryption/expiry paths in docs/tod-live-privacy.md without logging raw participant content.

premise:

```sh
test -f ws/src/tod_store.ts
```

proof gate:

```sh
test -f ws/src/tod_store.ts && rg -q 'tod2:' ws/src/tod_store.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_privacy.generic_summary_delivery`

1. Keep version 2 chat-list/notification summaries generic through ws/src/tod_store.ts and ws/src/hub.ts: invitation, ready to play, turn/acknowledgement and game finished. No game answer/prompt/name appears in ordinary chat history.
2. Deduplicate effects by game/revision and separate ephemeral presence changes from attention; do not push each heartbeat or stage assent. Existing version 1 encrypted chat rows remain readable through MessageRow without generating new live rows.
3. Remove live recap/history-ready retry dependence from TodClient while preserving unrelated message refresh behavior. Document summary routing and verify source payload shapes in docs/tod-live-privacy.md; push reliability follows separately.

premise:

```sh
test -f ws/src/hub.ts
```

proof gate:

```sh
test -f ws/src/hub.ts && rg -q 'tod-deliver' ws/src/hub.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_privacy.legacy_edit_delete_all_devices`

1. In src/lib/server/chat.ts and message edit/delete API routes retain canonical visibility for existing version 1 game messages. Fix delete-for-all delivery to include the initiating user's other sockets, rather than excluding that uid everywhere.
2. ChatThread/MessageRow refresh or hide legacy rows and quoted text on all affected devices; edited/deleted archived answers never regrade or resurrect from pending legacy outbox retries.
3. Preserve ordinary message/delete-for-me semantics and encrypted reads. Record one focused QA legacy mutation observation in docs/tod-live-privacy.md, labeling it as legacy compatibility; do not add version 2 answer history or rerun the abandoned scored game acceptance matrix.

premise:

```sh
test -f src/lib/server/chat.ts
```

proof gate:

```sh
test -f src/lib/server/chat.ts && rg -q 'archive_tod_msg' src/lib/server/chat.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 19. generic reliable attention

#### [ ] `live_attention.transactional_attention_jobs`

1. In ws/src/hub.ts /tod-deliver transactionally persist a bounded tod-attention job with event identity and once-only unread change before recording delivery seen. Store generic labels/peer/conv/time only.
2. Recheck active conversation, current game action and mute before deciding attention. Invitation and actionable live events notify; heartbeats/readiness flicker do not. Duplicate hints or retries do not increment unread again.
3. Keep legacy generic delivery compatible, pruning obsolete prior-game attention. Document job creation/dedup/recovery ownership in docs/tod-notification-review.md. Provider delivery outcomes and retry drain are the next leaf, avoiding a second push service.

premise:

```sh
test -f ws/src/hub.ts
```

proof gate:

```sh
test -f ws/src/hub.ts && rg -q 'tod-attention' ws/src/hub.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_attention.push_outcomes_and_retry_drain`

1. Implement ChatHub.drain_tod_attention using src/lib/server/push.ts send_push status/gone outcomes, not swallowed send_push_notification results. Persist successful-subscription receipts, retain transient failures and prune only gone/corrupt targets.
2. Integrate bounded retries with the existing alarm/drain and recheck mute/event staleness before send. Stable topic/event identity limits duplicate notifications; provider success followed by crash can replay, so promise at-least-once behavior only.
3. Inspect reversible local transient failure/recovery and record exact outcomes in docs/tod-notification-review.md. No duplicate unread, plaintext content or permanent removal of healthy subscriptions after temporary network failures.

premise:

```sh
rg -q tod-attention ws/src/hub.ts
```

proof gate:

```sh
test -f ws/src/hub.ts && rg -q 'drain_tod_attention' ws/src/hub.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 20. canonical entry and ordinary chat preservation

#### [ ] `live_chat.strict_lookup_and_entry_links`

1. Add a strict option to src/lib/server/username.ts uid_by_username using throwing Qdrant reads; src/routes/@chat/[username]/+page.server.ts distinguishes missing username404 from lookup outage503. Preserve default behavior for unrelated callers.
2. Update chat_url entry links in profile/chat-list/private-reply surfaces to canonical usernames where available, retaining uid fallback and query state. Read-only game opening never starts/accepts a call or invitation.
3. Keep authenticated loaders private/no-store, both canonical/legacy routes on ChatThread and no duplicate chat logic. Record exact changed callers and lookup outcomes in docs/tod-browser-review.md; avoid unrelated profile/search rewrites.

premise:

```sh
test -f src/lib/server/username.ts
```

proof gate:

```sh
test -f src/lib/server/username.ts && rg -q 'uid_by_username' src/lib/server/username.ts && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_chat.ordinary_chat_and_call_regression`

Inspect one bounded regression matrix in docs/tod-browser-review.md: ordinary text send/retry and drafts across ?tod toggles; reply/edit/delete/reaction controls; photo/file upload cancellation and view-once reload denial; existing voice/video incoming-call consent; minimize/hangup after a game binds/unbinds. Use existing synthetic QA users and harmless files. Preserve group/stranger call behavior and existing encryption. Fix only extraction/integration regressions in ChatThread, DmCall, CallMesh and MessageRow. Reference earlier legacy deletion/call observations rather than duplicate them; no added uploader, call service or automated test suite.

premise:

```sh
test -f src/lib/chat_call.svelte.ts
```

proof gate:

```sh
test -f docs/tod-browser-review.md && rg -q '^## ordinary chat regression$' docs/tod-browser-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 21. bounded live acceptance and privacy observations

#### [ ] `live_qa.join_permissions_and_media`

Reuse docs/tod-qa-context.md's isolated pair/extra tab; neutral-end the existing version 1 QA game explicitly before live invitation. Observe ?tod without acceptance, invite/decline/withdraw, accepted name/adult disclosure, explicit camera join and both start assent. Inspect denied/missing camera, audio-only downgrade and autoplay recovery; none may falsely enable live turns. Record revisions, ownership and media facts under join permissions and media in docs/tod-live-acceptance.md. Synthetic camera/headless observations prove signaling/control only; clearly separate them from actual human/device media behavior. Fix relevant domain/call/UI defects within existing owners.

premise:

```sh
test -f src/lib/components/TodPanel.svelte
```

proof gate:

```sh
test -f docs/tod-live-acceptance.md && rg -q '^## join permissions and media$' docs/tod-live-acceptance.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_qa.pause_takeover_and_recovery`

Observe six related QA cases: camera-off/frozen remote frames, hidden game view, network drop/reconnect, refresh while prompt locked, second controlling tab refused then explicit takeover, and stale old-owner heartbeat/release. Verify no reroll, score/forfeit, unintended turn advance or duplicate stream occurs. Reconnect requires fresh media/readiness and preserves owned draft/pending intent; observer tabs remain readonly. Record actual snapshots/epochs under pause takeover and recovery in docs/tod-live-acceptance.md, reusing join setup. Use reversible network/media controls, never delete Durable Object state or spoof an unobserved recovery as passed.

premise:

```sh
test -f docs/tod-live-acceptance.md
```

proof gate:

```sh
test -f docs/tod-live-acceptance.md && rg -q '^## pause takeover and recovery$' docs/tod-live-acceptance.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_qa.authorization_and_resolution_races`

Observe one bounded authenticated-command matrix: duplicate pick/offer/witness, UUID reused with different content, same-revision skip versus witness, end versus witness, old-game completion after rematch and a nonparticipant/own-answer acknowledgement attempt. Each race commits one outcome/card cursor; invalid actor or unsupported protocol fails without changing another pair. Use public local QA APIs and existing leases, never score/storage seeds or real users. Record statuses/revisions and sanitized request identities under authorization and resolution races in docs/tod-live-acceptance.md. Reuse source transaction traces where runtime ordering cannot be forced and label their evidence type.

premise:

```sh
test -f docs/tod-live-acceptance.md
```

proof gate:

```sh
test -f docs/tod-live-acceptance.md && rg -q '^## authorization and resolution races$' docs/tod-live-acceptance.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_qa.eighteen_turn_stage_flow`

Observe an18-turn QA game with both starter positions across two games, using brief harmless spoken/synthetic completions and explicit peer acknowledgement. Check boundaries6/12 require both assent, no stage advances from one click, optional text try-again/cancel remains on-card, skip consumes one free turn and final18 ends neutrally. Confirm rematch new id/name consent while stage deck cursors persist and no immediate repeat. Record actual game/revision/card facts under eighteen turn stage flow in docs/tod-live-acceptance.md. Reference full inventory assertions and source-traced deck exhaustion; do not claim lab closeness or retention from QA.

premise:

```sh
test -f docs/tod-live-acceptance.md
```

proof gate:

```sh
test -f docs/tod-live-acceptance.md && rg -q '^## eighteen turn stage flow$' docs/tod-live-acceptance.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_qa.mobile_layout_and_controls`

At390px inspect six live phases: invitation/lobby, choosing with video, long card, optional multiline candidate, joint stage boundary and neutral finish/rematch. Video, speaker identity, card and safe leave/skip controls must remain usable without horizontal overflow or obscuring camera privacy controls. Check soft-keyboard space, safe-area padding and one normal-chat toggle with minimized call. Record screenshots/observed fixes under mobile live layout in docs/tod-browser-review.md. Use existing Tailwind tokens/components and delegate all rules; this leaf reviews layout, reusing completed state/media evidence instead of repeating the full game.

premise:

```sh
test -f src/lib/components/CallOverlay.svelte
```

proof gate:

```sh
test -f docs/tod-browser-review.md && rg -q '^## mobile live layout$' docs/tod-browser-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_qa.desktop_keyboard_and_accessibility`

At1440px use keyboard through join, both assent states, choice, optional text send, witnessed/try-again, skip/end and rematch. Check focus return, dialog Escape, visible disabled reasons, screen-reader turn/connection announcements and reduced motion. Explicit card text must not be auto-read without user intent. Inspect both video-on and paused views and ensure ordinary call shortcuts remain usable. Record screenshots/observed fixes under desktop live access in docs/tod-browser-review.md. Fix demonstrated access issues in existing components; no typography redesign, call protocol changes or invented device observations.

premise:

```sh
test -f docs/tod-browser-review.md
```

proof gate:

```sh
test -f docs/tod-browser-review.md && rg -q '^## desktop live access$' docs/tod-browser-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_qa.candidate_privacy_and_clearance`

Trace one unique harmless typed candidate through authorized offer, peer display and resolution; confirm encryption at rest and absence from chat rows/outbox/push/cache/logs. Observe try-again/cancel/skip/end clearing, stale async encryption unable to restore it and view refresh after resolution showing no answer. Inspect nine-day idle cleanup through its source/time contract without destructive remote time/storage manipulation. Record sanitized observations under candidate privacy in docs/tod-live-privacy.md. Audit user-initiated share for zero private fields; acknowledge external screenshot limits and distinguish source traces from runtime expiry proof.

premise:

```sh
test -f docs/tod-live-acceptance.md
```

proof gate:

```sh
test -f docs/tod-live-privacy.md && rg -q '^## candidate privacy$' docs/tod-live-privacy.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_qa.attention_and_notification_clicks`

Inspect invitation/action attention while the QA peer watches this chat, watches elsewhere, mutes it and receives duplicate events. Observe generic background push and stale notification click returning current authorized ?tod without auto-accept/media or another unread increment. Verify stage/heartbeat events do not spam notifications and transient push recovery retains healthy subscriptions. Record actual foreground/provider/click observations under live notification observations in docs/tod-notification-review.md. Reuse retry traces; if real background delivery is unavailable, block with exact capability facts instead of calling payload inspection delivery proof. No real-user messages or new push service.

premise:

```sh
test -f docs/tod-notification-review.md
```

proof gate:

```sh
test -f docs/tod-notification-review.md && rg -q '^## live notification observations$' docs/tod-notification-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_qa.real_device_relay_and_call_exit`

Observe actual video/audio on two available real QA devices over distinct networks, including TURN relay candidate selection, camera toggle, briefly interrupted connection and immediate leave. Inspect existing /api/turn credential TTL, failure UX and relay-path getStats without recording SDP/credentials or media. Record browser/device/network facts under real device relay in docs/tod-call-review.md; synthetic headless streams cannot pass this leaf. Reuse the existing configured TURN service, no new provider/account. If two-device capability or bindings are absent, block for a factual planner amendment, rather than invent results or silently reduce the release claim.

premise:

```sh
test -f src/routes/api/turn/+server.ts
```

proof gate:

```sh
test -f docs/tod-call-review.md && rg -q '^## real device relay$' docs/tod-call-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

### [ ] 22. scoped quality, push builds and deployed smoke

#### [ ] `live_release.app_quality_and_privacy_audit`

Run scoped prettier/eslint and fresh app type analysis for changed live owners/components/routes; attribute existing diagnostics against HEAD plus unrelated working changes rather than historical error counts. Fix new feature errors, then build and whitespace-check the feature diff. Audit cache/no-store, origin/session/age authorization and no-model/no-answer-history guarantees, referencing completed candidate evidence. Record commands/exits and exact remaining baseline failures under live app quality in docs/tod-release-review.md. No pnpm test, automated suite, blanket formatting or unrelated e2e/layout fixes; worker transport and alarm checks are the next leaf.

premise:

```sh
test -f docs/tod-live-acceptance.md
```

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## live app quality$' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_release.worker_protocol_and_alarm_quality`

Run worker-compatible type/lint analysis for ws/src/tod_store.ts, ws/src/hub.ts, ws/src/index.ts and the app bridge with worker-configuration.d.ts declarations. Verify version 2 negotiation, signal authorization, encrypted candidate presentation, lease epochs and shared alarm scheduling agree across app/worker. Attribute existing hub diagnostics and fix new live errors; inspect local worker compilation and bound effect drains. Record commands/protocol findings under live worker quality in docs/tod-release-review.md. No manual deploy, namespace/schema migration or exception that lets an unsupported worker look like an empty game.

premise:

```sh
test -f docs/tod-release-review.md
```

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## live worker quality$' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_release.push_build_order_and_roll_back`

Read configured GitHub/Cloudflare builds for app and ws, recording actual branch/build ids, TURN/encryption binding availability and three-push support-first order: compatible code with flags 0, worker flag1, then app flag1 under live push contract in docs/tod-release-review.md. Define rollback to the prior compatible commits without deleting games, decks, legacy rows or credentials; pending live clients must receive an unavailable/upgrade message safely. Confirm build commands and asset limits after model retirement. No secrets, service rename, custom-domain/OAuth work or direct wrangler deploy. Block with exact facts if release ordering cannot be established; a successful local build does not substitute for this contract.

premise:

```sh
test -f ws/wrangler.jsonc
```

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## live push contract$' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_release.isolate_feature_index_and_dependencies`

Stage/review only completed live feature hunks, content, evidence and plan records with an explicit path list. Mixed package.json/pnpm-lock.yaml changes must retain unrelated e2e additions while excluding the retired ONNX dependency; preserve other people's staged work. Check staged diff whitespace, absence of secrets/credentials/logs/weights and no unfinished version 1 scoring UI/model surface accidentally shipped. Record exact included/excluded paths and dependency graph under live feature staging in docs/tod-release-review.md. Use index-only hunks as needed; no blanket git add/reset, destructive checkout or commit of unrelated rename changes.

premise:

```sh
test -f docs/tod-release-review.md
```

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## live feature staging$' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_release.commit_push_and_observe_builds`

Commit only the explicit reviewed live paths with a lowercase Conventional Commit and real multiline body, preserving unrelated staged/working changes. Push in the support-first order documented in live push contract and observe actual worker/app Git build outcomes and supported version agreement; ship compatible code with both flags 0, then enable worker 1 and observe before app 1. Eligible pairs still require explicit invitation/consent. Record commit/build ids, failures and any compatible rollback under live push builds in docs/tod-release-review.md. No manual wrangler deploy or irreversible service rename. Failed builds keep this leaf unfinished; the final deployed smoke and user-facing limitations remain a separate bounded outcome.

premise:

```sh
test -f docs/tod-release-review.md
```

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## live push builds$' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```

#### [ ] `live_release.deployed_live_smoke_and_handoff`

On deployed compatible builds use isolated consenting QA users for one short live session: invite/accept, explicit media join, mutual start, fixed card, optional text/peer witness, pause/reconnect, free skip and neutral end. Inspect canonical entry, generic attention/share and ordinary chat/call afterward, linking previous full matrix evidence rather than replaying all 18 turns. Record real observed revisions/media/build facts under deployed live smoke in docs/tod-release-review.md. Update plan summary with actual completion and device limits; identify closeness, return and generic-share uptake as future measurement questions, not promises or fabricated viral results.

premise:

```sh
test -f docs/tod-release-review.md
```

proof gate:

```sh
test -f docs/tod-release-review.md && rg -q '^## deployed live smoke$' docs/tod-release-review.md && mkdir -p .dev-logs && pnpm run build > .dev-logs/tod-gate-build.log 2>&1
```
