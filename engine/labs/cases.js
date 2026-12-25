const { cases } = data;
const current = cases.find(c => c.key === query('case'));
const session = new Map();
const key = c => 'a101-case-' + c.key;
function progress(c) {
  const num = session.get(c) ?? read(key(c));
  return Number.isInteger(num) && num >= 0 && num <= c.steps.length ? num : 0;
}
const modules = c => [...new Set(c.steps.map(s => lessons[s.lesson].mod))].map(tag).join(' ');
const digits = (n, x, y) => `<text x="${x}" y="${y}">${n}</text>`;
const diagrams = {
  payments: '<path d="M5 8h46M5 21h46M5 34h46M70 8h88M70 21h88M70 34h88"/>' + digits('2 600',6,58) + digits('5 000',84,58),
  funnel: '<path d="M0 5h68l-19 31H19z M90 5h68l-25 31h-18z"/>' + digits('12 %',14,57) + digits('8 %',111,57),
  discount: '<path d="M3 32l22-9 13 3 26-21m-12 1 12-1-2 12M92 6l20 7 11 15 31 9m-4-10 4 10-12 1"/>' + digits('заказы',3,58) + digits('вклад',102,58),
  forecast: '<path d="M2 32H159M16 32V7m128 25V7M28 12h105m-9-6 9 6-9 6"/>' + digits('12:00',0,55) + digits('12:17',111,55),
  promise: '<path d="M12 30V12h136v18M12 21H148M69 4v31"/><circle cx="69" cy="21" r="5"/>' + digits('18:00',0,56) + digits('20:00',111,56),
  close: '<path d="M4 28h150M45 8v28M115 8v28M80 0v38"/><circle cx="45" cy="28" r="5"/><circle cx="115" cy="28" r="5"/>' + digits('31.03',21,57) + digits('01.04',92,57),
  bikes: '<circle cx="55" cy="25" r="13"/><circle cx="109" cy="25" r="13"/><path d="M55 25 69 9 81 25H55M81 25 99 9H69L66 3M59 3h13M109 25 96 2h12"/>' + digits('007',41,59) + digits('7',105,59),
  support: '<path d="M8 9h65v24H8zM91 9h65v24H91z"/><path d="M8 9h53.3v24H8zM91 9h43.55v24H91z" fill="var(--case)" fill-opacity=".26"/>' + digits('82 %',23,56) + digits('67 %',106,56),
  club: '<path d="M16 5h130v34H16zM16 22h130M64 5v34M103 5v34M70 27h27M70 33h27"/>' + digits('9',35,17) + digits('4',79,17) + digits('?',120,17) + digits('14',115,35)
};
function caseIndex() {
  $('case-list').innerHTML = cases.map((c,i) => {
    const n = progress(c);
    return `<a href="?case=${c.key}" class="case-entry" data-case="${c.key}" style="--case:var(--c${i % 6 + 1})">
      <div class="lab-row"><span>${modules(c)}</span><svg viewBox="0 0 165 64" aria-hidden="true">${diagrams[c.key]}</svg></div>
      <h2>${prose(c.title)}</h2><p>${prose(c.lead)}</p>
      <div class="lab-row case-open"><span>${n === c.steps.length ? '✓ Разбор' : n ? 'Продолжить' : 'Начать'} →</span>
      <span class="lab-muted">${n ? n + ' из ' + c.steps.length + ' шагов' : c.steps.length + ' шага'}</span></div>
    </a>`;
  }).join('');
}
function downloads(c) {
  if (!c.files) return '';
  return '<div class="case-downloads">' + c.files.map(([file, label]) =>
    `<a class="lab-text" download href="case-files/${encodeURIComponent(file)}">${esc(label)} ↓</a>`
  ).join('') + '</div>';
}
function investigate(c) {
  $('case-index').hidden = true;
  const panel = $('investigation');
  panel.hidden = false;
  document.title = c.title + ' · Аналитика 101';
  const steps = c.steps;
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
    panel.innerHTML = `<a class="lab-text" href="cases.html">← Все кейсы</a>
      <h1>${prose(c.title)}</h1>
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
    if (focus) focusHeading(work.querySelector('h2'));
  }
  display();
}
if (current) investigate(current);
else {
  caseIndex();
  window.addEventListener('pageshow', caseIndex);
  window.addEventListener('storage', caseIndex);
}
