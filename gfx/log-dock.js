// gfx/log-dock.js — 可收合復古文字日誌、多頻道分頁（全部／方圓／傳音／宗門／無常盟／系統）與 MUD 指令列。
export function classify(text) {
  const t = String(text || '');
  if (/【傳音】|\[傳音\]|公頻|世界頻/.test(t)) return 'channel';
  if (/【宗門】|師門|宗門頻/.test(t)) return 'sect';
  if (/【無常盟】|無常盟|面具|暗網|拍賣/.test(t)) return 'wuchang';
  if (/【錯誤】|錯誤|失敗|不足|不能|禁止/.test(t)) return 'err';
  if (/【提示】|【靈潮】|【洞府】|【天火|【煉寶|【三界】|【境界】|新的一天|夜幕/.test(t)) return 'sys';
  if (/{\s*HIR\}|【通緝】|危險|警告/.test(t)) return 'warn';
  return 'say';
}

export function createLogDock(app) {
  const $ = (id) => (typeof document !== 'undefined' ? document.getElementById(id) : null);
  const dock = $('logdock'), body = $('log-body'), input = $('cmd-input'), toggle = $('log-toggle'), tabsEl = $('log-tabs'), send = $('send-btn');
  let channel = 'all';
  const entries = [];
  const history = [];
  let histIdx = -1;

  function visible(e) {
    if (channel === 'all') return true;
    if (channel === 'say') return e.cls === 'say';
    return e.cls === channel;
  }
  function render() {
    if (!body) return;
    const atBottom = body.scrollTop + body.clientHeight >= body.scrollHeight - 30;
    body.innerHTML = '';
    for (const e of entries) {
      if (!visible(e)) continue;
      const div = document.createElement('div');
      div.className = `line ${e.cls}`;
      div.textContent = e.text;
      body.appendChild(div);
    }
    if (entries.length > 500) entries.splice(0, entries.length - 500);
    if (atBottom || entries.length <= 1) body.scrollTop = body.scrollHeight;
  }

  function append(text, forceCls) {
    const clean = String(text ?? '').replace(/\{[A-Z0-9]+\}/g, '');
    for (const raw of clean.split('\n')) {
      if (!raw.trim()) continue;
      entries.push({ text: raw, cls: forceCls || classify(raw) });
    }
    render();
  }

  function submit() {
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    history.push(text);
    if (history.length > 80) history.shift();
    histIdx = -1;
    append(`> ${text}`, 'sys');
    app.sendCommand(text);
  }

  if (input) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
      else if (e.key === 'ArrowUp') { if (history.length) { histIdx = histIdx < 0 ? history.length - 1 : Math.max(0, histIdx - 1); input.value = history[histIdx]; } e.preventDefault(); }
      else if (e.key === 'ArrowDown') { if (histIdx >= 0) { histIdx = Math.min(history.length - 1, histIdx + 1); input.value = history[histIdx] || ''; } e.preventDefault(); }
    });
  }
  if (send) send.addEventListener('click', submit);
  if (toggle && dock) toggle.addEventListener('click', () => { dock.classList.toggle('collapsed'); toggle.textContent = dock.classList.contains('collapsed') ? '展開' : '收合'; });
  if (tabsEl) {
    for (const b of tabsEl.querySelectorAll('button[data-channel]')) {
      b.addEventListener('click', () => {
        channel = b.dataset.channel;
        for (const x of tabsEl.querySelectorAll('button[data-channel]')) x.classList.toggle('active', x === b);
        render();
      });
    }
  }
  return { append, render, entries, focus() { input?.focus(); } };
}

export default createLogDock;
