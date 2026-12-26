(() => {
  const panel = document.querySelector('.team-memo');
  if (!panel) return;
  const fields = Array.from(panel.querySelectorAll('textarea'));
  const save = panel.querySelector('button');
  const status = panel.querySelector('[role=status]');
  // Вкладка хранит только те учебные записи, которые ученик явно сохранил.
  const key = 'a101-team-drafts';
  const id = window.PAGE.id;
  const keep = document.createElement('button');
  keep.className = 'btn ghost small';
  keep.type = 'button';
  keep.textContent = 'Сохранить во вкладке';
  save.after(keep);
  const shelf = document.createElement('aside');
  shelf.className = 'team-shelf';
  panel.before(shelf);

  function read() {
    try {
      const rows = JSON.parse(sessionStorage.getItem(key) || '{}');
      return Object.fromEntries(Object.entries(rows).filter(([pid,row]) =>
        /^team-\d+-\d+$/.test(pid) && typeof row?.title === 'string' &&
        Array.isArray(row.items) && row.items.every(pair => Array.isArray(pair) &&
          pair.length === 2 && pair.every(s => typeof s === 'string'))));
    } catch { return {}; }
  }
  function show(restore) {
    const rows = read();
    if (restore && rows[id] && !fields.some(f => f.value)) {
      fields.forEach((f,i) => { f.value = rows[id].items[i]?.[1] || ''; });
    }
    update();
    shelf.replaceChildren();
    shelf.hidden = !Object.keys(rows).length;
    if (shelf.hidden) return;
    const heading = document.createElement('b');
    heading.textContent = 'Рабочая папка этой вкладки';
    shelf.append(heading);
    for (const [pid, row] of Object.entries(rows).sort(([a],[b]) => a.localeCompare(b,'ru',{numeric:true}))) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = pid.split('-').slice(1).join('.') + ' · ' + row.title;
      details.append(summary);
      for (const [label,text] of row.items) {
        const question = document.createElement('strong');
        const answer = document.createElement('p');
        question.textContent = label;
        answer.textContent = text || '—';
        details.append(question,answer);
      }
      const forget = document.createElement('button');
      forget.type = 'button';
      forget.className = 'btn ghost small';
      forget.textContent = 'Убрать из папки';
      forget.addEventListener('click', () => {
        const current = read();
        delete current[pid];
        if (Object.keys(current).length) sessionStorage.setItem(key,JSON.stringify(current));
        else sessionStorage.removeItem(key);
        show(false);
        status.textContent = 'Запись удалена из папки.';
      });
      details.append(forget);
      shelf.append(details);
    }
  }
  keep.addEventListener('click', () => {
    const rows = read();
    rows[id] = {title:panel.dataset.sheet,items:answers()};
    try {
      sessionStorage.setItem(key,JSON.stringify(rows));
      show(false);
      status.textContent = 'Сохранено в рабочей папке этой вкладки.';
    } catch { status.textContent = 'Сохранить во вкладке не удалось. Скачайте черновик.'; }
  });
  show(true);
  addEventListener('pageshow', event => { if (event.persisted) show(false); });
  addEventListener('storage', event => {
    if (event.key === 'a101-clear-browser-v1' && event.newValue) {
      sessionStorage.removeItem(key);
      fields.forEach(f => { f.value = ''; });
      show(false);
    }
  });
  function answers() {
    return fields.map(f => [f.labels[0].firstChild.textContent, f.value.trim()]);
  }
  function update() {
    const n = fields.filter(f => f.value.trim()).length;
    keep.disabled = save.disabled = !n;
    status.textContent = n ? 'Заполнено ' + n + ' из ' + fields.length : '';
  }
  panel.addEventListener('input', update);
  save.addEventListener('click', () => {
    const items = answers().map(([label, text]) => label + '\n' + (text || '—'));
    const body = [panel.dataset.sheet, ...items].join('\n\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff',body], {type:'text/plain;charset=utf-8'}));
    link.download = window.PAGE.id + '-draft.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  });
})();
