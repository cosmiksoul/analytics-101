/* Личные заметки и история чтения. Текст остаётся в хранилище браузера. */
(() => {
  'use strict';
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  };
  const list = key => {
    const value = read(key, []);
    return Array.isArray(value) ? value : [];
  };
  function update(key, change) {
    try {
      const current = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(current)) return false;
      localStorage.setItem(key, JSON.stringify(change(current)));
      window.dispatchEvent(new CustomEvent('a101-journal', { detail: key }));
      return true;
    } catch { return false; }
  }
  const time = stamp => Number.isSafeInteger(stamp) && stamp > 0 && stamp <= 8640000000000000;
  const noteOK = n => !!n && typeof n.key === 'string' && /^[a-z0-9-]{8,64}$/i.test(n.key)
    && typeof n.id === 'string' && typeof n.section === 'string'
    && typeof n.quote === 'string' && n.quote.length <= 600
    && typeof n.text === 'string' && n.text.length <= 2000 && !!n.text.trim() && time(n.at);
  function combined(recent) {
    const known = new Set();
    return recent.filter(v => v && typeof v.id === 'string' && time(v.at))
      .sort((a,b) => b.at - a.at).filter(v => !known.has(v.id) && known.add(v.id)).slice(0, 20);
  }
  function visit(id) {
    const keep = () => {
      if (document.hidden || /^#(?:term-|src-)/.test(location.hash)) return;
      update('a101-recent', items => combined([{ id, at: Date.now() }, ...items]));
      document.removeEventListener('visibilitychange', keep);
    };
    if (document.hidden) document.addEventListener('visibilitychange', keep);
    else keep();
  }
  function edit(note, caption) {
    const dlg = document.createElement('dialog');
    dlg.className = 'jn-dialog';
    dlg.setAttribute('aria-labelledby', 'jn-title');
    dlg.innerHTML = `<form><h2 id="jn-title">${note.key ? 'Редактировать заметку' : 'Новая заметка'}</h2>
      <div class="jn-caption"></div><blockquote></blockquote>
      <label>Моя заметка<textarea rows="5" maxlength="2000" required autofocus></textarea></label>
      <small>Текст хранится в этом браузере и входит в файл прогресса.</small>
      <div class="jn-error" role="alert"></div>
      <footer><button class="btn accent" type="submit">Сохранить</button>
      <button class="btn ghost" type="button">Отмена</button></footer></form>`;
    document.body.append(dlg);
    dlg.querySelector('.jn-caption').textContent = caption;
    dlg.querySelector('blockquote').textContent = note.quote;
    const field = dlg.querySelector('textarea');
    field.value = note.text || '';
    dlg.querySelector('button[type=button]').onclick = () => dlg.close();
    dlg.addEventListener('close', () => dlg.remove(), {once:true});
    dlg.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const text = field.value.trim(), error = dlg.querySelector('.jn-error');
      if (!text) { error.textContent = 'Напишите хотя бы одну строку.'; field.focus(); return; }
      const key = note.key || crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
      const next = {key, id:note.id, section:note.section, quote:note.quote, text, at:Date.now()};
      let stale = false;
      const ok = update('a101-notes', all => {
        if (note.key && !all.some(n => n.key === key && n.at === note.at)) {
          stale = true;
          return all;
        }
        return [next, ...all.filter(n => n.key !== key)];
      });
      if (stale) error.textContent = 'Заметка уже изменилась в другой вкладке. Скопируйте текст и откройте её заново.';
      else if (!ok) error.textContent = 'Не удалось сохранить. Скопируйте текст и проверьте доступ к хранилищу.';
      else dlg.close();
    };
    dlg.showModal();
  }
  window.A101.journal = { read, list, update, time, noteOK, combined, edit, visit };
})();
