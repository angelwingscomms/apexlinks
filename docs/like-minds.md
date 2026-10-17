# like minds — the red plan

Written 2026-10-17 by the planner session (Claude Opus 5.5, max effort) from Ed's brief of the
same day. This is the one document a new agent reads first. It holds the why, every settled
decision, the research behind them, the order of work, and how to ship. The work itself lives in
gated plans under `plan/` (see "Plans and order"). Marketing lives in `docs/marketing.md`.

## The goal, in Ed's words, distilled

red exists so people can **easily and quickly meet people like them**, people who will get them
deeply, and become long, close friends: people who share how they see the world, not only what
they like. "Two people can like baseball and photography and skiing and still not be close,
because their worldviews differ." Ed does not want to think about money yet. He wants the most
awesome app for meeting your people, any time, instantly, without hoping to bump into them at a
party.

Everything below serves one loop:

1. **tell red who you are** — type a description, or talk to the voice companion and let it
   write it for you
2. **meet people like you** — one button to a random 1:1 voice or video talk with the closest
   person waiting (with a free gender filter), or search people, or find posts that feel like you
3. **get closer** — dm, games that go deeper, calls, rooms

## What the research says (and what it does not)

Sources were opened and quoted by research agents on 2026-10-17; the full notes are in
`~/.local/state/red-like-minds/09-psych.md`. Use these claims exactly as written here. Do not
upgrade them in copy.

