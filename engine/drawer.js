/* На широком экране оглавление остаётся обычной навигацией. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const scrim = $('scrim'), side = $('side'), menu = $('menuBtn');
  const narrow = matchMedia('(max-width: 980px)');
  const focusable = 'a[href],button,input,select,textarea,summary,[tabindex]';
  let current;
  function open(panel, trigger, closeButton) {
    if (current) return;
    const background = [];
    // У боковины и прогресса разные родители. Оставляем доступными панель и её подложку.
    for (let node = panel; node !== document.body; node = node.parentElement) {
      for (const other of node.parentElement.children) {
        if (other !== node && other !== scrim && !other.inert && !other.matches('dialog,script,style,link')) {
          other.inert = true;
          background.push(other);
        }
      }
    }
    current = {panel, trigger, background};
    trigger.setAttribute('aria-expanded', 'true');
    scrim.hidden = false;
    const root = document.documentElement;
    root.classList.toggle('drawer-gutter', innerWidth > root.clientWidth);
    root.classList.add('drawer-open');
    panel.inert = false;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-hidden', 'false');
    panel.classList.add('open');
    panel.scrollTop = 0;
    closeButton.focus({preventScroll:true});
  }
  function close() {
    if (!current) return;
    const {panel, trigger, background} = current;
    current = null;
    for (const el of background) el.inert = false;
    document.documentElement.classList.remove('drawer-open','drawer-gutter');
    trigger.setAttribute('aria-expanded', 'false');
    scrim.hidden = true;
    panel.classList.remove('open');
    panel.removeAttribute('role');
    panel.removeAttribute('aria-modal');
    panel.inert = true;
    panel.setAttribute('aria-hidden', 'true');
    trigger.focus({preventScroll:true});
  }
  function bind(panel, trigger, closeButton) {
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.addEventListener('click', () => open(panel, trigger, closeButton));
    closeButton.addEventListener('click', close);
    panel.addEventListener('click', e => {
      if (current?.panel === panel && e.target.closest('a[href]')) close();
    });
  }
  scrim.addEventListener('click', close);
  document.addEventListener('keydown', e => {
    // Вложенный редактор заметки сам обрабатывает Tab и Escape.
    if (!current || e.defaultPrevented || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      const {panel} = current;
      const stops = [...panel.querySelectorAll(focusable)].filter(el =>
        el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert],[hidden]') &&
        el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
      const first = stops[0], last = stops.at(-1), active = document.activeElement;
      if (!panel.contains(active) || active === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }
  });
  const head = document.createElement('div');
  head.className = 'drawer-head';
  head.innerHTML = '<b>Содержание</b><button type="button" id="sideX" aria-label="Закрыть содержание">✕</button>';
  side.prepend(head);
  bind(side, menu, $('sideX'));
  function resize() {
    const inSide = side.contains(document.activeElement);
    if (current?.panel === side) close();
    side.inert = narrow.matches;
    if (narrow.matches) side.setAttribute('aria-hidden','true');
    else side.removeAttribute('aria-hidden');
    if (inSide) (narrow.matches ? menu : side.querySelector('a[href]'))?.focus({preventScroll:true});
  }
  narrow.addEventListener('change', resize);
  resize();
  window.A101.progressDrawer = () => {
    const panel = $('prog');
    bind(panel, $('progBtn'), $('progX'));
    return () => { if (current?.panel === panel) close(); };
  };
})();
