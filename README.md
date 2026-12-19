<p align="center">
  <img src="./assets/aiku-logo-banner.jpg" alt="Aiku Player" width="100%">
</p>

# Aiku Player

A fast, zero-build, mobile-first web media player for direct HTTP(S) video/audio URLs, HLS streams (`.m3u8`), and local files — powered by an automatic **FFmpeg WebAssembly** pipeline, **MKV byte-range audio streaming**, multi-format subtitles, and a clean matte-dark UI.

Nothing is uploaded or stored. Media plays directly in your browser with a lightweight Vercel Edge `/api/proxy` fallback for CORS, `Range` requests, and HLS playlists.

---

## Features

- **Direct & Local Playback**: Plays browser-supported MP4, WebM, MOV, MP3, M4A, AAC, FLAC, OGG, WAV, and local device files without uploading.
- **HLS Streaming**: Built-in `hls.js` support with quality selection, alternate audio tracks, subtitle tracks, and automatic proxy fallback for relative `.m3u8` URIs.
- **Automatic FFmpeg WebAssembly**:
  - Loads `@ffmpeg/ffmpeg@0.12.15` and `@ffmpeg/core@0.12.10` automatically on media start (all 7 assets fetched in parallel).
  - Persists engine assets in the browser **Cache API** (`aiku-ffmpeg-v1`) so repeat visits avoid re-downloading.
  - Auto-detects embedded audio/subtitle tracks and repairs unsupported codecs/containers in the browser (up to `1.2 GB` for full conversion).
- **Large MKV Byte-Range Audio Streaming**:
  - Streams unsupported audio tracks (such as **EAC3 / DDP 5.1**, **AC3**, **DTS**, **TrueHD**) from multi-GB MKVs using HTTP `Range` requests and an EBML `SeekHead`/`Cues` parser + MediaSource (`SourceBuffer`) without downloading the entire file.
  - Reads exact Cluster `0xE7` timestamps directly in JavaScript to eliminate per-chunk `ffprobe` overhead.
  - Fetches a small `3.5s` (≤ `2.5 MB`) startup/post-seek slice, ramps background lookahead to `10s`, overlaps chunk `k+1` download during chunk `k` transcoding, and uses `-c:a copy` for stereo AAC tracks.
- **Subtitles & Audio Sync**:
  - Supports **WebVTT**, **SRT**, **ASS/SSA**, **MicroDVD (`.sub`)**, UTF-16 BOM decoding, HLS captions, embedded MKV text subtitle extraction, and external URL/file loading.
  - External audio file/URL sync alongside native and FFmpeg-extracted tracks.
- **Stream Details, Actions & External Players**:
  - Fast `HEAD` / `Range: bytes=0-1` metadata probe for immediate filename (`Content-Disposition`) and file size display.
  - One-tap **Download**, **Copy Link**, **Copy player link**, and **Share** (`navigator.share` with clipboard fallback).
  - Launch remote streams directly in **VLC** (Android intent / `vlc://`), **MX Player** (Android intent / `mxplayer://`), or **nPlayer** (`nplayer-`).
- **Mobile & Desktop Controls**:
  - Edge-to-edge mobile player layout, pinch-to-zoom & clamped pan, double-tap seek (`±10s`) and fullscreen, lock controls, cinema mode, playback speed (`0.75×`–`2×`), Picture-in-Picture, chapters, and `localStorage` resume position.
  - Clean matte-dark interface with zero neon glow clutter.

---

## Project Structure

```text
aiku-stream/
├── index.html            # Frontend UI, player controls, subtitles, FFmpeg WASM & MKV range engine
├── api/
│   └── proxy.js          # Vercel Edge proxy (CORS, Range forwarding, redirects, M3U8 rewriter)
├── assets/
│   ├── logo.svg          # Scalable square app icon (favicon & PWA icon)
│   ├── logo-wordmark.svg # Horizontal vector lockup
│   ├── aiku-logo-icon.jpg
│   └── aiku-logo-banner.jpg
├── dev-server.mjs        # Zero-dependency local Node server + /api/proxy adapter
├── manifest.webmanifest  # PWA manifest
├── package.json          # Convenience scripts (`npm run dev` / `npm start`)
├── vercel.json           # Clean URLs and cross-origin headers
└── LICENSE               # MIT License
```

