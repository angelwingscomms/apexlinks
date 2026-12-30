# red

Global conventions live in `~/.agents/AGENTS.md`. This file holds only what is specific to this repo.

## Qdrant

- Multi-tenancy: single collection `x2live` (alias `C` in `qdrant.ts`); tenant-id on payload field `s`.
- Product and service listings have their own collections, `x2_product` and `x2_service` (`listings.ts`, `products.ts`, `services.ts`). They use the named vector `n` (nemotron, 2048-d) and are created on first use. The services listings in `x2live` (`s='v'`) are not read by the app anymore and need a copy before they show again.
- Point IDs MUST be a valid UUID or unsigned integer — never a string with letters/prefixes (`po_<id>` is rejected with 400 "not a valid point ID"). Derive a deterministic UUID from a business key (e.g. SHA-1 of `payout:<reg_id>`) so idempotency still holds.
- Collections run `strict_mode`: filtering on an unindexed payload key is rejected outright. Add the index in the same change that adds the filter, or the query silently returns nothing.
- `src/lib/server/qdrant.ts` reads swallow errors by default (`scroll`/`search`/`retrieve_one`), so an empty result cannot distinguish missing data from an outage. For profile eligibility use `get_user(env, id, true)` or `retrieve_one(env, id, false, true)` to throw on failed reads; TOD maps that failure to 503. Verify with `pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler --types @cloudflare/workers-types --lib ES2022 ws/src/tod_store.ts`. Writes (`upsert`/`remove`/`update_vectors`/`set_payload`) reject on failure since `surface_write_failures`; callers must handle that (`/api/send` turns it into a 503).
- Vectors are named (`V = 't'` in qdrant.ts) since `named_vector_migration`: a point may omit its vector entirely (`vector: {}`) at zero storage/index cost. Never write a bare unnamed array — Qdrant 400s "Not existing vector name" against this collection.
- The ChatHub conv index (convs on /app/chats) is a DERIVED CACHE written only at send/relay time — legacy `s='x'` matches and lost DO storage leave a genuinely-empty index despite real messages. Rebuild it with `node scripts/backfill-conv-index.mjs` (needs QDRANT_URL/QDRANT_KEY, `--dry-run` first). Unlike `qdrant.ts` reads, `hub_convs` now THROWS `ChatHubError` (`network`/`http_<status>`/`bad_shape`) instead of returning `[]` — loaders must surface that as an unavailable banner, never as "no conversations".

## Status values

- reg `st`: `r`=pending, `i`=paid.
- payout `st`: `r`=pending, `s`=success, `f`=failed, `p`=processing, `b`=blocked_self, `v`=reversed.

## Secrets

- `get_secret(v)` for the `SecretVal` abstraction lives in `$lib/server/qdrant`; `ws` has its own shared helper.

## Video calls (standing, 2026-10-11)

Implement now: `docs/mlvc-calls.md`. Low-bitrate talking-head WebRTC in `src/lib/call.ts` (AV1>VP9>H264, 540p24, adaptive bitrate). Do **not** vendor microsoft/MLVC. No SFU, no Worker encoder. The random talk (`Talk.svelte`, `/talk`, the homepage lobby) was removed 2026-10-31 (red9.me still has it); CallMesh now serves only DM and room calls.

## Like minds (2026-10-17)

- Read `docs/like-minds.md` first; plans `plan/lm_*.plan.json`; marketing `docs/marketing.md`.
- Models: `src/lib/server/or.ts` — `embed`/`embed_many` (nvidia/nemotron-3.5-embed-8b:free cut to 2048-d, named vector `n`) and `quick` (liquid/lfm-2.5-2.6b:free), secret `OPENROUTER`. Free tier: 20 req/min for the whole app.
- Writers never embed inline (profiles, rooms, listings, wants): they stamp `es` (vectors.ts `stale()`), so saving never fails when the model is down. `sweep()` embeds 8 per shelf in one request; it runs after a listing or want is saved, on a search cache miss, and from `/api/cron/vectors`. A new shelf needs a row in `SHELVES` and an `es` payload index.
- The sweeper filter names the types that have text: messages share `x2live` and carry no `em`, and once crowded profiles out.
- Account writes go through `set_user_fields`/`patch_user` (only the named keys). Never upsert or overwrite an existing user record.
- Pushing `~/i/red` master deploys both `x2-ws` and red's app (Cloudflare Workers Builds). Pushing this repo deploys nothing; deploy apexlinks by hand.
- Description cap `ABOUT_MAX` in `src/lib/limits.ts`; edited only through `DescriptionBox.svelte` (2160 ms debounce).
- apexlinks.org started as red (~/i/red) but has its own backend: Turso (`src/lib/server/turso.ts`), its own `apexlinks-ws` worker (`ws/`) and its own storage. Deploy the app only: `pnpm build && env -u CLOUDFLARE_API_TOKEN pnpm exec wrangler deploy` (worker `apexlinks-app`). Never build while tests run: they share `.svelte-kit` and the two halves of the site stop matching.

## Shops (2026-12-30)

- What it is for: a seller puts everything in one link, `apexlinks.org/@name`, and sends it to anyone. `/@name` is the shop (photo grid first), `ShopLink.svelte` copies it, `/new` asks for the shop's name on the first listing only. Buyers need no account: the WhatsApp button uses the number the seller put on a listing, never the one on their profile.
- The shell is the android app's: four tabs (find, list, chats, me) and a row of places, both in `src/lib/nav.ts`. No top bar on phones, no menu. Anything else goes at the foot of `/me`, and in the footer for signed-out visitors.
- Photos and chat files live in Workers KV (`src/lib/server/kv_bucket.ts`) because R2 is off on the account. Daily database backups went to R2 and are off until it is back.

## local QA

- `SQLITE_BUSY_RECOVERY` on a cold start came from adapter-cloudflare starting one emulator per concurrent first request; `svelte.config.js` now makes them share one. Never delete `.wrangler` state for this symptom. QA identities/origins live in `docs/tod-qa-context.md`.
