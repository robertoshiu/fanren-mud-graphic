// 戰鬥文字分層：重要的逐行顯示；普通攻防每回合收成一行，可點開；「純文字」或關閉合併時逐行顯示全部。
import { el } from './util.js';

const STRIP = /\{\/?[A-Z]+(?:=[^}]*)?\}/g;

export function createFightLog({ client, settings, out }) {
  let held = [];
  let round = 0;
  let timer = 0;
  const count = { hit: 0, dealt: 0, taken: 0, hurt: 0, miss: 0 };
  const merging = () => settings.get('merge') && settings.level !== 'text';

  function flush() {
    clearTimeout(timer);
    timer = 0;
    if (!held.length) return;
    round++;
    const lines = held.map((x) => x.replace(STRIP, '').trim()).filter(Boolean);
    held = [];
    const bits = [];
    if (count.hit) bits.push(`命中 ${count.hit} 次，共 ${count.dealt}`);
    if (count.hurt) bits.push(`受創 ${count.hurt} 次，共 ${count.taken}`);
    if (count.miss) bits.push(`${count.miss} 次落空`);
    Object.keys(count).forEach((k) => { count[k] = 0; });
    const stick = client.nearBottom();
    const id = `fr-${round}`;
    const body = el('span', { class: 'fight-more', id, hidden: true }, lines.map((l) => el('span', {}, l)));
    const b = el('button', { type: 'button', class: 'fight-sum', 'aria-expanded': 'false', 'aria-controls': id }, `交手　${bits.join('；') || `${lines.length} 招`}`);
    b.addEventListener('click', () => { body.hidden = !body.hidden; b.setAttribute('aria-expanded', String(!body.hidden)); });
    client.append(el('span', { class: 'fight-round' }, b, body));
    if (stick) client.toBottom();
  }

  return {
    // fightText
    text(d) {
      if (!merging()) return client.print(d.text);
      if (d.level === 'major') { flush(); return client.print(d.text); }
      held.push(d.text);
      if (!timer) timer = setTimeout(flush, 2200); // 一個回合約 2 秒
      return undefined;
    },
    // combat：累計這一回合的數字
    combat(d) {
      if (d.events.some((e) => e.t === 'start')) round = 0;
      for (const e of d.events) {
        if (e.t !== 'attack' || e.big || e.crit) continue;
        if (e.result !== 'hit') count.miss += e.from === 'me' ? (e.n || 1) : 0;
        else if (e.to === 'me') { count.hurt += e.n || 1; count.taken += e.dmg; } else if (e.from === 'me') { count.hit += e.n || 1; count.dealt += e.dmg; }
      }
      if (d.events.some((e) => e.t === 'end')) flush();
    },
    flush,
  };
}
