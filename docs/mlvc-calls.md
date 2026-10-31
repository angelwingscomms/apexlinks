> Update 2026-10-31: the random talk (`Talk.svelte`) was removed. CallMesh still carries DM and room calls with these settings.

# x2 video calls — implement now

Ed 2026-10-11: ship this immediately. Standing order for Claude in `~/i/red` (live name red / worker y2). Product goal is Microsoft MLVC's: talking-head video that stays watchable on a bad Nigerian uplink. Do **not** vendor [microsoft/MLVC](https://github.com/microsoft/MLVC).

## Forbidden (not the best way)

- Do not clone, convert, or run MLVC (Python, ONNX, CoreML, QNN, C++ `msrtc_rans`). No browser payload type, no WebCodecs codec string, no WASM release. Weights 18.3M / 5.4M. Hybrid CPU entropy + NPU. Fixed YUV420 8-bit graphs. Cloudflare Workers cannot encode it.
- Do not add an SFU, Cloudflare Calls, a transcode Worker, a Lightning sidecar, or `onnxruntime-web` inference for video. Mesh stays P2P.
- Do not change ws signal routing (`ws/src/hub.ts` `type: 'signal'`). Offers stay SDP.
- Do not add UI chrome, a "HD" toggle, or copy that says "MLVC" / "AI codec".
- Do not touch TOD, auth, Qdrant, R2, or pending `plan/tod*.plan.json` work.

## Do this (best way that ships today)

One owner: `src/lib/call.ts`. Callers stay dumb:

- `src/lib/components/ChatThread.svelte` (1:1 DM)
- `src/routes/~[handle]/+page.svelte` (room mesh)
- `src/lib/components/Talk.svelte` (the homepage; video since 2026-10-17, camera remembered, stranger veiled until tapped)

All three already construct `CallMesh` and fetch TURN from `POST /api/turn`. Keep that.

### 1. Capture

In `open(video)` and `setVideo(true)`, when video is requested, use:

```ts
{ width: { ideal: 960, max: 960 }, height: { ideal: 540, max: 540 }, frameRate: { ideal: 24, max: 24 }, facingMode: 'user' }
```

Audio unconstrained. After a track exists: `track.contentHint = 'motion'`. Keep the existing mic-only fallback + `VIDEO_FALLBACK`.

### 2. Codec preference

After every `addTrack` / `addTransceiver` (in `pc()` and `setVideo`), for each video transceiver:

```
AV1 (including profile/profile-id variants) > VP9 > H264 > everything else
```

Use `RTCRtpReceiver.getCapabilities('video')` + `transceiver.setCodecPreferences(ordered)`. If the API throws or is missing, ignore. Never drop H264 from the list — Safari / old Android still need it.

Do not munge SDP by hand.

### 3. Bitrate

After `setLocalDescription` of every offer/answer, and after `setVideo` renegotiation, for each video `RTCRtpSender`:

| situation              | maxBitrate                                   | scaleResolutionDownBy | maxFramerate |
| ---------------------- | -------------------------------------------- | --------------------- | ------------ |
| 1:1 (`pcs.size === 1`) | 400_000                                      | 1                     | 24           |
| room, n remote peers   | `Math.max(120_000, Math.floor(400_000 / n))` | n >= 3 ? 2 : 1        | 24           |

`sender.getParameters()`, patch `encodings[0]`, `setParameters`. If `encodings` is empty, skip (browser will fill after the first packet — retry once on `onnegotiationneeded` or next stats tick).

### 4. Adapt

One `setInterval` 2000 ms while `active`, cleared in `hangup`. Per video sender, `pc.getStats()`:

- down (360p-ish): `scaleResolutionDownBy = 2`, `maxBitrate = 150_000` if `availableOutgoingBitrate < 250_000` **or** `packetsLost` delta / packets delta > 0.05
- up (back to the table in §3): only after 6 s healthy (`availableOutgoingBitrate > 500_000` and loss < 0.02)

Never adapt audio. Never throw out of the timer.

### 5. Tests

Extend `src/lib/__tests__/call.test.ts` only. Fake `RTCPeerConnection` already injected via `makePC`. Cover: video `getUserMedia` constraints, codec order when capabilities exist, 1:1 bitrate 400 kbps, room of 3 scales bitrate down, hangup clears the stats timer. Do not add e2e.

## Done when

- `pnpm exec vitest run src/lib/__tests__/call.test.ts` passes
- `pnpm check` clean on the files you touched
- DM video call still uses the same `signal` / TURN path
- no new dependency, no new Worker, no MLVC binary

## Later (not this task)

Real MLVC only if Microsoft ships WebCodecs/WASM or x2 grows a native client. Insertable streams + a custom payload is a new product, not a patch.
