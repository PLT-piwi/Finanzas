// Servidor de la red local: entrega la app al teléfono y guarda la copia compartida.
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { mergeData, sameData } from '../src/utils/sync.js';

const MAX_BODY = 5_000_000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ico': 'image/x-icon' };

const isValid = (d) =>
  !!d &&
  ['transactions', 'goals'].every((k) => Array.isArray(d[k]) && d[k].every((r) => typeof r?.id === 'string')) &&
  Array.isArray(d.deleted);

export function createSync({ file, distDir, port = 47615, onChange = () => {} }) {
  let state = { enabled: false, code: randomBytes(5).toString('hex'), data: { transactions: [], goals: [], deleted: [] } };
  try {
    state = { ...state, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
  } catch {
    // Sin copia previa (o dañada): los equipos la vuelven a llenar al sincronizar
  }
  let server = null;

  const save = () => {
    fs.writeFileSync(`${file}.tmp`, JSON.stringify(state));
    fs.renameSync(`${file}.tmp`, file);
  };

  const apply = (data) => {
    const merged = mergeData(state.data, data);
    const changed = !sameData(merged, state.data);
    if (changed) {
      state.data = merged;
      save();
    }
    return { merged, changed };
  };

  const reply = (res, status, body, type = 'application/json') => {
    res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(body);
  };

  const handle = (req, res) => {
    if (req.url === '/sync' && req.method === 'GET') return reply(res, 200, '{"app":"mis-finanzas"}');
    if (req.url === '/sync' && req.method === 'POST') {
      if (req.headers.authorization !== `Bearer ${state.code}`) return reply(res, 401, '{}');
      const chunks = [];
      let size = 0;
      req.on('data', (chunk) => {
        size += chunk.length;
        if (size > MAX_BODY) req.destroy();
        else chunks.push(chunk);
      });
      req.on('end', () => {
        let data;
        try {
          data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        } catch {
          return reply(res, 400, '{}');
        }
        if (!isValid(data)) return reply(res, 400, '{}');
        try {
          const { merged, changed } = apply(data);
          reply(res, 200, JSON.stringify(merged));
          if (changed) onChange();
        } catch (e) {
          console.warn('No se pudo guardar la sincronización:', e);
          reply(res, 500, '{}');
        }
      });
      return;
    }
    try {
      const name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const target = path.join(distDir, name === '/' ? 'index.html' : name);
      if (req.method !== 'GET' || !target.startsWith(path.join(distDir, path.sep))) return reply(res, 404, '');
      reply(res, 200, fs.readFileSync(target), TYPES[path.extname(target)] || 'application/octet-stream');
    } catch {
      reply(res, 404, '');
    }
  };

  const start = () =>
    new Promise((resolve, reject) => {
      if (server) return resolve();
      const next = http.createServer(handle);
      next.once('error', reject);
      next.listen(port, '0.0.0.0', () => {
        server = next;
        resolve();
      });
    });

  const info = () => ({
    enabled: state.enabled,
    code: state.code,
    urls: Object.values(os.networkInterfaces())
      .flat()
      .filter((n) => n.family === 'IPv4' && !n.internal)
      .map((n) => `http://${n.address}:${server?.address().port ?? port}`),
  });

  return {
    info,
    resume: async () => {
      if (state.enabled) await start();
    },
    enable: async () => {
      await start();
      state.enabled = true;
      save();
      return info();
    },
    disable: () => {
      server?.close();
      server?.closeAllConnections();
      server = null;
      state.enabled = false;
      save();
      return info();
    },
    push: (data) => (state.enabled && isValid(data) ? apply(data).merged : null),
  };
}
