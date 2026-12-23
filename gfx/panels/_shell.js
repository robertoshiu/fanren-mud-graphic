export function mountPanel(id, title) {
  if (typeof document === 'undefined') return { el: null, body: null };
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id; el.className = 'panel-modal';
    document.getElementById('panels')?.appendChild(el);
  }
  el.innerHTML = `<div class="panel-title"><span>${title}</span><button data-close="1">✕ 關閉</button></div><div class="panel-body"></div>`;
  el.querySelector('[data-close]')?.addEventListener('click', () => el.classList.remove('open'));
  return { el, body: el.querySelector('.panel-body') };
}
