const { cases } = data;
const current = cases.find(c => c.key === query('case'));
const session = new Map();
const key = c => 'a101-case-' + c.key;
function progress(c) {
  const num = session.get(c) ?? read(key(c));
  return Number.isInteger(num) && num >= 0 && num <= c.steps.length ? num : 0;
}
const modules = c => [...new Set(c.steps.map(s => lessons[s.lesson].mod))].map(tag).join(' ');
function notebook(c) {
  if (!data.books[c.key]) return '';
  const paired = location.protocol !== 'file:' && location.pathname.startsWith('/analytics-101/');
  const base = paired ? '/warpbook/' : 'https://cosmiksoul.github.io/warpbook/';
  return `<a class="lab-text" target="_blank" rel="noopener" data-investigate="${c.key}"
    href="${base}?course=analytics-101&amp;case=${c.key}">Исследовать в Warpbook · ${data.books[c.key]} мин ↗</a>`;
}
function caseIndex() {
  $('case-list').innerHTML = cases.map((c,i) => {
    const n = progress(c);
    return `<a href="?case=${c.key}" class="case-entry" data-case="${c.key}" style="--case:var(--c${i % 6 + 1})">
      <div class="lab-row"><span>${modules(c)}</span><svg viewBox="0 0 165 64" aria-hidden="true">${diagrams[c.key]}</svg></div>
      <h2>${prose(c.title)}</h2><p>${prose(c.lead)}</p>
      <div class="lab-row case-open"><span>${n === c.steps.length ? '✓ Разбор' : n ? 'Продолжить' : 'Начать'} →</span>
      <span class="lab-muted">${n ? n + ' из ' + c.steps.length + ' шагов' : c.steps.length + ' шага'}${data.books[c.key] ? ' + блокнот' : ''}</span></div>
    </a>`;
  }).join('');
}
function downloads(c) {
  if (!c.files) return '';
  return '<div class="case-downloads">' + c.files.map(([file, label]) =>
    `<a class="lab-text" download href="case-files/${encodeURIComponent(file)}">${esc(label)} ↓</a>`
  ).join('') + '</div>';
}
function caseContext(c, idx) {
  const [situation, task] = c.lead.split('\n');
  // При возврате к шагу показываем только то, что ученик знал к его началу.
  const findings = c.steps.slice(0, idx).map(step => `<li>${prose(step.finding)}</li>`).join('');
  return `<div class="case-context">
    <div class="case-brief" role="note" aria-label="Условие и задача кейса">
      <p>${prose(situation)} <strong>${prose(task)}</strong></p>
      <svg viewBox="0 0 165 64" aria-hidden="true">${diagrams[c.key]}</svg>
    </div>
    ${findings ? `<div class="case-findings"><b id="findings-title">Уже выяснили</b>
      <ol aria-labelledby="findings-title">${findings}</ol></div>` : ''}
  </div>`;
}
function investigate(c) {
  $('case-index').hidden = true;
  const panel = $('investigation');
  panel.hidden = false;
  document.title = c.title + ' · Аналитика 101';
  const steps = c.steps;
  const root = document.documentElement;
  const bar = document.querySelector('course-nav');
  // На маленьком экране выводы прокручиваются, а условие остаётся над заданием.
  function fitContext() {
    const context = panel.querySelector('.case-context');
    const brief = context.querySelector('.case-brief').offsetHeight;
    const findings = context.querySelector('.case-findings')?.offsetHeight || 0;
    const header = getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0;
    const space = window.innerHeight - header;
    const pinAll = brief + findings <= space * 0.32;
    const pinBrief = brief <= space * 0.6;
    context.classList.toggle('brief-only', !pinAll);
    context.classList.toggle('unpin', !pinBrief);
    const pinned = pinAll ? brief + findings : pinBrief ? brief : 0;
    root.style.setProperty('--case-offset', (header + pinned) + 'px');
  }
  const resize = new ResizeObserver(fitContext);
  window.addEventListener('resize', fitContext);
  const asked = Number(query('step')) - 1;
  let idx = Number.isInteger(asked) && asked >= 0 && asked <= progress(c) ? asked : progress(c);
  function move(i) {
    idx = i;
    history.replaceState(null, '', '?case=' + c.key + '&step=' + (i + 1));
    display(true);
  }
  function display(focus = false) {
    const s = steps[idx];
    const n = progress(c);
    panel.innerHTML = `<div class="lab-row"><a class="lab-text" href="cases.html">← Все кейсы</a>${s ? notebook(c) : ''}</div>
      <h1>${prose(c.title)}</h1>
      ${caseContext(c, idx)}
      <nav class="step-nav" aria-label="Шаги кейса">${[...steps, null].map((step,i) => `<button type="button" data-i="${i}"
        ${i > n ? 'disabled' : ''} ${idx === i ? 'aria-current="step"' : ''}>
        <span>${i < n ? '✓ ' : ''}${step ? (i + 1) + ' · ' + labels[lessons[step.lesson].mod] : 'Итог'}</span>
        <span>${step ? esc(step.title) : 'Решение'}</span></button>`).join('')}</nav>
      <div id="case-work"></div>`;
    panel.querySelectorAll('[data-i]').forEach(b => b.onclick = () => move(Number(b.dataset.i)));
    const work = $('case-work');
    if (!s) {
      work.innerHTML = `<section class="case-report">
        <p class="lab-success">✓ Все шаги пройдены</p><h2>Что передать команде</h2><p class="lab-prose">${prose(c.result)}</p>
        ${downloads(c)}
        ${notebook(c)}
        ${c.pandas ? `<details><summary>Как сверить итог в pandas</summary>
          <p>Положите CSV рядом с ноутбуком. Проверьте число разных кодов до отбора поездок, затем сравните выручку каждой станции со сводной таблицей. Для второго расчёта замените тариф в строке с rate.</p>
          <pre><code>${esc(c.pandas.join('\n'))}</code></pre></details>` : ''}
        <details><summary>Разбор по шагам</summary>${steps.map(step => `<h3>${esc(step.title)}</h3><p>${esc(step.why)}</p>${link(step.lesson)}`).join('')}</details>
        <div class="lab-row"><button type="button" id="restart-case" class="lab-text">Пройти ещё раз</button><a class="btn accent" href="cases.html">К остальным кейсам →</a></div>
      </section>`;
      $('restart-case').onclick = () => move(0);
    } else {
      work.innerHTML = `<div class="case-grid">
        <section><h2>${prose(s.title)}</h2><p class="lab-prose">${prose(s.body)}</p>
          ${downloads(c)}
          ${s.guide ? `<details class="case-guide"><summary>Как сделать в электронной таблице</summary>
            <ol>${s.guide.map(line => `<li>${prose(line)}</li>`).join('')}</ol></details>` : ''}
          <div class="evidence" tabindex="0"><table aria-label="Данные для шага ${idx + 1}">
            <thead><tr>${s.cols.map(x => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead>
            <tbody>${s.rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>
          </div>
          ${s.task ? `<a class="lab-text" target="_blank" rel="noopener" href="sql.html?task=${s.task}">Проверить на SQL в Warpbook ↗</a>` : ''}
          <div class="case-source">${link(s.lesson)}</div>
        </section>
        <form class="case-answer">
          <fieldset><legend>${prose(s.question)}</legend>
          ${s.options ? s.options.map(([name],i) => `<label><input type="radio" name="answer" value="${i}" required>${esc(name)}</label>`).join('')
            : '<input type="text" autocomplete="off" inputmode="decimal" aria-label="Числовой ответ" name="answer" placeholder="Введите число" required>'}
          </fieldset>
          <div id="feedback" aria-live="polite"></div>
          <button type="submit" class="btn accent">Проверить</button>
        </form></div>`;
      const form = work.querySelector('form');
      let passed = false;
      const feedback = $('feedback');
      form.addEventListener('input', () => { feedback.textContent = ''; });
      form.onsubmit = e => {
        e.preventDefault();
        if (passed) { move(idx + 1); return; }
        const value = new FormData(form).get('answer').replace(/\s/g, '').replace(',', '.');
        const error = s.options ? s.options[Number(value)][1] :
          !/^[+-]?\d+(\.\d+)?$/.test(value) ? 'Введите число без знака валюты или процента.' :
          Number(value) !== s.answer ? s.hint : '';
        passed = !error;
        feedback.className = passed ? 'correct' : 'again';
        feedback.textContent = passed ? 'Верно. ' + s.why : error;
        if (passed) {
          const best = Math.max(progress(c), idx + 1);
          if (!save(key(c), best)) {
            session.set(c, best);
            feedback.textContent += ' Браузер не сохранил результат. Продолжайте в этой вкладке.';
          }
          form.querySelector('fieldset').disabled = true;
          form.querySelector('button').textContent = idx + 1 === steps.length ? 'К решению →' : 'Дальше →';
          panel.querySelector('[data-i="' + (idx + 1) + '"]').disabled = false;
        }
      };
    }
    resize.disconnect();
    resize.observe(bar);
    panel.querySelectorAll('.case-brief, .case-findings').forEach(el => resize.observe(el));
    fitContext();
    if (focus) {
      const heading = work.querySelector('h2');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
      const start = panel.querySelector('h1').getBoundingClientRect().bottom;
      const top = getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0;
      window.scrollBy({top:start - top, behavior:'instant'});
    }
  }
  display();
}
if (current) investigate(current);
else {
  caseIndex();
  window.addEventListener('pageshow', caseIndex);
  window.addEventListener('storage', caseIndex);
}