- **The word for "how someone sees and handles life" is worldview** (Koltko-Rivera 2004, Review
  of General Psychology: "a set of assumptions about physical and social reality that may have
  powerful effects on cognition and behavior"). Its measurable core is value priorities
  (Schwartz's ten basic values, recognised across cultures). In product copy: "how you see
  things", "what you believe", "how you deal with life".
- **Similarity attracts.** Meta-analysis of 313 studies (Montoya, Horton & Kirchner 2008): actual
  similarity r = .47, perceived similarity r = .39, and in existing relationships it is the
  _perceived_ similarity that predicts attraction. Friends are similar on 86% of measured
  variables, including attitudes and values, and that similarity is there from the start rather
  than grown into (Bahns et al. 2017, 1,523 pairs). Byrne's classic law: attraction rises with
  the proportion of attitudes two people share.
- **Not proven: that values beat shared activities.** No head-to-head evidence was found, and
  time spent on leisure together also predicts closeness (Hall 2019). Never claim "science says
  worldview matters more than interests". Say red matches on both, and lets you say more than a
  list of likes.
- **Being gotten beats being similar on paper.** I-sharing (Pinel et al. 2006): people preferred
  an objectively similar person only when that person shared their in-the-moment subjective
  experience, and feeling existentially alone raised the pull of people who did. This is the
  heart of red: the feeling "they get me".
- **Show people what they share.** Because perceived similarity drives liking, red always says
  why two people were matched (the match line), and shows the alike score on profiles.
- **Depth beats small talk, and people underestimate it.** Escalating mutual self-disclosure
  produced more closeness than small talk in 45 minutes (Aron et al. 1997). In 12 experiments
  with 1,800+ people, deep conversations with strangers went better than people predicted
  (Kardas, Kumar & Epley 2022); people also predict solitude beats talking to strangers and are
  wrong (Epley & Schroeder 2014). Those expectations slide back within one or two weeks (Atir &
  Epley 2026), so red keeps nudging: questions in calls, the closer game.
- **Friendship takes time.** About 43 hours (students) to 94 hours (adults) to turn an
  acquaintance into a casual friend, and much more to become close (Hall 2019, Greater Good
  summary). So red must make the second, tenth and hundredth conversation easy, not only the
  first.
- **Loneliness is enormous.** The WHO Commission on Social Connection (30 June 2025): loneliness
  is linked to about 100 deaths every hour, over 871,000 a year, and affects about 1 in 6 people.
  Gallup and Meta (2023, 142 countries): 24% of people feel very or fairly lonely.
- **An AI interview can capture a person, roughly.** Two-hour AI voice interviews let agents
  reproduce people's survey answers at 83% (86% combined with surveys) of those people's own
  two-week consistency (Park et al. 2024). Other studies find trait inference from chat weak. So
  the companion's description is a draft the person can always read and correct, never a verdict.
- **People disclose more to a machine when it feels safe** (Lucas et al. 2014), and Ed's own
  research (`~/search/deep-trust-disclosure-root.md`) found the load-bearing part of disclosure
  is the expected cost of being known. Hence the companion's consent rule below.

## Settled decisions

Each is final for the plans. Changing one means amending the plans that depend on it.

### 1. The homepage is the product

`/` is talk: the description box, who you want to meet, camera on or off, and one start button,
above the fold. Below it, four short sections, each with a direct way in: let red get to know you
(the companion), read what people feel (the board), find your people (search), and games that go
deeper. `/talk` redirects to `/` keeping its query, which also fixes the lobby's `/?talk=1` push
link that never auto-started. Why: Omegle's homepage was the product and that is what people
mean when they say "omegle"; the marketing point is "meet someone who gets you, now", so the
first screen must deliver that with zero clicks to a feature page. Anyone who arrives already has
a guest account the moment they type or press start (device sessions already exist).

### 2. One description, written by you and by red

The user's description is `User.a` (about). It is the main thing red matches on, together with
interests `i`. It is capped at **1800 characters** (multiple of 9, Ed's tiebreaker rule). It is
edited inline on the homepage and on `/me` by `DescriptionBox.svelte`, which saves **2160 ms
after the last keystroke** (Ed's number, already used by `/me`) and flushes on blur. The voice
companion adds to it through a `learn` tool; a small model merges each batch of facts into the
existing text. Consent rule: the companion adds light things (tastes, opinions, how they see the
world) and says so lightly; anything personal or sensitive it asks before saving. The merge writes
who someone is, not what happened to them: never names of other people, contact details, places
that identify them, or health specifics. The description stays visible and editable at all times.

### 3. Matching

- Embeddings: `nvidia/nemotron-3-embed-1b:free` (2048-d, "passage: " for documents, "query: "
  for searches) on OpenRouter, secret `OPENROUTER`. Stored in named vector `n` of collection
  `x2live`. The old 4096-d vector `t` stays until Ed approves dropping it.
- The free tier allows **20 requests a minute and 50 or 1,000 a day for the whole app**, so
  writers never embed inline. They stamp `es` (ms the text changed) and `src/lib/server/vectors.ts`
  sweeps 8 stale points a minute in one request, called by the x2-ws cron through
  `/api/cron/vectors`. `fresh_vector()` embeds on demand when it must be current (pressing start,
  "posts like me").
- Talk pairing: compatible people only (mutual gender rule), then the waiting person whose vector
  is closest, among the waiting people only (today it ranks the whole user base and usually falls
  back to first-come). The match line explains why.
- If usage outgrows the free tier, the same open-weight model can be served elsewhere (NVIDIA
  NIM, Baseten) into the same vector space. That is a cost decision for Ed, not now.

### 4. Talk gets video

Camera toggle before start (remembered) and in the call. Video goes through `src/lib/call.ts`,
which already carries the low-bitrate talking-head settings inspired by Microsoft MLVC
(`docs/mlvc-calls.md`: AV1 > VP9 > H264, 540p24, 400 kbps 1:1, adaptive downshift). That is "the
Microsoft compression" Ed means; MLVC itself is still not vendored. Safety, kept minimal:
incoming video starts veiled (blurred) until you tap it, report puts the pair on a permanent
never-match list, hanging up tells the other side at once, and a call that has not connected in
15 seconds moves on.

### 5. Free gender filter

"meet: anyone · girls · guys". Your own gender comes from your profile (`r`: m, f, o); if you
pick girls or guys and have not set yours, red asks once. Matching is mutual: both people's wishes
must hold. This is free on purpose and is a marketing point.

### 6. Posts (the board) work like whispers

- Anonymous by default, with "show my name" per post.
- Every post is embedded (via the sweeper). The board gets a search box (anything: "feeling happy",
  "moved cities") and a **posts like me** button that searches posts with your own profile vector.
- **Message the poster**: on a named post, open a dm with the post quoted in the composer. On an
  anonymous post, send a _private reply_ only the author sees; the author can then open a dm with
  you, revealing themselves only by choice. An anonymous author's id must never reach anyone (the
  only redaction is `view()` in `posts.ts`, so every new read goes through it).
- Profiles list a person's named posts; people search results get two buttons: message and posts.
- Authors can delete their posts, and anyone can report one.

### 7. Games in the dm

The truth-or-dare header button becomes **games**, which opens three: truth or dare (unchanged),
**never have i ever** and **closer** (questions that go deeper: 12 warm, 12 real, 12 deep, then
again on fresh cards). The two light games are plain messages carrying `gc = {g, n}`, answered by
replying; no server state. Deck rule from Ed: no card may assume anything that could be false for
two people who just met (no shared group chat, friends, history, relationship, family member, job
or first kiss). 28 truth-or-dare cards are rewritten for this (listed in `plan/lm_games`).

### 8. Pair AI on the small model

The talk match line (`blurb.ts`) and "what do we have in common" (`groq.ts`, on profiles) move
from Groq gpt-oss-120b to `liquid/lfm-2.5-2.6b:free` via `quick()` in `or.ts`. "What do we have
in common" becomes free (no credit hold) because the model is free and it is the core of the
product. Profiles show "you're NN% alike" (cosine of the two vectors) to signed-in viewers.
Note: the LFM licence does not cover companies above $10M annual revenue.

### 9. Things deliberately not done now

No payments or monetisation work. No moderation AI on video (veil + report instead). No new
native app. No new services: everything stays in the two Workers, Qdrant and OpenRouter.

## Architecture map (owners)

| domain                             | owner                                                                                                 |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------- |
| model calls (embed, quick)         | `src/lib/server/or.ts`                                                                                |
| text to vector, staleness, sweeper | `src/lib/server/vectors.ts` (+ `/api/cron/vectors`)                                                   |
| profile writes                     | `src/lib/server/profile.ts` (`save_profile`)                                                          |
| description editing UI             | `src/lib/components/DescriptionBox.svelte`                                                            |
| random talk queue and pairing      | `ws/src/lobby.ts` (MatchLobby DO)                                                                     |
| talk UI                            | `src/lib/components/Talk.svelte`, used by `/`                                                         |
| calls and video                    | `src/lib/call.ts`, `CallOverlay.svelte`, `CallTile.svelte`                                            |
| companion                          | `src/lib/server/companion.ts` (grants), `src/lib/live.ts` (socket), `src/lib/server/learn.ts` (merge) |
| posts                              | `src/lib/server/posts.ts`                                                                             |
| dm delivery                        | `src/lib/server/msg_relay.ts` (`deliver_dm`)                                                          |
| light games                        | `src/lib/games.ts`, decks in `src/lib/data/`                                                          |
| pair AI                            | `src/lib/server/blurb.ts`, `src/lib/server/groq.ts`                                                   |

## Plans and order

Run a plan with `plan <name>` from `/home/ed/i/red` (see `~/.agents/skills/plan/SKILL.md`). Each
prints one step; do it, mark it, commit, repeat until `0`.

| plan           | what                                                                               | depends on            | state (2026-10-17)                                                |
| -------------- | ---------------------------------------------------------------------------------- | --------------------- | ----------------------------------------------------------------- |
| `lm_games`     | games button, never have i ever, closer, deck fix                                  | nothing               | decks, message field and deal endpoint done; UI and deck fix left |
| `lm_core`      | description box, talk video, gender filter, pairing, homepage                      | the ai switch (done)  | not started                                                       |
| `lm_companion` | companion learns you and writes your description                                   | `lm_core.description` | not started                                                       |
| `lm_posts`     | anonymous posts, search, posts like me, message the poster, profile posts, pair AI | the ai switch (done)  | not started                                                       |

The plans touch mostly different files, so they can run in parallel worktrees; `ChatThread.svelte`
is shared by `lm_games` (header, game rows) and `lm_posts` (composer prefill), so merge games
first. Every plan's preamble repeats the repo rules.

## Ship runbook (needs Ed's yes)

Pushing to GitHub does not deploy; red deploys by hand with wrangler. The embedding switch is
committed (1802bcc) but is not live, and it needs a one-time, additive Qdrant change first.

1. `node --env-file=.env scripts/add-vector-n.mjs` (dry run: prints what it will touch), then
   `node --env-file=.env scripts/add-vector-n.mjs --apply`. This adds vector `n` beside the old
   `t` and stamps `es` on 77 points so they get embedded. Nothing is deleted.
2. Deploy the app: `pnpm build && pnpm exec wrangler deploy`.
3. Deploy the ws worker (lobby uses vector `n`; cron calls the sweeper; hub relays `gc`):
   `pnpm exec wrangler deploy -c ws/wrangler.jsonc`.
4. Verify within two minutes: `POST /collections/x2live/points/count` with
   `{"filter":{"must":[{"has_vector":"n"}]},"exact":true}` should climb toward 77, and a people
   search should come back ranked (each row has a score).
5. Later, only with Ed's yes: `DELETE /collections/x2live/vectors/t` frees the old vectors.

Rollback: redeploy the previous version (`pnpm exec wrangler rollback`); the old vector `t` is
still there, so setting `V` back to `'t'` in `src/lib/server/qdrant.ts` restores the old search.

## Risks and open questions for Ed

- **Free-tier ceiling.** With fewer than 10 credits ever bought on the app's OpenRouter account,
  the free models allow only 50 requests a day in total; with 10 or more, 1,000 a day. The sweeper
  batches, but talk blurbs, "what do we have in common" and companion merges each cost a request.
  Check the account and buy the $10 once if it has never been done.
- **Video with strangers.** The veil and report are the minimum. If abuse appears, the next step
  is an 18+ gate on video and frame checks, which cost money.
- **LFM licence** limits commercial use above $10M a year in revenue: fine now, revisit later.
- The old `t` vectors and the `VOXELL_KEY` binding can go once the switch is verified.

## Done so far (2026-10-17)

- e20117a test(room): the suite runs green again (seat refresh mock)
- 342728a fix(db): paystack webhook vectors, google-link index, whatsapp numbers hidden from
  signed-out search
- 891ac56, a4d8d31, 6229255 games: decks, dealer, gc on messages, deal endpoint
- 1802bcc ai: nemotron embeddings and lfm via OpenRouter, async vector sweeper
- all four plans finished 2026-10-17 (plans archived in wip-plans/, 1462 tests, build green).
  Nothing is deployed yet: see the ship runbook. Not yet checked in a real browser: a two-person
  video talk, the companion's learn tool against the live providers, and the free models' answers.
