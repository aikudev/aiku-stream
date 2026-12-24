import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import proxyHandler from './api/proxy.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://localhost:${PORT}`);

    if (urlObj.pathname === '/api/proxy') {
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(', ') : String(v));
      }
      const ac = new AbortController();
      res.on('close', () => {
        if (!res.writableFinished) ac.abort();
      });

      const webReq = new Request(urlObj.toString(), {
        method: req.method,
        headers,
        signal: ac.signal,
      });
      const webRes = await proxyHandler(webReq);

      const outHeaders = {};
      webRes.headers.forEach((v, k) => {
        if (k.toLowerCase() !== 'transfer-encoding') outHeaders[k] = v;
      });
      res.writeHead(webRes.status, outHeaders);

      if (req.method === 'HEAD' || !webRes.body) {
        res.end();
        return;
      }

      const nodeStream = Readable.fromWeb(webRes.body);
      res.on('close', () => {
        if (!res.writableFinished) {
          try { nodeStream.destroy(); } catch {}
        }
      });
      nodeStream.on('error', () => {
        if (!res.writableEnded) res.end();
      });
      nodeStream.pipe(res);
      return;
    }

    let relPath;
    try {
      relPath = decodeURIComponent(urlObj.pathname);
    } catch {
      res.writeHead(400);
      res.end('Bad request');
      return;
    }
    if (relPath === '/') relPath = '/index.html';

    const filePath = path.resolve(ROOT, '.' + relPath);
    if (!filePath.startsWith(ROOT + path.sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const stat = await fs.stat(filePath);
    if (stat.isDirectory()) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    });
    res.end(data);
  } catch (err) {
    if (err?.code === 'ENOENT') {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    if (!res.headersSent) {
      res.writeHead(500);
      res.end(String(err?.message || 'Internal error'));
    } else if (!res.writableEnded) {
      res.end();
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Aiku Player running at http://localhost:${PORT}`);
});
