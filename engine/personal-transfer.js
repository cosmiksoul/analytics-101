/* Совместимое расширение файла прогресса. Импорт старого файла не меняет заметки. */
(() => {
  'use strict';
  const {catalog, journal} = window.A101;
  const known = id => typeof id === 'string' && Object.hasOwn(catalog, id);
  const recent = row => row && known(row.id) && journal.time(row.at);
  const note = row => journal.noteOK(row) && known(row.id)
    && Object.hasOwn(catalog[row.id].sections, row.section);
  const valid = value => value === undefined || (value && Array.isArray(value.notes)
    && value.notes.every(note) && Array.isArray(value.recent) && value.recent.every(recent)
    && Array.isArray(value.practice) && value.practice.every(known));
  function backup(data) {
    // Если есть каталог практики, его собственный раздел файла уже содержит этот список.
    const extra = {
      notes:journal.list('a101-notes').filter(note),
      recent:journal.combined(journal.list('a101-recent')).filter(recent),
      practice:data.study ? [] : journal.list('a101-practice').filter(known)
    };
    return {...data, personal:extra};
  }
  function changes(value, write) {
    if (!value) return '';
    const delta = [];
    function get(key) {
      const current = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(current)) throw new Error('list');
      return current;
    }
    const notes = get('a101-notes'), existing = new Map(notes.filter(note).map(n => [n.key,n]));
    let conflicts = 0;
    for (const n of value.notes) {
      const saved = existing.get(n.key);
      if (saved) {
        if (saved.text !== n.text || saved.quote !== n.quote) conflicts++;
        continue;
      }
      const {key,id,section,at,text,quote} = n;
      const item = {key,id,section,at,text,quote};
      existing.set(key,item);
      delta.push(item);
    }
    const practice = get('a101-practice');
    const added = [...new Set(value.practice)].filter(id => !practice.includes(id));
    const old = get('a101-recent');
    const history = journal.combined([...old, ...value.recent.map(({id,at}) => ({id,at}))]);
    if (write) {
      if (delta.length) write('a101-notes', [...delta, ...notes]);
      if (added.length) write('a101-practice', [...practice, ...added]);
      if (value.recent.length) write('a101-recent', history);
    }
    return 'Новых заметок — '+delta.length+'.'
      + (added.length ? ' Выполненных заданий — '+added.length+'.' : '')
      + (value.recent.length ? ' Объединим историю чтения за последние 20 уроков.' : '')
      + (conflicts ? ' Изменённых заметок — '+conflicts+'. Сохраним местные версии.' : '');
  }
  window.A101.personalTransfer = { backup, valid, changes };
})();
