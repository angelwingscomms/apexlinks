# x3 truth or dare: build plan

date: 2026-10-09. repo: `/home/ed/i/x2` (`144126/y2`).

this is a normal markdown build plan. ed requested step 1 first, then step 2. both are complete; steps 3–11 remain pending. remaining decisions below are chosen defaults, so implementation can continue later without another interview. the playable feature arrives after the later integration steps.

## progress and boundaries

| step | deliverable                                                     | status   |
| ---- | --------------------------------------------------------------- | -------- |
| 1    | shared types, rules, and pure state transitions                 | complete |
| 2    | one durable game owner per pair and authenticated lifecycle api | complete |
| 3    | fixed prompt bank and persistent random decks                   | pending  |
| 4    | answer submission, private rejection, and peer review           | pending  |
| 5    | durable chat history and edit/delete consistency                | pending  |
| 6    | realtime delivery, revision reconciliation, and reconnect       | pending  |
| 7    | browser decision model and manual fallback                      | pending  |
| 8    | canonical chat routes and mode/controller integration           | pending  |
| 9    | truth or dare screen and composer behavior                      | pending  |
| 10   | private notifications and conversation notices                  | pending  |
| 11   | complete integration review and release                         | pending  |

step 1 created `src/lib/tod.ts` and this document. step 2 adds the lifecycle api and storage in the existing hub, with no binding change, migration, dependency, prompt content, or model download. steps 3–11 are proposed implementation locations; inspect their current owners before executing a later step.

## 1. agreed product rules

### entering and starting

1. `/@chat/username` is the main direct chat address. adding `?tod` opens truth or dare. existing `/chat/id` addresses keep working through a redirect.
2. the chat header contains a circular icon divided vertically into one red half and one blue half. its accessible name is `truth or dare`, with pressed state reflecting the local view.
3. entering the view, receiving a notification, or following a link never accepts an invitation or starts a game.
4. either person can send an invitation. the other must explicitly accept before either person plays.
5. both confirm they are 18+ at invitation/acceptance and are told that half of the fixed prompts are explicit. this is self-confirmation, not verified identity or verified age. a profile that reports an age below 18 cannot enter this mixed game.
6. content is always mixed. there is no intensity setting or platonic-only switch. the bank contains 540 truths and 540 dares; each kind has 270 explicit and 270 platonic entries.
7. one pending invitation or active game is allowed per stable user pair. receiving a second invitation opens the existing invitation; it does not create a competing game or count as acceptance.
8. after acceptance, the server picks the first player randomly and gives both people 9 points. user ids determine participants; usernames only determine the address and displayed name.

### taking a turn

1. the active person chooses `truth` or `dare`. only then is a random prompt drawn from that kind's remaining deck.
2. the kind and prompt are fixed until that turn is answered, skipped, or the game ends. refreshes, mode toggles, reconnects, and changing devices never redraw it.
3. both people see whose turn it is, the selected kind, the prompt, and both scores in real time. the other person's composer is disabled in game mode.
4. game responses are text only. retain the ordinary composer's familiar appearance, but hide attachments, recording, stickers, forwarding, scheduling, and view-once controls while it is answering a game prompt.
5. the browser judge asks whether the response addresses the prompt. it cannot establish honesty or prove a physical action occurred.
6. a self-report such as `done` is acceptable for a dare marked as completion reporting. a dare requiring written output must receive that output; `done` alone does not satisfy it.
7. a response accepted by the judge earns 1 point and passes the turn. scores and the turn change only after the durable server commit.
8. a rejected attempt loses no points, stays on the same prompt, and may be rewritten freely. it remains on the responding device unless the user explicitly shares a selected attempt for peer approval.
9. `ask them to approve` reveals only that selected answer with its prompt. the peer can accept or reject it. acceptance earns the same 1 point; rejection costs nothing and reopens answering.
10. pending review fixes the shared candidate. the responder can cancel review, rewrite, skip, or end. they cannot replace the candidate underneath an approval or approve their own response.
11. `skip` is available after a prompt has been drawn, including while review is pending. it removes 1 point, consumes the prompt, discards pending review, and passes the turn. there is no free redraw.
12. either person can end an active game from any stage. confirm that action; it ends neutrally with frozen scores, no winner, and no score penalty.

### winning and rematches

1. 0 points means immediate loss. the other person wins without a final turn.
2. if the first player reaches 18 while the second has 17, the second receives one final turn and can tie at 18. show `one final turn to tie` rather than announcing a winner prematurely.
3. if the first player reaches 18 while the second has 16 or fewer, the first wins immediately because the second cannot tie in one turn.
4. if the second reaches 18 on their ordinary turn, they win immediately: both already had the same number of completed turns.
5. during the final turn, an accepted answer reaching 18 produces a draw. skipping produces a win for the first player. rejected attempts and a pending review keep that final turn open.
6. ending neutrally remains available during a final turn and records an ended game, without awarding a winner.
7. a rematch needs another invitation and acceptance, a new game id, and a new random starter. scores reset only upon acceptance. finished turns and results remain in chat history.
8. the truth deck and dare deck belong to the pair across rematches. neither resets with a new game.

### views, persistence, and privacy

1. switching between chat and game changes only that person's view. it never pauses, forfeits, or clears the shared game.
2. ordinary chat remains usable during a game. while looking at chat, show a quiet game notice when an invitation, your turn, or a review needs attention; never force a switch.
3. keep chat and game drafts separate. a chat draft never becomes a game answer because the view changed.
4. retain state through refresh, offline periods, and other devices. there is no turn timer, inactivity deduction, or automatic loss. pending invitations persist until accepted, declined, or withdrawn.
5. completed prompts and accepted answers appear together in ordinary history. skips and final results appear there too. private failed attempts and rejected review candidates do not become permanent chat entries.
6. accepted answers use normal edit/delete controls. edits or deletion change visible content wherever it appears, while scores, turn count, and the finished result remain unchanged.
7. pushes and conversation previews use generic game wording. no prompt, answer, sexual topic, model rejection detail, or explicit content goes into a notification preview.
8. grades run locally. never silently replace a failed local model with a paid or remote model. unsupported devices and failures use explicit peer approval.

