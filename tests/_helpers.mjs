// tests/_helpers.mjs — 測試共用：以純血三界入口建立世界、開 Session、建立角色（無密碼 MemoryStorage）。
import { createWorld } from '../core/three-realms-index.js';
import { Session } from '../core/session.js';
import { MemoryStorage } from '../core/storage-memory.js';

export function makeWorld({ seed = 11, passwordless = true } = {}) {
  return createWorld({ storage: new MemoryStorage({ passwordless }), seed, logger: () => {} });
}

export function newConn(out = []) {
  return {
    cols: 100, kind: 'test',
    send: (t) => out.push(String(t)),
    data: () => {}, echo: () => {}, prompt: () => {}, close: () => {},
  };
}

export function startSession(world, out = []) {
  const conn = newConn(out);
  const s = new Session(world, conn);
  s.start();
  return { s, out };
}

// 走完開角流程到 origin 選單（尚未選出身／匯入）。
export async function enterOriginPrompt(world, { id = 'testaa', name = '韓跑跑', passwordless = true } = {}) {
  const { s, out } = startSession(world);
  const lines = [id, 'y'];
  if (!passwordless) lines.push('pass123', 'pass123');
  lines.push(name, '1', 'r', 'y');
  for (const l of lines) await s.input(l);
  return { s, out };
}

// 直接建立角色（origin: 1 人界凡人 L1／2 靈界化神 L987／3 靈界本土 L1／4 仙界真仙 L2027）。
export async function createPlayer(world, { id = 'testaa', name = '韓跑跑', origin = '1', passwordless = true } = {}) {
  const { s, out } = await enterOriginPrompt(world, { id, name, passwordless });
  await s.input(String(origin));
  return { s, out, player: s.player };
}
