(() => {
  const { url, lessons } = window.A101;
  const id = new URLSearchParams(location.search).get('lesson');
  const byId = name => document.getElementById(name);
  if (id && Object.prototype.hasOwnProperty.call(lessons, id)) {
    const [title, file] = lessons[id];
    const source = byId('creditSource');
    byId('creditTitle').textContent = '«' + title + '». Курс «Аналитика 101»';
    source.href = new URL(file + '.html', url).href;
    source.textContent = source.href;
    byId('backToCourse').href = file + '.html';
    byId('backToCourse').textContent = 'Вернуться к уроку';
  }

  const credit = byId('credit');
  const button = byId('copyCredit');
  const label = button.querySelector('span');
  const status = byId('copyStatus');
  let timer;
  button.hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    let copied = false;
    try {
      await navigator.clipboard.writeText(credit.innerText.trim());
      copied = true;
    } catch {
      const selection = window.getSelection();
      if (selection) {
        selection.selectAllChildren(credit);
        try { copied = document.execCommand('copy'); } catch { /* Оставляем текст выделенным. */ }
        if (copied) selection.removeAllRanges();
      }
    }
    label.textContent = copied ? 'Скопировано' : 'Скопировать';
    status.textContent = copied ? 'Подпись скопирована' : 'Скопируйте подпись вручную.';
    status.classList.toggle('visually-hidden', copied);
    timer = setTimeout(() => {
      label.textContent = 'Скопировать';
      if (copied) status.textContent = '';
    }, 2500);
  });
})();