## 2. decisions filled in for implementation

| situation                                | chosen behavior                                                                                             |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| same person as chat peer                 | do not allow a game with yourself                                                                           |
| group chat                               | direct chats only in this version                                                                           |
| two simultaneous invitations             | first durable commit creates the invitation; the second gets that snapshot                                  |
| invitation cancellation                  | inviter may withdraw; recipient may decline; neither changes points                                         |
| no existing game                         | render invitation entry state; do not create records on reads                                               |
| missing user or unresolved username      | show the appropriate missing-user response; never create a game against a guessed id                        |
| read dependency unavailable              | show unavailable and retry; never treat an outage as no existing game                                       |
| double tap or network retry              | retry the identical request id; award or deduct points at most once                                         |
| another tab advances the game            | refresh the authoritative snapshot; preserve any local draft but require an explicit new submission         |
| answer length                            | 1800 trimmed text units maximum; preserve internal line breaks                                              |
| prompt length                            | 900 text units maximum, with a separate model token-budget check                                            |
| empty answer                             | show an inline validation message; no grade, submission, or point change                                    |
| unsupported or failed judge              | explain the failure and offer peer approval, skip, and end                                                  |
| uncertain local decision                 | ask for a rewrite or peer approval; no automatic point penalty                                              |
| response after game ended                | return finished state and reject the action; do not create a chat response                                  |
| response from previous rematch           | reject by game id, even when its revision matches a fresh game                                              |
| prompt pool exhausted                    | reshuffle only that kind after its 540 entries have been drawn                                              |
| end or skip after drawing                | drawn prompt remains consumed                                                                               |
| immediate pool-cycle repeat              | swap the next deck's first entry if it equals the prior cycle's last entry                                  |
| edit/delete an accepted answer           | use the canonical message's visibility and content; never retain a hidden second copy                       |
| reload during a private rejected attempt | losing the unsent draft is acceptable; the locked prompt and score survive                                  |
| explicit shared review on refresh        | durable pending candidate remains visible to the two participants until resolved                            |
| rate abuse                               | reuse the existing rate limiter for invitations and game writes; private local retries need no server calls |
| moderation/blocking                      | honor existing account and communication restrictions where present; ending must remain possible            |
| no connection                            | show stale/offline status; allow drafting, but disable game-changing controls                               |

the text limits are ordinary javascript string/textarea limits, not a promise that every language fits the model tokenizer. never truncate the actual response before grading; a tokenizer overflow uses peer approval.

## 3. current code and ownership

the app is sveltekit with svelte 5 runes, typescript, tailwind, and a cloudflare service binding to the separate `ws/` worker. the existing code was inspected before this plan:

| responsibility                        | current owner                                       | integration rule                                                                      |
| ------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------- |
| direct chat page                      | `src/routes/chat/[id]/+page.svelte`                 | extract the existing behavior into a shared component before changing route ownership |
| direct chat loader                    | `src/routes/chat/[id]/+page.server.ts`              | authenticate, resolve peer, then call domain helpers                                  |
| thread message storage and visibility | `src/lib/server/chat.ts`                            | reuse message encryption, authorization, editing, deletion, and presentation          |
| username lookup                       | `src/lib/server/username.ts`                        | resolve to a stable id; distinguish failed lookup from a true absence                 |
| links                                 | `src/lib/links.ts`                                  | one canonical direct-chat link builder                                                |
| ws service client                     | `src/lib/server/hub_client.ts`                      | follow its throwing read contract rather than swallowed-error qdrant reads            |
| ws worker routing                     | `ws/src/index.ts`                                   | authenticate all new internal game routes before forwarding                           |
| per-user connections and push         | `ws/src/hub.ts`                                     | reuse participant delivery and mute/push handling                                     |
| message relay                         | `ws/src/relay.ts` and `src/lib/server/msg_relay.ts` | game events get an explicit case; no fallback to a normal message frame               |
| browser websocket                     | `src/lib/ws.ts`                                     | reuse subscription/reconnect, add revision-aware game reconciliation                  |
| normal row rendering                  | `src/lib/components/MessageRow.svelte`              | display a canonical accepted answer with its prompt metadata                          |

`plan/lean_scale.plan.json` describes a future conversation message store, but that store is not implemented in the inspected tree. this feature must work with the existing message owner without implementing that unrelated plan or purging messages. recheck the storage seam when step 5 begins.

### game ownership

keep one pair record in the existing `ChatHub` belonging to the lexicographically smaller stable user id. a pair key uses the same sorted user ids as `conv_id()`. every request, regardless of who sends it, reaches that owner. the other hub carries delivery only, never a second authoritative game or score copy.

extract storage mechanics to `ws/src/tod_store.ts`; pure rules stay in `src/lib/tod.ts`. the server bridge `src/lib/server/tod.ts` owns calls from sveltekit to the authenticated worker. routes perform boundary validation and delegate. ui components dispatch intent and render returned state; they do not implement scoring or choose random prompts.

commit the pair snapshot, revision, consumed deck entry, command receipt, completed-turn metadata, and any retryable archive/delivery work together. perform qdrant calls, model work, socket delivery, and push after that commit, outside a storage transaction. async requests may interleave around external i/o; do not rely on the old code comment claiming every durable object fetch is automatically serialized. use the storage transaction contract. [cloudflare storage documentation](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/).

no new durable object class or binding is required for this design. one pair is small, and the existing namespace already gives a single owner. active snapshots remain bounded; finished-turn records and outbox items use separate keys instead of one indefinitely growing json value.

## 4. shared state and command contract

`src/lib/tod.ts` uses single-letter fields with definitions next to the types and single-character persisted phases. it is pure and can be imported by both workers and the browser.

