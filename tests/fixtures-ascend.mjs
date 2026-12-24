// 產生「天劫已過、只差輸入 breakthrough」的存檔，供瀏覽器測試驗證整條飛昇流程。
import { createPlayer, makeWorld } from './_helpers.mjs';

const w = makeWorld({ seed: 9 });
const { player: p } = await createPlayer(w, { id: 'ascendme', name: '飛昇測試', origin: '2' });
w.d.fanren.setLevel(p, 2026);
p.fanren.lingjie.maliangSlain = true;
p.moveTo(w.room('w-lingjie-mojie/feisheng-immortal-dais'));
p.trialPassed = w.d.cultivate.breakthroughStatus(p).next.id;
p.breakthroughFails = 3; // 第四次必成
p.fullHeal();
process.stdout.write(JSON.stringify(p.toJSON()));
