# truth or dare QA context

date: 2026-10-09. substep: `answer_review.race_proof.qa_pair_setup`.

## qa setup

reused the existing `pnpm dev:all` process21208, Vite21270 and local ws workerd21403. App port7227 and worker port8787 were already listening; no second server was started. Headless Chrome9223 was reused via agent-browser pinned sessions.

| context     | origin                  | QA uid                                 | username         |
| ----------- | ----------------------- | -------------------------------------- | ---------------- |
| `tod-qa-a`  | `http://localhost:7227` | `7471722f-126e-4147-8eda-09209165e976` | `todqa_a_a3467f` |
| `tod-qa-b`  | `http://[::1]:7227`     | `0bff725a-0072-420e-8867-b91e9353810f` | `todqa_b_a3467f` |
| `tod-qa-a2` | `http://localhost:7227` | `7471722f-126e-4147-8eda-09209165e976` | `todqa_a_a3467f` |

these are two auth/storage origins within the same headless browser, not two separate Chrome browser contexts. The localhost and IPv6 host names isolate host-only session/device cookies and local storage. `tod-qa-a2` deliberately shares a's origin/session and is the additional same-user tab. Authenticated `/api/wstoken` independently returned the two distinct uids, and the same a uid in a2; `/api/profile` returned the matching usernames for a/b, all with200. No cookies or signed tokens were printed or committed.

accounts were created using the existing `/login` create-account UI, which submits `/api/auth/register` and runs the existing `sign_in` owner. Their emails use `example.invalid`; these are synthetic QA profiles, not real users. Normal post-registration navigation reached `/find`. No profile contents of existing users were changed, no external person was contacted, and no match search was initiated.

## local routing

- app: `http://localhost:7227` and `http://[::1]:7227`; Vite listens on IPv6 loopback, so `127.0.0.1:7227` is not the chosen second origin.
- worker: `http://localhost:8787`; both authenticated token responses contain `ws://localhost:8787/ws`.
- dev app hooks route fallback service calls to localhost8787; game requests stayed on the local worker.
- websocket handshakes returned101 in `.dev-logs/tod-server.log` and both pages showed peer online.
- existing `WS_ORIGIN` already resolves locally; no environment/configuration override was necessary and no `.env` was edited in this substep.

## invitation and acceptance smoke

1. a opened `/@chat/todqa_b_a3467f?tod`; b opened `/@chat/todqa_a_a3467f?tod`. Both initially showed an unselected18+ disclosure and no game; game composer disabled.
2. a explicitly checked the adult/mixed disclosure and clicked invite. a and a2 showed withdrawal; b showed invitation with unselected disclosure and disabled accept.
3. b explicitly checked disclosure and clicked accept. b showed `make your choice`, truth/dare controls and an optional model-load button. No model download was requested.
4. Authorized `/api/tod/<peer>` reads in a, b and a2 all returned200 with identical game `cb07dc0e-8505-450c-a7df-64140c750a4a`, revision1, phase`c`, scores9/9 and sorted participant ids. No truth/dare was drawn and no answer was submitted.

The QA game is intentionally left at choice, ready for the next review substep. This smoke verifies environment/auth/invitation/acceptance setup, not scoring, race handling, full realtime reliability, model inference or deployment.

## reuse and restoration

keep `--session <context> --pin-tab` on every headless call; new `tab new` may leave a session pinned to its original blank target, so explicitly `open` the intended URL before taking fresh snapshots. Refer to fresh button/checkbox refs; labels in this UI are `accept` and `make your choice`, not `accept invitation` or `18 to win`.

private credentials and sanitized identity/smoke metadata are stored outside the repo at `/home/ed/.local/state/red-tod-qa/credentials.json` (mode0600, parent0700). Do not print, commit or pass credential values in tool output. If a cookie expires, open `/login` on that context's assigned origin and sign in through `/api/auth/login`/the existing login UI using this private record. Check resulting uid before any mutation. Never re-register an unrelated email; registration can reset its password.

Before restarting, inspect `.dev-logs/tod-server.log`, `pgrep -af 'dev-all|vite|wrangler dev'` and listening ports. Reuse a healthy server. If a restart becomes necessary, gracefully stop only the identified local dev-all process and its children; start exactly one `WS_ORIGIN=ws://localhost:8787 pnpm dev:all` from `/home/ed/i/red`, redirecting output to `.dev-logs/tod-server.log`. This is a process-only override; normal restart without it restores the file's value. Do not delete `.wrangler` storage, overwrite `.env`, stop other projects or clear other browser cookies. Retain synthetic accounts/game for subsequent substeps.

## observed setup issue

The first concurrent cold page loads produced `MiniflareCoreError [ERR_RUNTIME_FAILURE]` with `SQLITE_BUSY_RECOVERY`. A sequential localhost `/login` warmup returned200 and reopening the pages worked; no code change, restart or data reset was required. Later sessions should warm up one app origin before opening the other. This observation does not establish the underlying lock cause. Cloudflare describes local persistence and custom proxy paths in its [Wrangler API documentation](https://developers.cloudflare.com/workers/wrangler/api/); do not infer that deleting stored data is required.

Two waits for assumed UI strings timed out after25000ms; fresh snapshots confirmed the actual invitation/choice UI and authoritative GET reads established the successful state. These were selector mistakes, not failed acceptance. Future waits must use observed snapshot labels or a state predicate.

## completion gate

`plan tod answer_review.race_proof.qa_pair_setup` passed: this report's qa setup section exists and the production build completed successfully. Existing Svelte/bundle warnings were reported; no new check suite was run. No unit/integration test suite, media operation, model evaluation or later plan substep was run.