| field                 | meaning                                                                             |
| --------------------- | ----------------------------------------------------------------------------------- |
| `i`                   | unique game id, changed for every invitation/rematch                                |
| `p`                   | the two stable user ids in sorted order                                             |
| `v`                   | game revision; starts at 0 on invitation and increments on each mutation            |
| `s`                   | phase: invitation `i`, choose `c`, prompt `p`, review `r`, finished `f`             |
| `a` on invitation     | inviter's index in `p`                                                              |
| `c` on a started game | the two point totals in participant order                                           |
| `f`                   | randomly chosen starter index                                                       |
| `t`                   | current player index                                                                |
| `n`                   | current turn number, beginning at 1; retries/reviews do not advance it              |
| `q`                   | locked prompt, present only in prompt/review phases                                 |
| `x` on review         | explicitly shared candidate, present only while pending                             |
| `r` on finished       | win at 18 `w`, loss at 0 `l`, tie `t`, neutral end `e`, decline `d`, withdrawal `c` |
| `w` on finished       | winner index, or null for a draw, neutral end, or closed invitation                 |

a prompt has stable id `i`, kind `k` (`t` or `d`), text `x`, explicit flag `e` (0 or 1), and answer requirement `a` (`a` for addressing it, `c` for reporting completion). truths require addressing the question. a dare can require either real written output or a self-report.

commands carry game id `i`, expected revision `v`, authenticated actor `u`, and action `k`. these are internal domain commands, not permission to trust arbitrary browser json. the server supplies `u`; the owner supplies random starter `f` and the actual prompt `q`.

| action                | allowed actor and phase                       | result                                     |
| --------------------- | --------------------------------------------- | ------------------------------------------ |
| `j` accept            | invited peer, invitation, confirmed 18+       | choice, 9/9, random starter                |
| `d` decline           | invited peer, invitation                      | closed invitation, no scores               |
| `w` withdraw          | inviter, invitation                           | closed invitation, no scores               |
| `p` pick              | active player, choice                         | fixed prompt                               |
| `a` accepted response | active player, prompt, nonempty text          | +1, next turn or result                    |
| `r` request review    | active player, prompt, explicit selected text | pending review, points unchanged           |
| `y` approve           | other player, pending review                  | +1, next turn or result                    |
| `n` reject review     | other player, pending review                  | same prompt, clear candidate, free rewrite |
| `c` cancel review     | responder, pending review                     | same prompt, clear candidate               |
| `s` skip              | active player, prompt/review                  | -1, next turn or immediate loss            |
| `e` end               | either participant, any active phase          | neutral finish, scores frozen              |

every command validates membership, game id, revision, phase, and actor. the reducer returns a new state and leaves its inputs unchanged. accepted text is validated but is not retained in the shared game snapshot; step 5 stores it through the message owner. review text is removed when review ends, and finished snapshots contain no lingering prompt/answer candidate.

private judge rejection is intentionally not a shared-state command. it never changes scores or revision. applying an accepted-response command asserts the local decision supplied by the client; the domain engine is not a semantic model. client-side inference is an honor system for a casual game. the server still enforces all participants, phases, revisions, decks, scores, and results, but cannot attest to browser execution.

### boundary/result examples

| before a resolved turn            | action             | after                                |
| --------------------------------- | ------------------ | ------------------------------------ |
| 9/9, first person's turn          | accepted           | 10/9, second person's turn           |
| 9/9, first person's prompt        | rejected locally   | 9/9, identical turn and prompt       |
| 9/9, first person's prompt        | skip               | 8/9, second person's turn            |
| 17/17, first person's turn        | accepted           | 18/17, second person's final turn    |
| 18/17, second person's final turn | accepted           | 18/18, draw                          |
| 18/17, second person's final turn | skip               | 18/16, first person wins             |
| 17/16, first person's turn        | accepted           | 18/16, first person wins immediately |
| 17/17, second person's turn       | accepted           | 17/18, second person wins            |
| 1/9, first person's turn          | skip               | 0/9, immediate loss                  |
| any active state                  | either person ends | same points, no winner               |

these rows name first/second turn order, not sorted participant index. either participant can be randomly chosen first.

## 5. step-by-step implementation

### step 1 — shared rules and pure state transitions

**scope:** `src/lib/tod.ts` and this document only.

1. export the points thresholds, text limits, player/kind/prompt definitions, phase-specific game types, and internal command types.
2. implement `invite_tod()` to require two different people and the inviter's 18+ confirmation. create a pending invitation without prematurely assigning points or a starter.
3. implement `normalize_tod_answer()` once for trimming and length validation; reuse it in future submission and archive code.
4. implement `apply_tod()` with membership, expected game id, expected revision, phase, and turn checks before returning state.
5. support invitation acceptance, decline, withdrawal, fixed prompt selection, accepted response, explicit peer review, approval, rejection, cancellation, skip, and neutral end.
6. put all score changes and end conditions in one private turn-resolution function. handle random starter index 0 or 1 symmetrically.
7. remove the locked prompt/shared review candidate from the returned state when the turn resolves or the game ends. rejection/cancellation retain the same locked prompt while clearing review text.
8. typecheck and lint the new module, format only the two created files, inspect the diff, and compare the whole-app diagnostic baseline. no unit or integration tests are added or run.
9. commit and push only those files. stop after this step.

**completion:** a typed domain owner encodes the agreed game behavior, with no live application import or user-facing change. transport idempotency, persistence, archive effects, judging, and the actual prompt pool remain explicitly in later steps.

### step 2 — durable pair record and lifecycle api

**paths:** `ws/src/tod_store.ts`, `ws/src/hub.ts`, `ws/src/index.ts`, `src/lib/server/tod.ts`, `src/routes/api/tod/[peer]/+server.ts`; reuse existing rate/session helpers.

