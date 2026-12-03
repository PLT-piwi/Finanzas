import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createSync } from '../electron/syncServer.mjs';
import { mergeData, sameData } from '../src/utils/sync.js';

const tx = (id, amount, updatedAt) => ({ id, amount, updatedAt });
const data = (transactions, deleted = []) => ({ transactions, goals: [], deleted });

test('combina equipos: gana el cambio más nuevo y los borrados no reaparecen', () => {
  const pc = data([tx('1', 100, 5), tx('2', 200)]);
  const phone = data([tx('1', 150, 9), tx('3', 300)], ['2']);
  const merged = mergeData(pc, phone);
  assert.deepEqual(merged.transactions, [tx('3', 300), tx('1', 150, 9)]);
  assert.ok(sameData(merged, mergeData(phone, pc)));
});

test('el servidor exige el código, valida los datos y no entrega archivos ajenos', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'finanzas-'));
  const distDir = path.join(dir, 'dist');
  fs.mkdirSync(distDir);
  fs.writeFileSync(path.join(distDir, 'index.html'), 'app');
  fs.writeFileSync(path.join(dir, 'secreto.txt'), 'no');
  const sync = createSync({ file: path.join(dir, 'sync.json'), distDir, port: 0 });
  t.after(() => {
    sync.disable();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  assert.equal(sync.push(data([tx('1', 100)])), null); // desactivado
  const { code } = await sync.enable();
  sync.push(data([tx('1', 100)]));
  const port = sync.info().urls[0]?.split(':').pop();
  if (!port) return t.skip('sin red');
  const base = `http://127.0.0.1:${port}`;
  const post = (token, body) => fetch(`${base}/sync`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body });

  assert.equal((await post('malo', '{}')).status, 401);
  assert.equal((await post(code, '{"transactions":5}')).status, 400);
  const merged = await (await post(code, JSON.stringify(data([tx('2', 200)])))).json();
  assert.deepEqual(merged.transactions.map((r) => r.id), ['2', '1']);
  assert.equal(await (await fetch(base)).text(), 'app');
  assert.equal((await fetch(`${base}/..%2Fsecreto.txt`)).status, 404);
});