---

## Local Development

Requires **Node.js 18+**. No `npm install` is needed.

```bash
git clone https://github.com/aikudev/aiku-stream.git
cd aiku-stream
node dev-server.mjs
# or
npm run dev
```

Open `http://localhost:8787` in your browser, or pass a stream URL directly:

```text
http://localhost:8787/?url=https%3A%2F%2Fexample.com%2Fvideo.mp4
```

You can override the port or bind address with `PORT` and `HOST`:

```bash
PORT=3000 HOST=127.0.0.1 node dev-server.mjs
```

---

## Deploy to Vercel

1. Push this repository to GitHub and import it into **Vercel**.
2. Keep the root structure (`index.html`, `api/proxy.js`, `assets/`, `manifest.webmanifest`, `vercel.json`).
3. Leave **Build Command** and **Output Directory** empty — no build step is required.

---

## URL Query Parameters

| Parameter | Description |
| --- | --- |
| `url` | Direct HTTP(S) media or `.m3u8` URL. Dropbox share links and Google Drive file URLs are automatically normalized to direct download links. |
| `sub` | Optional external subtitle URL (`.vtt`, `.srt`, `.ass`, `.ssa`, `.sub`). |
| `subLabel` | Optional display label for the `sub` track. |
| `subLang` | Fallback label/language code if `subLabel` is omitted. |

Example:

```text
/?url=VIDEO_URL&sub=SUBTITLE_URL&subLabel=English
```

---

## Controls & Shortcuts

| Key | Action |
| --- | --- |
| `Space` / `K` | Play / Pause |
| `←` / `→` | Seek `-5s` / `+5s` |
| `J` / `L` | Seek `-10s` / `+10s` |
| `↑` / `↓` | Volume `+10%` / `-10%` |
| `M` | Mute / Unmute |
| `F` | Toggle Fullscreen |
| `Esc` | Close active overlay panel |

On touch devices: single-tap wakes/toggles controls, double-tap left/right seeks `±10s`, double-tap center toggles fullscreen, and two-finger pinch zooms (`1×`–`3×`) with clamped drag panning.

---

## How Fast Audio Loading Works

```text
t = 0 ms
 ├─ ensureFFmpeg()            ──► 7 assets in 1 Promise.all (Cache API first)
 ├─ fetchRemoteMeta(url)      ──► HEAD / Range: bytes=0-1 (name, size, needsProxy)
 └─ readSourceRange(0..256KB) ──► parseMkvRangeIndex() ──► prefetch 3.5s audio slice
                                                                │
When FFmpeg is ready ───────────────────────────────────────────▼
 └─ ffprobe tiny header ──► feed prefetched slice into ffmpeg.exec (no per-chunk ffprobe)
                            ──► append fMP4 to MSE SourceBuffer + syncExternalAudio(true)
                            ──► overlap downloading chunk k+1 while transcoding chunk k
```

---

## Compatibility & Security Notes

- **Bitmap subtitles (`PGS`, `VobSub`, `DVB`)** cannot be converted to WebVTT text.
- **Full-file FFmpeg conversion** is capped at `1.2 GB` in browser memory; very large non-MKV or unindexed files without `Cues` cannot be range-streamed.
- **DRM / auth / live protocols**: Does not support native RTSP/RTMP playback, DRM-protected streams, or authenticated sessions requiring cookies/custom headers.
- **Proxy safety**: `api/proxy.js` only allows public HTTP(S) URLs, validates up to 5 redirect hops, and blocks private/loopback/link-local hosts. If deploying as a public high-traffic service, consider adding an allowlist, authentication, or rate limiting.

---

## License

[MIT](./LICENSE) © 2026 aikudev