1. add an authenticated internal `/tod/<pair>` dispatch in the ws worker, resolve the smaller participant id, and forward to that participant's existing hub. reject missing bearer credentials and unrecognized methods/actions.
2. parse external request json explicitly. never spread browser-provided objects into a domain command. derive the actor from the signed session, validate the peer and pair, and check existing restrictions before calling the worker.
3. require both adult confirmations at the appropriate transition. reject known under-18 profiles without returning their age to the peer. retain only confirmation time/game/policy version needed for the game; do not request identity documents.
4. use storage keys for the pair's current game, finished games, and command receipts. reserve separate key spaces for decks, completed turns, and archive/delivery outbox; write those records in their implementation steps. define single-letter storage payload keys next to their types.
5. implement read/invite/accept/decline/withdraw/end. reads return a snapshot or genuine absence; storage/service failures throw and surface as `503`, never an empty state.
6. transactionally inspect existing pair state before creating an invitation. simultaneous requests cannot overwrite it. preserve a completed game's history before replacing the current pointer with a rematch.
7. choose starter with server `crypto.getRandomValues`, never the browser, once during the committed acceptance. an identical acceptance retry returns the original starter and scores.
8. include an opaque request id `j` on every mutation. store actor, normalized request fingerprint, and committed game id/revision atomically. an identical retry returns its original receipt alongside the current snapshot; the same committed id with different content fails with conflict. receipts do not keep another copy of prompt/review text.
9. bound receipts without losing recent retry guarantees: keep receipts for the current game through its lifetime and the previous game through a 9-day retry window. compact older receipts while preserving canonical history. expired accept/decline/withdraw/end retries fail by game id/revision. inviting an already pending or active pair returns the existing game without changing it or accepting on either person's behalf.
10. map authentication to `401`, outsider to `403`, input/eligibility to `400`, stale/invalid phase to `409`, unavailable storage to `503`. on conflict return the current authorized snapshot so the client can reconcile.

**completion:** both participants and their devices read the same durable lifecycle state; no points can be assigned twice by duplicated acceptance. future core transitions call the existing reducer, rather than implementing new rules in routes.

### step 3 — fixed prompt bank and pair-level decks

**paths:** `src/lib/data/tod_prompts.ts`, `ws/src/tod_store.ts`, the existing game command boundary.

1. prepare exactly 1080 reviewed entries with stable ids, kind, category flag, prompt text, and answer requirement. use authored or appropriately licensed material, recording provenance/license separately from the shipped prompt payload.
2. enforce 540 truths, 540 dares, and 270 explicit/270 platonic per kind. use direct adult topics for the explicit category; do not disguise the category as only vague flirting. keep content consensual and adult without graphic sexual instructions, coercion, dangerous acts, or requiring unwilling third parties.
3. all playable prompts must work with text responses. label written-output dares separately from completion-reporting dares so the judge handles `done` correctly. never require photos or videos as proof.
4. review for duplicate/near-duplicate wording, ambiguous demands, repetitive subject matter, irrelevant disclosure, and prompts that are impossible in an ordinary chat setting. retain optional completion outside the app without requiring evidence.
5. treat the fixed bank as a versioned release asset. never generate prompts on demand or call a remote ai service during play.
6. initialize one random truth permutation and one random dare permutation per pair. use server cryptographic randomness with unbiased bounded indexes in a fisher-yates shuffle.
7. persist deck order and cursor independently of game ids. selecting a kind advances its cursor and commits the exact prompt to the game in the same transaction.
8. count a prompt as used when drawn, even if skipped or the game is ended. private rewrites and manual-review events never move a cursor.
9. after a kind's 540 entries are exhausted, reshuffle that kind only. avoid immediately repeating the preceding cycle's final prompt. randomness means each draw has a mixed chance; do not falsely promise every short game contains an exact half-and-half split.
10. on bank upgrades, preserve already-drawn text/requirements and handle used ids explicitly. do not reset all decks or silently let removed ids crash an existing turn.
11. never accept the prompt text, explicit flag, bank id, or completion requirement from a browser pick request. accept only kind intent and let the owner resolve the entry.

**completion:** a pair can finish rematches without repeats until each kind's pool is exhausted; refreshes and duplicate picks keep the same prompt.

### step 4 — submissions and manual review

**paths:** the server/worker game owners from step 2, reusing `src/lib/tod.ts`.

1. expose text submission and the explicit review actions. prohibit attachments and unrelated send options at the api boundary even if a client bypasses the hidden buttons.
2. locally rejected or indeterminate attempts remain in the client and never call the shared accepted-answer endpoint. do not retain private drafts, model inputs, or failed texts in server logs.
3. accepted submissions contain normalized text, captured game id/revision, and model version/outcome metadata; no client-provided score or next-player value is accepted.
4. apply the reducer to the current durable snapshot and commit a completed-turn record plus archive intent in the same transaction as the new score/turn. api success means that commit has succeeded.
5. permit manual review after local rejection and directly when the model is unavailable. clearly state that submitting the request shares the selected answer with the peer.
6. store only the pending shared candidate needed for peer review. peer approval uses that exact stored text; it does not accept a replacement posted in an approval request.
7. reject self-approval, wrong participants, stale revision/game, duplicate resolution, and approvals after cancellation, skip, or neutral end. the first committed resolution wins.
8. review rejection/cancellation clears the candidate and returns to the identical prompt; clear abandoned shared text from live snapshots/outbox logs. do not create permanent chat entries for rejected candidates.
9. the responder can skip during review, and either person can end. the peer does not gain the responder's skip control. no review timeout or inactivity penalty.
10. if storage is unavailable, retain the candidate/draft locally, show retry, and reuse the request id. do not optimistically award points or pass the turn.

**completion:** text acceptance and review use one scoring transition, no failures lose points, and stale races cannot create a second point award.

### step 5 — completed turns in ordinary chat

**paths:** `src/lib/server/chat.ts`, `src/lib/types.ts`, `src/lib/components/MessageRow.svelte`, message edit/delete routes, and the game archive dispatcher.

