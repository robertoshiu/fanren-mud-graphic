// 三界總覽的浮空島：每個板塊都有專屬設計，且引用的地標與地貌都存在。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../core/fanren-index.js';
import { ISLES } from '../gfx/map-isles.js';
import { MOTIF_NAMES, TERRAIN } from '../gfx/map-motifs.js';

test('每個板塊都有島嶼設計，沒有多餘或失效的項目', () => {
  const w = createWorld({});
  const zones = ['renjieOverview', 'lingjieOverview', 'xianjieOverview'].flatMap((k) => w.d.ui[k]().blocks.map((b) => b.id.replace(/^w-/, '')));
  assert.deepEqual(Object.keys(ISLES).sort(), zones.sort());
});

test('設計引用的地標與地貌都存在，同一界沒有兩座島相同', () => {
  const seen = new Set();
  for (const [id, [shape, main, a, b, second]] of Object.entries(ISLES)) {
    for (const m of [main, a, b]) assert.ok(MOTIF_NAMES.includes(m), `${id} ${m}`);
    assert.ok(TERRAIN[second], `${id} ${second}`);
    const key = `${id.split('-')[0]} ${shape} ${main}`;
    assert.ok(!seen.has(key), `${id} 與同界其他島相同`);
    seen.add(key);
  }
});
