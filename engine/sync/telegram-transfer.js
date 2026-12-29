/* Разовый перенос. Ссылку выдаёт бот, ключ показываем только в исходном браузере. */
(() => {
  'use strict';
  const endpoint = document.currentScript.dataset.endpoint;
  const progress = window.A101?.progressTransfer;
  if (!progress || !/^https?:$/.test(location.protocol)) return;
  const $ = id => document.getElementById(id);
  const dialog = $('progress');
  const normal = [...dialog.querySelectorAll(':scope > p, :scope > section')];
  const entry = document.createElement('button');
  entry.type = 'button';
  entry.id = 'tgTransferEntry';
  entry.className = 'btn ghost';
  entry.textContent = 'Перенести через Telegram';
  dialog.querySelector('section').before(entry);
  const panel = document.createElement('section');
  const notice = document.createElement('p');
  notice.id = 'tgImportNotice';
  notice.textContent = 'Копия удалена с сервера. Если вы вошли в аккаунт, при синхронизации отметки попадут в него. Заметки и ответы останутся в браузере.';
  notice.hidden = true;
  $('importStats').before(notice);
  $('importProgress').addEventListener('change', () => notice.hidden = true);
  panel.hidden = true;
  panel.id = 'tgTransfer';
  panel.innerHTML = `
    <div id="tgPrepare">
      <h3>На другое устройство</h3>
      <p>Проверьте, что это браузер, в котором вы учились.</p>
      <p id="tgSummary"></p>
      <p>Браузер зашифрует копию. Ссылку пришлёт бот, а код появится здесь.</p>
      <label><input type="checkbox" id="tgConsent" autocomplete="off">
        Разрешаю хранить прогресс, ответы, заметки, историю чтения и расписание повторений на сервере курса до 10 минут.</label>
      <div class="transfer-actions">
        <button id="tgCreate" type="button" class="btn accent" disabled>Создать копию</button>
        <button id="tgBack" type="button" class="btn ghost">Назад</button>
      </div>
    </div>
    <div id="tgReady" hidden>
      <h3>Копия готова</h3>
      <p>1. В чате с ботом нажмите «Запустить», чтобы получить ссылку.</p>
      <a id="tgOpenBot" class="btn accent" target="_blank" rel="noopener noreferrer">Открыть бота</a>
      <p>2. На другом устройстве откройте ссылку в своём браузере. Введите код до <b id="tgUntil"></b>.</p>
      <output id="tgTransferCode"></output>
      <p>Не отправляйте код в чат. Оставьте вкладку открытой.</p>
      <div class="transfer-actions">
        <button type="button" class="btn ghost" id="tgCopyCode">Скопировать код</button>
        <button type="button" class="btn ghost" id="tgRevoke">Удалить копию</button>
      </div>
    </div>
    <form id="tgReceive" hidden>
      <h3>Получить прогресс</h3>
      <p>Откройте эту ссылку в браузере, где будете учиться. После получения копия на сервере удалится. Перед объединением вы увидите, что добавится.</p>
      <label for="tgReceiveCode">Код с первого устройства</label>
      <input id="tgReceiveCode" type="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="80" required>
      <button type="submit" class="btn accent" id="tgTake">Проверить и показать</button>
    </form>
    <p id="tgTransferStatus" role="status"></p>`;
  dialog.append(panel);

  const errors = {
    invalid: 'Проверьте код и ссылку. Если копию уже получили или прошло 10 минут, создайте новую.',
    unavailable: 'Сервис временно недоступен. Попробуйте позже или перенесите прогресс через файл.',
    limit: 'Слишком много запросов. Попробуйте позже или воспользуйтесь файлом.',
    too_large: 'Копия слишком большая для Telegram. Вернитесь назад и скачайте прогресс в файл.',
    format: 'Не удалось проверить копию. Создайте новую на первом устройстве.',
    storage: 'Не удалось прочитать местный прогресс. Проверьте доступ к хранилищу браузера.'
  };
  function message(value = '', error = false) {
    $('tgTransferStatus').textContent = value;
    $('tgTransferStatus').classList.toggle('error', error);
    if (value) $('tgTransferStatus').scrollIntoView({block:'nearest'});
  }
  async function request(action, fields) {
    const response = await fetch(endpoint, {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action, ...fields}), credentials:'omit', cache:'no-store', redirect:'error',
      referrerPolicy:'no-referrer', signal:AbortSignal.timeout(20000)});
    const data = await response.json();
    if (!response.ok || !data.ok) throw Error(data.error || 'unavailable');
    return data;
  }
  const hex = bytes => Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
  const proof = async key => hex(await crypto.subtle.digest('SHA-256', key));
  const aes = (key, use) => crypto.subtle.importKey('raw', key, 'AES-GCM', false, [use]);
  const maxLength = 2 * 1024 * 1024;
  async function seal(backup, key) {
    const bytes = new TextEncoder().encode(JSON.stringify(backup));
    if (bytes.length + 28 > maxLength * 3 / 4) throw Error('too_large');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({name:'AES-GCM', iv}, await aes(key, 'encrypt'), bytes);
    const all = new Uint8Array(12 + encrypted.byteLength);
    all.set(iv);
    all.set(new Uint8Array(encrypted), 12);
    let binary = '';
    for (let i = 0; i < all.length; i += 8192) binary += String.fromCharCode(...all.subarray(i, i + 8192));
    return btoa(binary);
  }
  async function unseal(payload, key) {
    try {
      if (typeof payload !== 'string' || payload.length > maxLength) throw Error();
      const bytes = Uint8Array.from(atob(payload), c => c.charCodeAt(0));
      const result = await crypto.subtle.decrypt({name:'AES-GCM', iv:bytes.subarray(0, 12)},
        await aes(key, 'decrypt'), bytes.subarray(12));
      const data = JSON.parse(new TextDecoder().decode(result));
      if (progress.compatible(data)) return data;
    } catch { /* Нельзя предложить к импорту повреждённую копию. */ }
    throw Error('format');
  }

  // Не сохраняем ни ключ, ни ссылку в хранилище. Закрытие окна сбрасывает состояние запроса.
  let state, timer;
  function reset() {
    clearTimeout(timer);
    notice.hidden = true;
    state = null;
    panel.hidden = true;
    entry.hidden = false;
    normal.forEach(el => el.hidden = false);
    $('tgConsent').checked = false;
    $('tgReceiveCode').value = $('tgTransferCode').textContent = $('tgSummary').textContent = '';
    $('tgOpenBot').removeAttribute('href');
    message();
  }
  function screen(id) {
    for (const mode of ['tgPrepare','tgReady','tgReceive']) $(mode).hidden = mode !== id;
    dialog.scrollTop = 0;
  }
  function begin(id) {
    reset();
    progress.reset();
    progress.open();
    normal.forEach(el => el.hidden = true);
    entry.hidden = true;
    panel.hidden = false;
    screen(id ? 'tgReceive' : 'tgPrepare');
    $('tgConsent').disabled = $('tgTake').disabled = $('tgCreate').disabled = true;
    $('tgRevoke').disabled = false;
    if (!crypto.subtle) return message('Для защищённого переноса откройте учебник по HTTPS в современном браузере.', true);
    try {
      const data = progress.backup();
      if (!progress.compatible(data)) throw Error();
      if (id) {
        state = {id};
        $('tgTake').disabled = false;
        $('tgReceiveCode').focus();
      } else {
        state = {data};
        $('tgSummary').textContent = progress.stats(data) + ' · Заметок — ' + data.personal.notes.length
          + ' · В истории — ' + data.personal.recent.length;
        $('tgConsent').disabled = false;
        $('tgConsent').focus({preventScroll:true});
      }
    } catch { message(errors.storage, true); }
  }
  entry.addEventListener('click', () => begin());
  $('tgBack').addEventListener('click', () => { reset(); entry.focus(); });
  dialog.addEventListener('close', () => { if (!dialog.open) reset(); });
  window.addEventListener('pagehide', () => { if (dialog.open && state) dialog.close(); });
  $('tgConsent').addEventListener('change', e => $('tgCreate').disabled = !e.target.checked);
  const revoke = ({id, proof}) => request('transfer-cancel', {id, proof});
  $('tgCreate').addEventListener('click', async () => {
    const current = state;
    if (!current?.data || !$('tgConsent').checked || $('tgCreate').disabled) return;
    $('tgConsent').disabled = $('tgCreate').disabled = true;
    message('Шифруем и сохраняем копию…');
    try {
      const key = crypto.getRandomValues(new Uint8Array(16));
      // Сохраняем только поддерживаемые поля повторений. Невалидные записи отсеяны в begin().
      const repeats = current.data.study.repeats;
      for (const [name, {step, due}] of Object.entries(repeats)) repeats[name] = {step, due};
      const fields = {payload:await seal(current.data, key), proof:await proof(key)};
      if (current !== state || !dialog.open) return;
      const {id, url, expires} = await request('transfer-create', fields);
      const ticket = {id, proof:fields.proof};
      if (current !== state || !dialog.open) return revoke(ticket).catch(() => {});
      if (!/^https:\/\/t\.me\/[a-z0-9_]+\?start=transfer_[\da-f-]{36}$/i.test(url)
        || !url.endsWith('transfer_' + id) || !Number.isFinite(Date.parse(expires))) throw Error();
      state = ticket;
      $('tgOpenBot').href = url;
      $('tgTransferCode').textContent = hex(key).toUpperCase().match(/.{4}/g).join(' ');
      $('tgUntil').textContent = new Date(expires).toLocaleTimeString('ru-RU');
      screen('tgReady');
      message();
      $('tgOpenBot').focus({preventScroll:true});
      timer = setTimeout(() => {
        if (ticket !== state) return;
        begin();
        message('Время истекло. Создайте новую копию.', true);
      }, Math.max(0, Date.parse(expires) - Date.now()));
    } catch (e) {
      if (current !== state) return;
      $('tgConsent').disabled = $('tgCreate').disabled = false;
      message(errors[e.message] || errors.unavailable, true);
    }
  });
  $('tgCopyCode').addEventListener('click', async () => {
    const current = state;
    try {
      await navigator.clipboard.writeText($('tgTransferCode').textContent);
      if (current === state) message('Код скопирован.');
    } catch { if (current === state) message('Выделите и скопируйте код вручную.'); }
  });
  $('tgRevoke').addEventListener('click', async () => {
    const current = state;
    if (!current?.proof) return;
    $('tgRevoke').disabled = true;
    try {
      await revoke(current);
      if (current !== state) return;
      begin();
      message('Копия удалена. Прогресс на устройстве сохранён.');
    } catch (e) {
      if (current !== state) return;
      $('tgRevoke').disabled = false;
      message(errors[e.message] || errors.unavailable, true);
    }
  });
  $('tgReceive').addEventListener('submit', async event => {
    event.preventDefault();
    const current = state;
    if (!current?.id || $('tgTake').disabled) return;
    const code = $('tgReceiveCode').value.replace(/[\s-]/g, '');
    if (!/^[\da-f]{32}$/i.test(code)) return message('Введите все 32 знака кода с первого устройства.', true);
    $('tgTake').disabled = true;
    message('Проверяем копию…');
    try {
      const key = Uint8Array.from(code.match(/../g), pair => parseInt(pair, 16));
      const digest = await proof(key);
      if (current !== state || !dialog.open) return;
      const {payload} = await request('transfer-take', {id:current.id, proof:digest});
      const data = await unseal(payload, key);
      if (current !== state || !dialog.open) return;
      reset();
      notice.hidden = false;
      progress.showPreview(data);
      if (!$('importPreview').hidden) $('mergeProgress').focus({preventScroll:true});
    } catch (e) {
      if (current !== state) return;
      $('tgTake').disabled = false;
      message(errors[e.message] || errors.unavailable, true);
    }
  });
  function fromLink() {
    if (location.hash === '#progress') return reset();
    const match = /^#receive=([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i.exec(location.hash);
    if (!match && location.hash !== '#transfer') return;
    history.replaceState(history.state, '', location.href.split('#')[0]);
    begin(match?.[1]);
  }
  window.addEventListener('hashchange', fromLink);
  fromLink();
})();