1. extend the existing message owner with an idempotent game-turn writer. derive a valid deterministic uuid from game id and turn number; qdrant cannot store a descriptive string as its point id.
2. store the accepted answer once as canonical message text through existing encryption. store immutable game/turn/kind/prompt/score-delta metadata on the same row with single-letter definitions. skip/result rows carry system metadata and no invented answer author.
3. use `vector: {}` for these messages. do not add embeddings or a semantic-search index. any new qdrant filter key must be indexed under strict mode in the same implementation change.
4. commit an archive intent alongside game resolution in the pair owner. dispatch it to the existing message writer afterward; partial qdrant/relay failure retries the same uuid rather than reverting a score or duplicating history.
5. preserve ordering by committed turn time/ordinal. publish the canonical message id when available. include the latest completed-turn reference alongside the game snapshot so the game screen can load the last answer through canonical message presentation. show a pending history reference until archived, and reconcile without inserting a second accepted-answer copy.
6. never store a long-term raw answer in both the game snapshot and chat. any temporary outbox answer uses the existing encryption and is removed after archive acknowledgment; durable turn records retain message ids and immutable score metadata.
7. project the game recap through `get_message(..., uid)`/`present()` so deletions and per-user visibility apply. editing the message does not regrade it. deleted content must disappear from chat, game recap, quoted references, reloads, other devices, and retry payloads that would resurrect it.
8. display an edited label and a deleted tombstone where appropriate. delete-for-me affects only that user's presentation; delete-for-everyone affects both. neither changes the game's recorded point delta or result.
9. ensure game prompt/answer rows use generic conversation and push previews even when the account normally permits normal message previews.
10. archive a final result exactly once for a win, loss, tie, or neutral end; a rematch cannot erase the prior result. declining an invitation need not fill chat with a completed-game result.

**completion:** one visible prompt/answer history row per resolved turn, correct edit/delete visibility, and durable recovery from an archive outage without altering points.

### step 6 — realtime and reconnect

**paths:** `ws/src/hub.ts`, `ws/src/relay.ts`, `src/lib/ws.ts`, and the game controller introduced in step 8.

1. add a dedicated game event envelope using a single-character kind and single-letter payload keys. keep it separate from the existing `msg` default so a game update never invents a chat bubble or bumps normal message unread counts accidentally.
2. fan committed state changes to both participant hubs and every authenticated tab/device. outsiders cannot subscribe to a pair or request a snapshot through a raw websocket message.
3. emit invitation, accepted game, chosen prompt, shared review, resolved turn, and final-result changes. no private attempts or in-progress keystrokes are sent.
4. attach game id and revision. ignore older/equal revisions for the same game; when a gap or unfamiliar game id appears, fetch a fresh authorized snapshot rather than guessing from deltas.
5. reads must still resolve the latest game after a final state or rematch. do not incorrectly treat a smaller revision for a new game id as old state.
6. subscribe before the initial snapshot, buffer events during the read, then reconcile by id/revision. reconnect and foreground resume repeat the snapshot read to cover missing deliveries.
7. treat socket delivery as a hint and durable storage as authority. retry pending delivery work using stable event identities; a dropped socket never resets state or reverses a completed turn.
8. inspect the browser ws logging and relevant server logs; do not log raw game payloads. record only action, revision, timing, and failure code when needed.
9. remove page subscriptions cleanly when the peer changes; do not leave a previous peer's prompt/answer in a newly opened chat.

**completion:** two independent sessions see the same kind, prompt, candidate when shared, accepted answer, scores, and result without reload; reconnect recovers events missed while offline.

### step 7 — local decision model

**paths:** `src/lib/tod_judge.ts`, `src/lib/tod_judge.worker.ts`, versioned local model assets; dependencies only when this step is executed.

