<p align="center">
  <img src="./assets/readme-hero.svg" alt="Aiku Stream" width="100%">
</p>

<p align="center">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-e51919?style=flat-square&labelColor=141417"></a>
  <img alt="Zero Build" src="https://img.shields.io/badge/build-none%20required-f4f4f5?style=flat-square&labelColor=141417">
  <img alt="FFmpeg WASM" src="https://img.shields.io/badge/FFmpeg-WASM%200.12-e51919?style=flat-square&labelColor=141417">
  <img alt="Node 18+" src="https://img.shields.io/badge/node-%3E%3D18-d4d4d8?style=flat-square&labelColor=141417">
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Faikudev%2Faiku-stream"><img alt="Deploy with Vercel" src="https://img.shields.io/badge/deploy-Vercel-f4f4f5?style=flat-square&labelColor=141417&logo=vercel&logoColor=white"></a>
</p>

<p align="center">
  <strong>Zero-build, mobile-first dark web media player with automatic FFmpeg WebAssembly, MKV byte-range audio streaming, subtitles, and external player handoff.</strong>
</p>

<p align="center">
  <a href="#features">Features</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick Start</a> &nbsp;·&nbsp;
  <a href="#deploy-to-vercel">Deploy</a> &nbsp;·&nbsp;
  <a href="#url-parameters">Parameters</a> &nbsp;·&nbsp;
  <a href="#controls--shortcuts">Shortcuts</a>
</p>

<p align="center">
  <img src="./assets/readme-divider.svg" alt="" width="100%">
</p>

## Features

Nothing is uploaded or stored — media plays directly in the browser, with a lightweight Vercel Edge `/api/proxy` fallback for CORS, `Range` forwarding, and HLS playlist rewriting.

| Area | Capabilities |
| :--- | :--- |
| **Playback** | Direct HTTP(S) MP4, WebM, MOV, MP3, M4A, AAC, FLAC, OGG, WAV, local device files, and `.m3u8` HLS via `hls.js` with quality, audio, and caption switching. |
| **FFmpeg WASM** | Loads `@ffmpeg/ffmpeg@0.12.15` & `@ffmpeg/core@0.12.10` automatically on media start (7 assets in parallel), caches them in **Cache API** (`aiku-ffmpeg-v1`), and auto-repairs unsupported codecs/containers (up to `1.2 GB` full conversion). |
| **MKV Range Audio** | Streams unsupported audio (**EAC3 / DDP 5.1**, **AC3**, **DTS**, **TrueHD**) from multi-GB MKVs over HTTP `Range` requests via EBML `SeekHead`/`Cues` + MSE `SourceBuffer` — no full-file download. |
| **Subtitles & Sync** | Supports **WebVTT**, **SRT**, **ASS/SSA**, **MicroDVD (`.sub`)**, UTF-16 BOM decoding, embedded MKV text subtitle extraction, HLS captions, and external audio file/URL sync. |
| **Actions & Details** | Fast `HEAD` / `Range: bytes=0-1` probe for instant filename (`Content-Disposition`) and file size display, **Download**, **Copy Link**, **Copy player link**, and **Share** (`navigator.share` + clipboard fallback). |
| **External Players** | One-tap launch of remote streams in **VLC** (Android intent / `vlc://`), **MX Player** (Android intent / `mxplayer://`), and **nPlayer** (`nplayer-`). |
| **UI & Gestures** | Matte-dark edge-to-edge mobile layout, double-tap seek (`±10s`) / fullscreen, pinch-to-zoom (`1×`–`3×`) & clamped pan, control lock, cinema mode, speed (`0.75×`–`2×`), PiP, chapters, and `localStorage` resume position. |

<p align="center">
  <img src="./assets/readme-divider.svg" alt="" width="100%">
</p>

## Architecture

<p align="center">
  <img src="./assets/readme-pipeline.svg" alt="Aiku Stream Parallel Audio Loading Pipeline" width="100%">
</p>

<details>
<summary><strong>How the fast audio pipeline reduces startup delay</strong></summary>

1. **Parallel engine boot (`ensureFFmpeg`)** — Downloads all 7 FFmpeg JS/WASM assets in a single `Promise.all` (instead of waiting for JS wrappers before fetching `.wasm`) and persists them in `caches.open('aiku-ffmpeg-v1')` for instant repeat visits.
2. **Parallel pure-JS probing (`autoLoadFFmpegAndTracks`)** — Fetches the first `256 KB` header (`bytes=0-262143`), parses MKV `SeekHead`/`Cues`, and prefetches the first **`3.5s` (≤ `2.5 MB`)** audio slice simultaneously while FFmpeg compiles.
3. **Zero per-chunk `ffprobe`** — Reads exact MKV Cluster `0xE7` (`Timestamp`) integers directly in JavaScript (skipping `0xBF` CRC-32 elements), avoiding an extra `ffprobe` WASM invocation on every slice.
4. **Fast encode & double-buffer** — Uses `-c:a copy` for stereo AAC, encodes other codecs to stereo AAC `128k` with `-probesize 131072 -analyzeduration 200000`, ramps lookahead chunks to `10s`, and overlaps downloading chunk `k+1` while transcoding chunk `k`.
5. **Resume-aware targeting** — Reads saved `localStorage` resume timestamps early so resuming mid-movie skips prefetching `0:00`.

