(() => {
  'use strict';
  const { page, journal } = window.A101;
  const $ = id => document.getElementById(id);
  const panel = document.querySelector('#prog .prog-page');
  const sections = [...document.querySelectorAll('section[data-sec]')];
  if (!page || !panel || !sections.length) return;
  journal.visit(page.id);
  window.addEventListener('pageshow', e => { if (e.persisted) journal.visit(page.id); });

  panel.insertAdjacentHTML('beforeend', `<div class="jn-links">
    <a href="personal.html">Моё обучение</a><button type="button" class="btn small ghost" id="jn-new">Записать мысль</button>
    <a id="jn-count" href="personal.html#notes" hidden></a></div>`);
  const sel = $('selTools');
  const note = document.createElement('button');
  note.className = 'ask quiet';
  note.type = 'button';
  note.textContent = 'В заметки';
  sel.append(note);
  function open(section, quote) {
    const id = section.querySelector('h2').id;
    journal.edit({id:page.id, section:id, quote}, page.num+' · '+section.dataset.title);
  }
  note.onclick = () => {
    const sec = sections.find(s => s.dataset.sec === sel.dataset.sec) || sections[0];
    const quote = (sel.dataset.text || '').slice(0,600);
    sel.hidden = true;
    getSelection()?.removeAllRanges();
    open(sec, quote);
  };
  $('jn-new').onclick = () => {
    const sec = sections.find(s => s.dataset.sec === document.querySelector('#onpage a.on')?.dataset.s);
    open(sec || sections[0], '');
  };
  const task = document.querySelector('#mat .lesson-task');
  if (task) task.insertAdjacentHTML('beforeend', `<label class="jn-practice"><input type="checkbox" id="jn-task">Практическое задание выполнено</label>
    <span class="jn-error" id="jn-error" role="status"></span>`);
  const practice = document.querySelector('.end-practice');
  const assignment = document.querySelector('a[data-assignment]')?.closest('section');
  const backLinks = [];
  for (const source of [task, assignment]) {
    if (!source || !practice) continue;
    const back = document.createElement('a');
    back.href = '#lesson-end';
    back.className = 'back-to-finish';
    back.textContent = 'К завершению урока ' + (source === task ? '↑' : '↓');
    if (source === task) task.append(back);
    else assignment.after(back);
    backLinks.push(back);
  }
  function sync() {
    const n = journal.list('a101-notes').filter(x => journal.noteOK(x) && x.id === page.id).length;
    $('jn-count').hidden = !n;
    $('jn-count').textContent = 'Заметки к уроку · '+n;
    $('jn-count').href = 'personal.html#notes/' + page.id;
    const complete = journal.list('a101-practice').includes(page.id);
    if ($('jn-task')) $('jn-task').checked = complete;
    if (practice) practice.textContent = complete ? '✓ Задание выполнено' : 'Задание к уроку';
    for (const back of backLinks) back.hidden = !complete;
  }
  $('jn-task')?.addEventListener('change', e => {
    const ok = journal.update('a101-practice', list => e.target.checked ?
      [...new Set([...list, page.id])] : list.filter(id => id !== page.id));
    if (!ok) sync();
    $('jn-error').textContent = ok ? '' : 'Не удалось сохранить отметку в браузере.';
  });
  for (const event of ['pageshow','storage','a101-journal']) window.addEventListener(event, sync);
  sync();
})();