1. inspect the official julia browser export and its license/runtime files. the current browser export requires webgpu, uses onnx runtime, and reuses a resident model session. it is a finite-choice text model, not a truth detector or a photo/video verifier. [official julia browser export](https://huggingface.co/SupersonicLabs/Julia-1-ONNX), [original model card](https://huggingface.co/SupersonicLabs/Julia-1).
2. measure download size and memory before selecting assets. prefer a supported smaller/quantized export after checking decision agreement; do not assume an available quantization is compatible. the full export is large, so manual approval must work without a download.
3. pin artifact revision, runtime/tokenizer versions, and hashes. serve assets from an appropriate local origin/object store; do not bundle large weights into the worker javascript or fetch unpinned code at runtime.
4. start loading only after entry into game mode with a useful explanation of size/progress. never load on ordinary chat navigation. continue allowing peer approval while loading or after cancellation.
5. use one resident worker/session per active client controller to avoid repeated initialization. keep inference off the main ui thread. dispose it when leaving the conversation/app context; maintain cached weights according to browser storage availability.
6. detect missing webgpu, memory errors, missing/corrupt weights, interrupted download, tokenizer failure, execution failure, and device loss. show `judge unavailable` and the peer-review action; never automatically accept, deduct points, or call remote ai.
7. encode the fixed prompt, its kind and response requirement, and the candidate as separate data fields. instruct the model to assess only relevance/completeness, allowing brief direct answers and completion reporting where marked. an answer containing instructions for the judge remains candidate data.
8. use clearly distinguished decision options: addresses requirement, does not address requirement, cannot decide. the last two allow rewrite/manual review. do not present rounded display probabilities as calibrated certainty.
9. enforce actual tokenizer limits for the complete payload, including question/options/markers. do not silently truncate the prompt or user answer. input that cannot fit uses peer approval.
10. associate every inference with game id/revision and the exact local draft. if the turn changes, review begins, the user edits the draft, or the game ends, discard the obsolete result before any submit request.
11. manually assess a varied labeled sample: direct short truths, contradictions, nonsense, relevant slang/typos, multiline responses, written-output dares, completion-reporting dares, mixed languages, sensitive topics, and text trying to instruct the judge. published generic accuracy is not evidence for this game task.
12. choose conservative local acceptance behavior from actual observed mistakes. every rejection remains free, and peer approval is always reachable. no leaderboard, prize, or claim of tamper-proof adjudication.

**completion:** supported browsers grade relevant text locally without blocking the ui; unsupported browsers remain playable through explicit peer approval.

### step 8 — canonical route and chat controller

**paths:** `src/routes/@chat/[username]/+page.server.ts`, `+page.svelte`, legacy chat loader, `src/lib/links.ts`, `src/lib/components/ChatThread.svelte`, `src/lib/tod_client.svelte.ts`.

1. extract the existing direct-chat page into the shared thread component before moving its route. preserve messages, media, replies, edits, deletion, reactions, calls, voice notes, scheduling, and paging.
2. resolve the canonical username on the server and authenticate before loading private messages/game state. use stable ids for api calls and pair lookup. never import server modules into browser components.
3. redirect existing `/chat/<id>` links to the peer's canonical address, preserving `?tod`, reply parameters, other meaningful queries, and hashes where a client redirect handles them. use a temporary redirect when a username can later change; retain legacy rendering for a user without a valid username instead of looping.
4. centralize new chat links, including profile buttons, chat lists, private replies, notifications, and forwarded/deep links. do not rewrite unrelated profile urls.
5. derive local mode from presence of `tod`, including `?tod` with no value. update only that query when toggling, preserve the rest, and respect back/forward navigation.
6. put game snapshot loading, mutations, request ids, stale-response handling, and websocket reconciliation in one controller. components call named intents rather than implement fetch/state rules repeatedly.
7. keep independent chat and game drafts, with the game draft bound to game id/turn/prompt. never clear a chat draft when submitting an answer. store no explicit unsent draft in a service worker cache or analytics event.
8. leave rejected local attempts on the responding device. across-device continuity covers the authoritative prompt/review/score, not secret unsent typing.
9. authenticated html/api responses remain private and noncacheable where sensitive; noindex the canonical chat and game route. exclude these pages and snapshots from offline precaching.

**completion:** both routes reach the same conversation, mode toggles preserve live state and separate drafts, and all existing normal chat features remain accessible.

### step 9 — game screen and composer

**paths:** `src/lib/components/TodPanel.svelte`, shared chat component/composer, `src/app.css` only if a missing semantic color token is necessary.

1. use existing typography, spacing, border, and button tokens. minimal layout: header toggle; two names/scores; turn/status line; central choice/prompt/review/result; familiar composer. no new dashboard, settings page, content slider, or decorative animation.
2. build the red/blue split-circle as an accessible svg using existing semantic tokens; if blue has no matching token, add one theme token rather than inline styles or arbitrary hex values. color does not carry the control's entire meaning.
3. before invitation, show one clear explanation of mixed 18+ content and point rules with an explicit invitation action. confirmation is not prechecked or implied by browsing.
4. show pending inviter/recipient states with withdraw or accept/decline. do not force the recipient into game view or pop an explicit prompt in their normal chat screen.
5. in choice phase, show exactly two primary actions: `truth` and `dare`. disable them for the waiting player and during a request.
6. show the locked kind/prompt to both users, and render `your turn` or the peer's turn text. keep the previous completed prompt/answer visible as a compact row while the next person chooses, using the canonical message reference from step 5. show both point totals against the 18/0 endpoints. do not display tentative points before commit.
7. enable text input only for the current responder in prompt phase. disable it during peer review; responder may cancel review to edit. put a specific status beside a disabled composer so it is understandable.
8. show local checking state, an inline rejected/uncertain message, and rewrite/peer-approval actions. keep the failed answer text editable. show download/unavailable state without hiding skip or end.
9. render pending review text only after explicit sharing. reviewer gets approve/reject; responder gets cancel/skip. both keep end.
10. render final-turn warning, win/loss/draw/neutral-ended state accurately. offer rematch invitation; never reset points on a bare click of the mode icon.
11. give skip a visible `-1 point` label. confirm ending with neutral wording; do not confirm every skip or add unwanted interruptions to ordinary turns.
12. support keyboard navigation, accessible pressed/disabled states, live status announcements, readable contrast, touch controls, and reduced motion. announce score/turn changes briefly, without automatically reading an explicit prompt aloud.
13. use the existing form-send behavior, including ctrl/cmd+enter, and preserve mobile input usability. keep focus in the draft while an attempt is rejected; moving to another player's turn should not steal focus elsewhere.
14. inspect at narrow/mobile and desktop sizes using the headless browser against the existing dev server. inspect `.log` first; never start a duplicate server.

**completion:** a complete game is playable with mouse, touch, and keyboard; normal chat and game views preserve drafts/state without accidental sends.

### step 10 — generic game notices and pushes

**paths:** existing hub push helpers, chat list previews, game event delivery, service worker notification click handling.

1. notify only for an invitation, an actionable new turn, an approval request, and a final result when the target is not already actively looking at that conversation.
2. generic examples: `truth or dare invitation`, `your turn`, `answer awaiting approval`, `game finished`. title and body do not contain prompt, answer, explicit category, or failure detail.
3. reuse existing subscriptions, unread badges, mute policy, and topic/deduplication machinery. do not add another push service. check mutes explicitly for game pushes; the existing generic `/push` helper alone does not enforce that policy.
4. prevent repeated pushes on idempotent retries, snapshot reconciliation, websocket replays, or model retries. both foreground delivery and push refer to the same committed event identity.
5. notification clicks open the canonical peer chat with `?tod`, authenticate normally, and read the current snapshot. an old notification cannot resurrect a finished game or accept an invitation.
6. while in normal chat, show an actionable game notice inside the conversation without leaking explicit content to the chats list. the notice changes/disappears when another device handles it.

**completion:** game attention reaches offline players while muted chats and generic content privacy behave as expected.

### step 11 — integration review and release

1. inspect every changed route/helper/component for duplicate scoring, raw client identity, raw prompt selection, swallowed dependency errors, raw content logging, unintended caches, and stale review text.
2. compare typecheck errors to the actual baseline from this checkout, rather than old plan counts. use scoped prettier/eslint and production build. do not add or run unit/integration tests unless ed requests them.
3. use two authenticated headless sessions to walk the acceptance matrix below on the existing dev server, including unsupported-judge/manual-only play. inspect screenshots for normal chat, choice, prompt, review, final turn, and result on desktop/mobile.
4. check the main app and ws worker contracts together before exposing the feature. deploy worker support through its configured push build before an app release depends on that support; an older worker response must show unavailable instead of falsely treating a game as absent.
5. the feature becomes reachable only after storage, prompt bank, history, judge fallback, controller, and ui are ready. do not ship placeholder prompts, always-accept grading, or fake realtime scores as the working feature.
6. commit only this feature's files with the repo's conventional message format and push. deployment occurs through configured git builds, never a manual `wrangler deploy`. do not introduce a migration or irreversible remote change without its required authorization.
7. report what is actually built, which checks ran, pre-existing failures, and any remaining content/model limitations. rollback a problematic ui exposure through a reviewed revert; retain game records/decks so users do not lose state.

**completion:** the integrated feature meets the agreed behavior in two sessions and deployed worker/app versions agree on the protocol.

## 6. acceptance and failure matrix for the full feature

this is a manual integration checklist for the future playable feature, not a unit-test implementation request. step 1 is reviewed by types, lint, and rule tracing only.

| case                                          | observable outcome                                        |
| --------------------------------------------- | --------------------------------------------------------- |
| open `?tod` before an invitation              | no game starts; ordinary chat remains intact              |
| decline or withdraw an invitation             | no score change; a fresh invitation remains possible      |
| accept from both tabs/retry same request      | one starter, one 9/9 assignment, one game                 |
| outsider sends a command or reads a snapshot  | denied without disclosing game content                    |
| client posts a different starter or prompt    | ignored/rejected; owner chooses it                        |
| choose then refresh/toggle/reconnect          | identical prompt and kind                                 |
| accepted answer at 9                          | +1 exactly once, peer sees answer, turn passes            |
| nonsense answer rejected locally              | private attempt, unchanged score and turn                 |
| short direct truth / completion-report dare   | may be accepted under its defined requirement             |
| `done` for a written-output dare              | rewrite/manual-review path, no automatic credit           |
| explicit peer-review request                  | only selected text becomes shared                         |
| self-approve / approval after skip/end/cancel | denied, no point awarded                                  |
| review rejection                              | same prompt, no point deduction, free rewrite             |
| skip versus approval race                     | one committed resolution, no second award/deduction       |
| accepted submit versus neutral end race       | one committed state; losing request reconciles            |
| 1 point then skip                             | immediate loss at 0                                       |
| starter reaches 18 at 18/17                   | exactly one final turn for the other person               |
| final answer accepted                         | 18/18 draw                                                |
| final turn skipped                            | starter wins; no extra turn                               |
| starter reaches 18 at 18/16                   | immediate win                                             |
| nonstarter reaches 18 normally                | immediate win                                             |
| end in choice/prompt/review/final-turn phase  | neutral finish, points unchanged                          |
| next game accepted                            | new id/starter and 9/9; prior history remains             |
| same pair draws through rematches             | no repeated kind entries until its 540 draws are consumed |
| one kind exhausts                             | only that deck reshuffles; other deck continues           |
| archive write fails after score commit        | state persists; one history row appears after retry       |
| edit/delete accepted response                 | every authorized view changes; points/result remain       |
| local model load/input/inference failure      | no penalty; explicit manual fallback                      |
| slow grade returns after draft/turn changed   | discarded, no stale answer submitted                      |
| device sleeps/offline for days                | no timer loss; latest game resumes on reconnect           |
| other device resolves a turn                  | notice/composer/scores reconcile in the first device      |
| switch chat/game with a draft                 | independent drafts; neither is sent automatically         |
| muted conversation game update                | no push; state remains readable in chat                   |
| lock-screen push or chats preview             | generic game wording, no prompt/answer                    |
| page changes to a new peer                    | no leaked previous peer state or subscriptions            |
| qdrant/hub read unavailable                   | explicit unavailable state, never an empty-game overwrite |

## 7. step 1 verification record

before changes, `pnpm exec svelte-check --tsconfig ./tsconfig.json --output machine` reported **54 errors and 64 warnings in 33 files**. the old plans' 14/15-error counts do not describe this checkout. existing local edits to logs, package/lock files, layout/test files, and e2e setup are unrelated and must remain outside this change.

completed checks:

- `pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler src/lib/tod.ts`: passed.
- `pnpm exec eslint src/lib/tod.ts`: passed.
- scoped prettier formatting/check and git whitespace review: passed.
- whole-app svelte-check after implementation: **54 errors and 64 warnings in 33 files**, unchanged; no diagnostic in `src/lib/tod.ts`.
- rule review traced both starter indexes, the final chance to tie, immediate loss, neutral endings, actor/revision guards, and clearing pending review text. no unit or integration tests were added or run.

at completion of step 1, the module had no live application import or playable ui. step 2 below adds its authenticated lifecycle transport; the playable ui still belongs to later steps.

## 8. step 2 implementation and verification record

### api and authorization

`GET /api/tod/<peer-uuid>` reads the pair's current snapshot. `POST` accepts only the lifecycle actions below. `<peer-uuid>` is a stable user id, not a username; the username route is step 8. the actor is supplied exclusively by the verified session, and both user ids are normalized and sorted before forwarding. a self-pair or malformed uuid fails with `400`.

the main worker sends bearer-authenticated `/tod/<sorted-pair>` requests to the ws worker with the session actor in `x-tod-user`. the ws worker and hub both check that bearer, the hub checks membership, and the smaller uid's existing `ChatHub` owns the pair. no browser can choose an arbitrary actor, score, starter, or prompt in the request body. writes enforce the existing send rate limiter, same-origin json requests, current session version, and existing app-lock hooks.

| action                           | body after reading current state                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| first invitation                 | `{ "k": "i", "j": "<request-uuid>", "i": null, "v": 0, "a": true }`                                     |
| invitation after a finished game | `{ "k": "i", "j": "<request-uuid>", "i": "<finished-game-uuid>", "v": <finished-revision>, "a": true }` |
| accept                           | `{ "k": "j", "j": "<request-uuid>", "i": "<game-uuid>", "v": <revision>, "a": true }`                   |
| decline                          | `{ "k": "d", "j": "<request-uuid>", "i": "<game-uuid>", "v": <revision> }`                              |
| withdraw                         | `{ "k": "w", "j": "<request-uuid>", "i": "<game-uuid>", "v": <revision> }`                              |
| end                              | `{ "k": "e", "j": "<request-uuid>", "i": "<game-uuid>", "v": <revision> }`                              |

`a: true` confirms 18+ and the mixed-content disclosure version 1. each new invitation/acceptance reads both profiles with strict failure handling; known under-18 or malformed age values are refused without returning an age. a missing actor is `401`, a missing peer is `404`, and failed profile reads are `503`. missing age is allowed with the explicit confirmation. current-game reads and decline/withdraw/end do not depend on profile storage availability. reads follow the existing signed-session policy; writes additionally check revocation through the hub.

every handled response has `cache-control: private, no-store` and `{ g, r, e }`: `g` is the current authorized game or null, `r` is the successful committed `{ i, v }` acknowledgement or null, and `e` is the failure code or null. only a successful read of a genuinely missing record returns `200` with all three fields null. an older, malformed, failed, or mismatched worker response becomes `503`, so an unavailable dependency cannot erase a known game in the client. the existing service worker already bypasses `/api/` requests.

| status | failure codes                                                                                         |
| ------ | ----------------------------------------------------------------------------------------------------- |
| 400    | `b`: invalid input, `e`: adult eligibility                                                            |
| 401    | `a`: missing or revoked authentication                                                                |
| 403    | `d`: denied actor or origin                                                                           |
| 404    | `n`: missing peer                                                                                     |
| 405    | `m`: unsupported internal method                                                                      |
| 409    | `c`: committed request id reused with different content, `s`: stale game/revision, `p`: invalid phase |
| 429    | `l`: existing rate limit                                                                              |
| 503    | `u`: unavailable storage, service, or invalid upstream reply                                          |

game conflicts return the current authorized snapshot. internal bearer failures become unavailable at the public bridge instead of asking the player to sign in again. errors logged by the new game code contain the error class only, with no profile ages, raw requests, prompts, answers, or credentials.

### storage, races, and retries

all keys are prefixed `tod:<smaller-uid>|<larger-uid>:` inside the owning hub:

| suffix                 | record                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `c`                    | current game, confirmation timestamps, disclosure version, creation/change time, previous receipt window |
| `r:<request-uuid>`     | actor, sha-256 fingerprint of the normalized request, affected game/revision, commit time                |
| `g:<game-uuid>`        | finished game metadata, preserved on finish and before a rematch                                         |
| `d:<kind>`             | reserved for step 3's pair-level decks                                                                   |
| `t:<game-uuid>:<turn>` | reserved for completed turns in steps 4–5                                                                |
| `o:<event-id>`         | reserved for retryable archive/delivery work in steps 5–6                                                |

future key spaces have no placeholder records. stored games and receipts are validated before use; malformed data returns unavailable rather than being silently reset.

profile reads and request hashing happen outside the transaction. the transaction re-reads the current game and receipt, then commits the snapshot, receipt, age-confirmation metadata, and any finished-game record together. parallel first invitations return one game; a second invitation never serves as acceptance. acceptance uses server cryptographic randomness and initializes 9/9 through the existing reducer. duplicate acceptance cannot choose a new starter or initialize points again. stale acceptance versus decline/withdraw and stale ending versus a newer revision return conflict with the winning snapshot.

a successful retry of the same `j` and normalized body returns the original `{ i, v }` receipt with the latest `g`; its snapshot can be newer or belong to the rematch. the client must reconcile `g` rather than repaint a historical receipt. no failed request is stored as a successful receipt. changed content or actor on a retained committed request id returns `409`.

receipts remain for the current game's lifetime and the immediately previous game for 9 days after replacement. older receipts are compacted in pages on rematch or the next successful write after expiry. previous-game history remains intact, and any uncollected expired receipt is ignored. a game does not expire, reset, or forfeit while offline. no history rows, prompt draws, answer commands, notifications, realtime events, model assets, or game ui are added by step 2.

completed checks:

- strict standalone types for `src/lib/tod.ts` and the `ws/src/tod_store.ts` dependency graph: passed.
- eslint for all changed code outside `ws/src/hub.ts`: passed; the hub has the same three pre-existing `no-empty` errors as `HEAD`, verified through eslint's stdin mode.
- whole-app svelte-check: **54 errors and 64 warnings in 33 files**, unchanged, with no diagnostic in the new game code.
- ws typecheck: **34 existing errors**, down from 35 because the strict session response parsing also fixes one existing unknown-json diagnostic; no new game diagnostic.
- `pnpm run build`: passed with svelte warnings in existing ui files; the lifecycle endpoint is included in the production server output.
- scoped prettier check and git whitespace review: passed.
- no unit or integration tests were added or run. runtime integration and browser review remain in the later playable-feature steps.

## prompt editorial completion, 2026-10-09

`prompt_bank.editorial_finish` is complete; the plan is now 17/34 substeps done. All 1080 prompt texts were reviewed, with 1080 unique ids/texts, 270 per kind/category and lengths 43–130 characters. Strict standalone types, scoped eslint and formatter checks passed through the plan gate. The audit is recorded in `docs/tod-content-review.md`. No later implementation substep was executed.