</details>

<p align="center">
  <img src="./assets/readme-divider.svg" alt="" width="100%">
</p>

## Quick Start

Requires **Node.js 18+**. No `npm install` needed.

```bash
git clone https://github.com/aikudev/aiku-stream.git
cd aiku-stream
node dev-server.mjs
# or
npm run dev
```

Open `http://localhost:8787`, or launch a stream directly:

```text
http://localhost:8787/?url=https%3A%2F%2Fexample.com%2Fvideo.mp4
```

Override port or bind address with `PORT` and `HOST`:

```bash
PORT=3000 HOST=127.0.0.1 node dev-server.mjs
```

## Deploy to Vercel

<p>
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Faikudev%2Faiku-stream">
    <img src="https://vercel.com/button" alt="Deploy with Vercel">
  </a>
</p>

1. Import this repository into **Vercel**.
2. Keep the root layout (`index.html`, `api/proxy.js`, `assets/`, `manifest.webmanifest`, `vercel.json`).
3. Leave **Build Command** and **Output Directory** empty — zero build step required.

## URL Parameters

| Parameter | Description |
| :--- | :--- |
| `url` | Direct HTTP(S) media or `.m3u8` URL. Dropbox share links and Google Drive file URLs are normalized automatically. |
| `sub` | Optional external subtitle URL (`.vtt`, `.srt`, `.ass`, `.ssa`, `.sub`). |
| `subLabel` | Optional display label for the `sub` track. |
| `subLang` | Fallback label/language code if `subLabel` is omitted. |

```text
/?url=VIDEO_URL&sub=SUBTITLE_URL&subLabel=English
```

## Controls & Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` / `K` | Play / Pause |
| `←` / `→` | Seek `-5s` / `+5s` |
| `J` / `L` | Seek `-10s` / `+10s` |
| `↑` / `↓` | Volume `+10%` / `-10%` |
| `M` | Mute / Unmute |
| `F` | Toggle Fullscreen |
| `Esc` | Close active overlay panel |

**Touch:** Single-tap wakes or toggles controls, double-tap left/right seeks `±10s`, double-tap center toggles fullscreen, and two-finger pinch zooms (`1×`–`3×`) with clamped drag panning.

## Project Structure

```text
aiku-stream/
├── index.html             # UI, player controls, subtitles, FFmpeg WASM & MKV range engine
├── api/
│   └── proxy.js           # Vercel Edge proxy (CORS, Range forwarding, redirects, M3U8 rewriter)
├── assets/
│   ├── logo.svg           # Scalable square icon (favicon & PWA icon)
│   ├── logo-wordmark.svg  # Horizontal vector lockup
│   ├── readme-hero.svg    # Animated README banner
│   ├── readme-pipeline.svg# Animated audio pipeline diagram
│   ├── readme-divider.svg # Animated hairline divider
│   ├── aiku-logo-icon.jpg
│   └── aiku-logo-banner.jpg
├── dev-server.mjs         # Zero-dependency local Node server + /api/proxy adapter
├── manifest.webmanifest   # PWA manifest
├── package.json           # Convenience scripts (`npm run dev` / `npm start`)
├── vercel.json            # Clean URLs and cross-origin headers
└── LICENSE                # MIT License
```

## Brand Assets

| Icon | Banner |
| :---: | :---: |
| <img src="./assets/aiku-logo-icon.jpg" alt="Aiku Stream Icon" width="120"> | <img src="./assets/aiku-logo-banner.jpg" alt="Aiku Stream Banner" width="320"> |

Vector files: [`assets/logo.svg`](./assets/logo.svg) · [`assets/logo-wordmark.svg`](./assets/logo-wordmark.svg)

## Compatibility & Security Notes

- **Bitmap subtitles (`PGS`, `VobSub`, `DVB`)** cannot be converted to WebVTT text.
- **Full-file FFmpeg conversion** is capped at `1.2 GB` in browser memory; very large non-MKV or unindexed files without `Cues` cannot be range-streamed.
- **DRM / auth / live protocols:** Native RTSP/RTMP playback, DRM streams, and authenticated sessions requiring cookies or custom headers are not supported.
- **Proxy hardening:** `api/proxy.js` accepts only public HTTP(S) URLs, validates up to 5 redirect hops, and blocks private/loopback/link-local hosts. Add an allowlist, authentication, or rate limiting if operating a public high-traffic instance.

<p align="center">
  <img src="./assets/readme-divider.svg" alt="" width="100%">
</p>

<p align="center">
  <a href="./LICENSE">MIT License</a> · © 2026 aikudev
</p>
