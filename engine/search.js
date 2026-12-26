/* Локальный поиск. Номер урока — отдельный фильтр, а не часть текстового совпадения. */
(() => {
  'use strict';
  const aliases = {
    джойн:'join', джоин:'join', dzhoyn:'join', иннер:'inner', лефт:'left', райт:'right',
    мердж:'merge', мерджить:'merge', мерж:'merge', селект:'select', скл:'sql', эскьюэль:'sql',
    питон:'python', пайтон:'python', питона:'python', питоне:'python', питоном:'python',
    пандас:'pandas', пандаз:'pandas', нампай:'numpy', джупитер:'jupyter', юпитер:'jupyter', колаб:'colab',
    постгрес:'postgresql', postgres:'postgresql', кликхаус:'clickhouse', кафка:'kafka', спарк:'spark',
    гит:'git', докер:'docker', эйрфлоу:'airflow', даг:'dag', дбт:'dbt', эксель:'excel',
    гистограмму:'гистограмма', гистограммы:'гистограмма',
    дашборды:'дашборд', дашборда:'дашборд', дашборде:'дашборд', эмбеддинг:'embedding',
    дубль:'дубликат', дубли:'дубликат', дублей:'дубликат', дубликаты:'дубликат', дубликатов:'дубликат',
    повторов:'дубликат', пропуски:'пропуск', пропусков:'пропуск', пропущенные:'пропуск',
    выручки:'выручка', выручку:'выручка', конверсии:'конверсия', конверсию:'конверсия',
    падение:'упала', упали:'упала', падает:'упала', снизилась:'упала', снижение:'упала',
    таблицы:'таблица', таблиц:'таблица', таблицу:'таблица', таблицей:'таблица', таблице:'таблица'
  };
  const clean = text => text.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();
  const fold = text => clean(text)
    .replace(/(\d) (?=\d{3}(?: |$))/g, '$1')
    .replace(/(^| )[aа] ?[bб](?: (?:тест[а-я]*|tests?))?(?= |$)/g, '$1ab')
    .replace(/(^| )эс кью эл(?:ь)?(?= |$)/g, '$1sql')
    .split(' ').map(word => Object.hasOwn(aliases, word) ? aliases[word] : word).join(' ');
  const intent = text => text
    .replace(/^(?:задач[иа]|задани[ея]|практика|уроки?)(?: на| по)? /, '')
    .replace(/^(?:как построить |как |почему |построить )/, '')
    .replace(/ (?:в|на|по) (?=sql|pandas|python|excel)/g, ' ')
    .replace(/(?:объединить|соединить|связать|склеить|соединение|объединение) (?:две )?таблица/g, 'join')
    .replace(/(?:убрать|удалить|найти|очистить|удаление|поиск) дубликат/g, 'дубликат')
    .replace(/(?:не совпада[а-я]*|не сход[а-я]*|расхождение|сверить|расходится|расходятся)/g, 'сверка')
    .replace(/(?:заполнить|найти|убрать) пропуск/g, 'пропуск');
  const topics = {
    payments:'сверка выручки заказы и платежи задвоение суммы',
    funnel:'конверсия воронки продаж после релиза',
    discount:'скидки a/b тест прибыль и выручка',
    forecast:'утечка данных в прогнозе времени доставки',
    promise:'ошибка ии ответ чат бота клиенту',
    close:'закрытие месяца сверка отчетов по датам',
    bikes:'велопрокат электронные таблицы фильтр сводная таблица формулы excel xlsx csv google sheets',
    support:'техподдержка время ответа состав обращений смены нагрузка доля',
    club:'персональные данные приватность конфиденциальность обезличивание публикация отчета запрос ии'
  };
  const ru = 'абвгдежзийклмнопрстуфхцчшщъыьэюя';
  const lat = 'a b v g d e zh z i y k l m n o p r s t u f kh ts ch sh shch  y  e yu ya'.split(' ');
  const latin = text => text.replace(/[а-я]/g, c => lat[ru.indexOf(c)]);
  const layout = text => {
    const keys = 'qwertyuiop[]asdfghjkl;\'zxcvbnm,.';
    const letters = 'йцукенгшщзхъфывапролджэячсмитьбю';
    const [from,to] = /[а-я]/.test(text) ? [letters,keys] : [keys,letters];
    return [...text].map(c => from.includes(c) ? to[from.indexOf(c)] : c).join('');
  };
  // Короткие аббревиатуры ищем целиком: AB в Colab и SQL в PostgreSQL к ним не относятся.
  const includes = (text, words) => words.every(w => /^[a-z]{2,3}$/.test(w)
    ? (' ' + text + ' ').includes(' ' + w + ' ') : text.includes(w));
  function parse(raw) {
    const code = raw.match(/(?:^|\s)(da|bi|de|ml|ai|team)?[ -]*0?(\d{1,2})[.-]0?(\d{1,2})(?=\s|$)/);
    const text = fold(code ? raw.replace(code[0], ' ') : raw);
    const expanded = intent(text);
    const variants = expanded && expanded !== text ? [text, expanded] : [text];
    return variants.map(phrase => ({mod:code?.[1], num:code && code[2] + '.' + code[3],
      phrase, words:phrase.split(' ')}));
  }
  function index(row) {
    const {p, mod, label, chapter, task, files} = row;
    const context = fold([label, mod, chapter].join(' '));
    const title = fold(p.title);
    const terms = row.terms.map(([name,en,anchor]) => ({
      name, en, anchor, text:fold(name + ' ' + en), exact:[fold(name),...en.split(/[,;]/).map(fold)]
    }));
    return {...row, chapter:fold(chapter), title, context, terms, files:files && fold(files),
      prompt: task && fold(task), latin:latin([title, context, ...terms.map(t => t.text)].join(' '))};
  }
  function match(row, q) {
    const {p, title, context, terms, prompt} = row;
    if ((q.mod && q.mod !== row.mod) || (q.num && q.num !== p.num)) return;
    if (title === q.phrase) return {score:120};
    if (includes(title, q.words)) return {score:title.includes(q.phrase) ? 102 : 98};
    const label = title + ' ' + context;
    const direct = includes(label, q.words);
    const exact = terms.find(t => t.exact.includes(q.phrase));
    if (exact) return {score:94, term:direct ? null : exact};
    if (includes(row.chapter, q.words)) return {score:87};
    if (direct) return {score:75};
    const term = terms.find(t => includes(t.text, q.words)) || terms.find(t => includes(label + ' ' + t.text, q.words));
    if (term) return {score:term.text.includes(q.phrase) ? 80 : 65, term};
    if (q.phrase.length >= 4 && /^[a-z ]+$/.test(q.phrase) && includes(row.latin,q.words)) return {score:55};
    if (row.files && includes(row.files, q.words)) return {score:48};
    if (q.phrase.length >= 3 && prompt && includes(label + ' ' + prompt + ' ' + (row.files || ''), q.words)) {
      return {score:40, byTask:true};
    }
  }
  window.A101.searchIndex = (records, cases, labs = []) => {
    const rows = records.map(index);
    const trainers = labs.flatMap(lab => {
      const context = fold([lab.title, lab.aliases].join(' '));
      return [lab, ...lab.tasks].map(item => ({
        trainer: item, lab, title: fold(item.title), context,
        text: fold([context, item.title, item.aliases].join(' '))
      }));
    });
    const catalog = cases.map(c => ({...c, titleKey:fold(c.title),
      text:fold([c.title,c.short,c.lead,topics[c.key]].join(' '))}));
    function find(variants, allowed, bookmarks) {
      const hits = [];
      if (!variants[0].phrase && !variants[0].num) return hits;
      for (const row of rows) {
        if (!allowed(row.p.id)) continue;
        // Синоним дополняет исходный запрос. Точное название всегда остаётся первым.
        let best;
        for (const q of variants) {
          const hit = match(row,q);
          if (hit && (!best || hit.score > best.score)) best = hit;
        }
        if (best) hits.push({row,...best});
      }
      if (!bookmarks && !variants[0].num) for (const item of catalog) {
        const matches = text => variants.some(q => q.phrase.length >= 3 && includes(text,q.words));
        if (matches(item.text)) hits.push({item, score:matches(item.titleKey) ? 112 : 83});
      }
      // Если запрос описывает кейс, его шаги полезнее случайного совпадения в тексте задания.
      const primary = hits.filter(hit => !hit.byTask);
      if (primary.length === 1 && primary[0].item) {
        for (const [id,step] of primary[0].item.steps) {
          const row = rows.find(row => row.p.id === id);
          if (!row || !allowed(id)) continue;
          const existing = hits.findIndex(hit => hit.row === row);
          if (existing >= 0) hits.splice(existing,1);
          hits.push({row,step,score:50});
        }
      }
      if (!bookmarks && !variants[0].num) for (const {trainer, lab, title, context, text} of trainers) {
        if (trainer.lesson && !allowed(trainer.lesson)) continue;
        if (!trainer.lesson && !lab.tasks.some(t => !t.lesson || allowed(t.lesson))) continue;
        const matches = q => q.phrase.length >= 3 && includes(text, q.words)
          && (trainer === lab || !includes(context, q.words));
        if (!variants.some(matches)) continue;
        const exact = variants.some(q => title === q.phrase);
        hits.push({trainer, lab, score: exact ? 121 : trainer === lab ? 90 : 45});
      }
      return hits.sort((a,b) => b.score - a.score);
    }
    return (raw, allowed = () => true, bookmarks = false) => {
      const text = raw.trim().toLowerCase().slice(0,120);
      let hits = find(parse(text), allowed, bookmarks), correction = '';
      if (!hits.length && text.length >= 3 && !/\d/.test(text)) {
        correction = layout(text);
        hits = find(parse(correction), allowed, bookmarks);
      }
      return {hits, correction};
    };
  };
})();
