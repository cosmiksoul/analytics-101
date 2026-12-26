"""One source for the live Warpbook investigations and their portable reports."""
import csv
import io
import json
import re
from html import escape
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

# The keys are also the short cases' URLs. Keep their order stable on the practice page.
TOPICS = {
    'support': ('Поддержка', 15, 'Объясните, почему доля быстрых ответов снизилась в каждой из двух команд. Дайте руководителю рекомендацию по вечерней смене.'),
    'funnel': ('Воронка', 20, 'Сведите события сайта с кассой и решите, стоит ли возвращать старую форму оплаты.'),
    'discount': ('Эксперимент', 15, 'Найдите предельную цену доставки и решите, стоит ли расширять акцию.'),
    'payments': ('Проверка данных', 20, 'Найдите причину завышенной выручки и предложите бухгалтеру способ сверки платежей по заказам.'),
    'forecast': ('Машинное обучение', 20, 'Восстановите очередь на момент заказа. По ошибкам прогноза в разных районах решите, готова ли модель к запуску.'),
}

CHECKS = {
    'support': ['Для каждой команды указана причина снижения доли быстрых ответов.',
                'Есть расчёт для первой команды при прежнем составе обращений.',
                'Есть рекомендация по смене и список данных, которые нужны по часам.'],
    'funnel': ['Покупки до и после релиза посчитаны по одному правилу.',
               'Заказы сверены с кассой в обе стороны.',
               'Вы объяснили, стоит ли откатывать релиз и как проверить влияние формы.'],
    'discount': ['Вклад рассчитан на одного участника в обеих группах.',
                 'Вы назвали предельную цену доставки и проверили соседнее значение.',
                 'Есть решение по акции и условие, при котором оно изменится.'],
    'payments': ['На одном заказе показано, откуда взялась лишняя сумма.',
                 'Исправленный расчёт проверен на двух равных платежах.',
                 'Вы назвали заказы с расхождениями и объяснили, как сверить отчёт.'],
    'forecast': ['Вы указали, какой замер был доступен в полдень и почему.',
                 'Сравнили ошибки по районам и проверили другой состав заказов.',
                 'Есть решение о запуске и список проверок для модели.'],
}


def sheet(name, description, fields, rows):
    buf = io.StringIO(newline='')
    writer = csv.writer(buf, lineterminator='\n')
    writer.writerow(fields)
    count = 0
    for row in rows:
        if len(row) != len(fields):
            raise ValueError(f'Проверьте поля {name}')
        writer.writerow(row)
        count += 1
    return dict(name=name, description=description, fields=fields, csv=buf.getvalue(), count=count)


def number(n):
    return int(str(n).split(' ₽')[0].replace(' ', ''))


def text(key, md):
    md = re.sub(r'(?<=\d) (?=\d{3}\b|[%₽])', '\u00a0', md)
    return dict(type='text', id=key, markdown=md)


def query(key, title, sql, names, chart=False):
    return dict(type='widget', id=key, title=title, sql=sql.strip(), datasetNames=names.split(),
                vizType='chart' if chart else 'table', caption='')


def choices(param, label, *options):
    return dict(param=param, label=label, options=list(enumerate(options)))


def slider(param, label, limit, *options):
    return dict(param=param, label=label, max=limit, options=options)


def book_title(case):
    return case['title'] + ('?' if case['key'] in ('support', 'payments') else '')


def investigation(case, files, intro, headings, questions, explanations, queries, controls, answer):
    key = case['key']
    topic, minutes, description = TOPICS[key]
    title = book_title(case)
    steps = list(zip(('hypothesis', 'split', 'scenario', 'decision'), headings))

    def report(review):
        brief = intro if review else intro + '\n\n**Ваш результат**\n\n' + description + ' Запишите вывод в поле «Мой ответ» в конце блокнота.'
        blocks = [text('brief', '# ' + title + '\n\n' + brief)]

        def widget(i):
            q = queries[i]
            if len(q) == 2:  # Separate initial settings for the worked solution.
                q = q[int(review)]
            return query(('totals', 'compare', 'model')[i], q[0], q[1], q[2], len(q) > 3)

        blocks.append(widget(0))
        for i, (step, label) in enumerate(steps):
            body = explanations[i] if review else questions[i]
            if i == 0 and not review:
                body += ' Нажмите на выделенный текст ниже, чтобы записать свою версию.'
            blocks.append(text(step, f'## {i + 1}. {label}\n\n{body}'))
            if not review and i == 0:
                blocks.append(text('notes', '**Моя гипотеза**\n\nЯ думаю, что …\n\nЧтобы это проверить, я …'))
            elif i in (1, 2):
                blocks.append(widget(i))
        if not review:
            blocks.append(text('answer', '**Мой ответ**\n\n' + answer))
        return dict(version=1, blocks=blocks)

    return dict(version=1, id=key, title=title, topic=topic, minutes=minutes, description=description,
                checklist=CHECKS[key], steps=steps, files=files, controls=controls, work=report(False), review=report(True))


def support(case):
    rows = ([n, *row] for n, i in enumerate((0, 2), 1) for row in case['steps'][i]['rows'])
    data = sheet('support', 'Одна строка на сочетание команды, недели и сложности.',
                 dict(team='команда', week_no='неделя', kind='сложность', tickets='обращения',
                      answered_60='ответы за час'), rows)
    weekly = """
    WITH weekly AS (
      SELECT team, week_no,
        100.0 * SUM(answered_60::INTEGER) / SUM(tickets::INTEGER) AS pct
      FROM support
      GROUP BY team, week_no
    )
    SELECT 'Команда ' || team AS "Группа",
      SUM(CASE WHEN week_no = '1' THEN pct END) AS "1-я неделя, %",
      SUM(CASE WHEN week_no = '2' THEN pct END) AS "2-я неделя, %"
    FROM weekly
    GROUP BY team
    ORDER BY team
    """
    groups = """
    SELECT kind AS "Запрос", week_no AS "Неделя",
      tickets::INTEGER AS "Всего",
      answered_60::INTEGER AS "За час",
      ROUND(100.0 * answered_60::INTEGER / tickets::INTEGER, 2) AS "Доля, %"
    FROM support
    WHERE team::INTEGER = (SELECT 1 AS team_no)
    ORDER BY kind, week_no
    """
    mix = """
    WITH mix AS (SELECT 80 AS hard_n),
    rates AS (
      SELECT kind, answered_60::DOUBLE / tickets::INTEGER AS rate
      FROM support
      WHERE team = '1' AND week_no = '2'
    ),
    estimate AS (
      SELECT SUM(rate * CASE WHEN kind = 'Сложный'
                        THEN hard_n ELSE 100 - hard_n END) AS pct
      FROM rates CROSS JOIN mix
    )
    SELECT '1-я неделя' AS "Сравнение", ROUND(100.0 * SUM(answered_60::INTEGER) / SUM(tickets::INTEGER), 2) AS "За час, %"
    FROM support WHERE team = '1' AND week_no = '1'
    UNION ALL
    SELECT '2-я неделя', ROUND(100.0 * SUM(answered_60::INTEGER) / SUM(tickets::INTEGER), 2)
    FROM support WHERE team = '1' AND week_no = '2'
    UNION ALL
    SELECT 'Сценарий', ROUND(pct,2) FROM estimate
    """
    return investigation(
        case, [data],
        '«С понедельника выведем в обеих командах вторую смену с 18:00», — предлагает руководитель поддержки. '
        'У каждой команды было по 100 обращений в неделю. С момента последнего запроса прошло больше часа. Правила оценки сложности не менялись.',
        ['Что могло измениться?', 'Сравните команды', 'Верните прежний состав', 'Нужна ли смена с 18:00?'],
        ['Придумайте две причины, по которым у обеих команд мог получиться такой результат.',
         'Переключитесь между командами. Сравните число простых и сложных обращений по неделям. А как часто удавалось ответить за час на вопросы одной сложности?',
         'Возьмите скорость ответов первой команды за вторую неделю. Сколько ответов уложится в час, если из 100 запросов сложными снова будут 20? Сначала прикиньте результат, затем передвиньте ползунок.',
         'Напишите три предложения для руководителя. Объясните, что случилось в каждой команде. Если для решения вам не хватает данных, уточните, что нужно запросить.'],
        ['Обе команды потеряли по 15 процентных пунктов. Возможно, сотрудникам стало труднее укладываться в час. А может, им чаще доставались сложные вопросы.',
         '**Первая команда** стала отвечать быстрее в обеих группах. Для простых обращений доля выросла с 90 до 95 %, для сложных — с 50 до 60 %. Но сложных стало 80 вместо 20.\n\n**Вторая команда** получила столько же простых запросов, сколько раньше. Из 80 за час обработали 57 вместо 72. Доля упала до 71,25 %. По сложным запросам оба раза успели ответить на 10 из 20.',
         'Возьмём показатели первой команды за вторую неделю и применим их к 80 простым и 20 сложным обращениям. Получим 80 × 0,95 + 20 × 0,60 = **88** быстрых ответов. Это на шесть больше, чем на первой неделе при таком же составе.',
         'Пока оставлю прежний график. В первой команде проверю, хватает ли в сменах сотрудников, которые умеют решать сложные вопросы. Во второй выясню, почему на 15 простых запросов стало меньше быстрых ответов.\n\nНедельные итоги не показывают, что происходит в 18:00. Сопоставлю по часам приток обращений, очередь и число сотрудников на линии. Если очередь регулярно растёт вечером, проверю, помогает ли усиление в эти часы.'],
        [('Доля первых ответов за час', weekly, 'support'),
         ('Скорость ответа по сложности', groups, 'support'),
         (('Первая команда · доля ответов за час', mix, 'support', True),
          ('Первая команда · доля ответов за час', mix.replace('80 AS hard_n', '20 AS hard_n'), 'support', True))],
        dict(compare=dict(param='team_no', label='Сравните обе недели', options=[[1, 'Команда 1'], [2, 'Команда 2']]),
             model=slider('hard_n', 'Сложных из 100', 100, (20, 'Как на 1-й неделе'), (80, 'Как на 2-й'))),
        'Первая команда …\n\nВторая команда …\n\nПо поводу смены с 18:00 я предлагаю …')


def funnel(case):
    periods, sources, sample, _ = [s['rows'] for s in case['steps']]
    old, new, paid = [number(row[1]) for row in sources]
    overlap = old + new - paid
    # Keep both the published totals and the example event IDs. Order 712 is v2 only.
    old_ids = [i for i in range(1, old + 2) if i != 712]
    new_ids = [711, 712, *range(1, overlap), *range(old + 2, paid + 1)]
    events = list(sample)
    for name, ids in [('purchase', old_ids), ('purchase_v2', new_ids)]:
        for i in ids:
            if i not in (711, 712):
                events.append([name, f'e{len(events) + 1}', i])
    files = [
        sheet('traffic', 'По одной строке на неделю.', dict(period='неделя', visitors='посетители', buyers='старый отчёт'),
              ([p, number(v), number(b)] for p, v, b in periods)),
        sheet('events', 'События после релиза.', dict(kind='событие', event_id='код события', order_id='заказ'), events),
        sheet('receipts', 'Оплаченные заказы после релиза.', dict(order_id='заказ', user_id='покупатель'),
              ((i, f'u{i}') for i in range(1, paid + 1))),
    ]
    baseline = """
SELECT period AS "Неделя", visitors::INT AS "Посетители",
  buyers::INT AS "Покупатели", 100.0 * buyers::INT / visitors::INT AS "Доля, %"
FROM traffic ORDER BY period"""
    counts = """
WITH mode AS (SELECT 0 AS counting),
selected AS (
  SELECT * FROM events, mode WHERE counting > 0 OR kind = 'purchase'
)
SELECT COUNT(*) AS "События", COUNT(DISTINCT order_id) AS "Заказы",
  COUNT(DISTINCT user_id) AS "Покупатели",
  ROUND(100.0 * COUNT(DISTINCT user_id) /
    (SELECT visitors::INT FROM traffic WHERE period = 'После'), 2) AS "Доля, %"
FROM selected LEFT JOIN receipts USING (order_id)"""
    check = """
WITH mode AS (SELECT 0 AS source_id),
tracked AS (
  SELECT DISTINCT order_id FROM events, mode
  WHERE source_id = 2 OR kind = CASE WHEN source_id = 0 THEN 'purchase' ELSE 'purchase_v2' END
)
SELECT COUNT(*) FILTER (WHERE t.order_id IS NULL) AS "Только в кассе",
  COUNT(*) FILTER (WHERE r.order_id IS NULL) AS "Только на сайте",
  COUNT(*) FILTER (WHERE t.order_id IS NOT NULL AND r.order_id IS NOT NULL) AS "В обоих"
FROM tracked t FULL JOIN receipts r USING (order_id)"""
    return investigation(
        case, files, case['lead'] + '\n\nМы восстановили учебные события по итогам недели. В кассовой выгрузке каждому оплаченному заказу соответствует одна строка. Один посетитель здесь мог купить только один раз. За обе недели касса получила сведения обо всех оплатах.',
        ['Что проверим до отката?', 'Как считать покупки?', 'Сверка с кассой', 'Решение о релизе'],
        ['Запишите две версии падения конверсии. Как отличить потерю покупателей от ошибки в отчёте?',
         'У новой формы появилось событие purchase_v2. Подключите его. Посмотрите, сколько получится событий и сколько заказов. В «Запросах» найдите заказ 711 в events. Почему у него два разных event_id?',
         'Проверьте оба события по отдельности и вместе. Хватит ли совпадения общего числа заказов с кассой? Найдите пропуски в обе стороны.',
         'Объясните команде, какую цифру показывать после релиза, что исправить в отчёте и можно ли по этим данным оценить влияние формы.'],
        ['8 % могут означать и потерю покупателей, и потерю событий. У кассы собственный учёт заказов. Начну с него.',
         'Старый отчёт видит 800 заказов. У второго события их 430. Сумма дала бы 1 230 событий и ложные 12,3 %. По 30 заказам пришли обе версии, в том числе по заказу 711. Объединяю события по order_id, затем считаю уникальных покупателей по user_id. Получается **1 200 из 10 000, или 12 %**.',
         'Если смотреть только purchase, пропустим 400 заказов. С purchase_v2 пропустим 770. Вместе они дают ровно тот же набор ключей, что и касса. Равные итоги сами по себе этого не гарантируют.',
         'Оснований для отката по этому отчёту нет. Обновлю расчёт и добавлю сверку с кассой в обе стороны. До и после релиза получили 12 %, но состав посетителей мог измениться. Чтобы оценить эффект формы, сравню варианты в одновременном случайном тесте.'],
        [('Как видел покупки старый отчёт', baseline, 'traffic'),
         variants('От события к покупателю', counts, 'events receipts traffic', 'counting', 1),
         variants('Заказы после релиза', check, 'events receipts', 'source_id', 2)],
        dict(compare=choices('counting', 'Какие события учесть?', 'Только purchase', 'Обе версии'),
             model=choices('source_id', 'Сравните ключи', 'purchase', 'purchase_v2', 'Обе версии')),
        'После пересчёта …\n\nВ отчёте я изменю …\n\nПо поводу отката …')


def variants(title, sql, names, param, value, chart=False):
    base = (title, sql, names) + ((True,) if chart else ())
    return base, (title, sql.replace('0 AS ' + param, f'{value} AS ' + param), *base[2:])


def discount(case):
    groups, costs, unit, _ = [s['rows'] for s in case['steps']]
    margin = number(unit[1][1].split()[0])
    data = sheet('experiment', 'Итоги по всем участникам за одинаковый срок.',
                 dict(arm='группа', participants='участники', orders='заказы',
                      margin='вклад до доставки, ₽', delivery='расход на заказ, ₽'),
                 ([label, number(n), number(k), margin, number(cost[2])]
                  for (label, n, k), cost in zip(groups, costs)))
    baseline = """
SELECT arm AS "Группа", participants::INT AS "Участники", orders::INT AS "Покупки",
  ROUND(100.0 * orders::INT / participants::INT, 2) AS "Конверсия, %"
FROM experiment ORDER BY delivery::INT"""
    unit_cost = """
WITH mode AS (SELECT 0 AS per_person)
SELECT arm AS "Группа", margin::INT - delivery::INT AS "С заказа, ₽",
  orders::INT * (margin::INT - delivery::INT) AS "Всего, ₽",
  ROUND(orders::INT * (margin::INT - delivery::INT) /
    CASE WHEN per_person = 1 THEN participants::INT ELSE orders::INT END, 2) AS "На одного, ₽"
FROM experiment, mode ORDER BY delivery::INT"""
    scenario = """
WITH price AS (SELECT 100 AS shipping),
costs AS (
  SELECT arm, orders::INT / participants::INT AS rate,
    margin::INT AS base, delivery::INT AS cost
  FROM experiment
)
SELECT 'Контроль' AS "Сравнение", ROUND(rate * (base - cost), 2) AS "Вклад, ₽"
FROM costs WHERE arm = 'Контроль'
UNION ALL
SELECT 'Акция', ROUND(rate * (base - cost), 2) FROM costs WHERE arm = 'Акция'
UNION ALL
SELECT 'Сценарий', ROUND(rate * (base - shipping), 2)
FROM costs, price WHERE arm = 'Акция'"""
    return investigation(
        case, [data], case['lead'] + '\n\nПользователей случайно распределили по группам. За время теста каждый сделал максимум один заказ. До дополнительных расходов на доставку заказ приносит 300 ₽. В акции магазин платит ещё 100 ₽ за доставку каждого заказа.',
        ['Как измерить успех?', 'Выберите знаменатель', 'Цена доставки', 'Расширять ли акцию?'],
        ['Сформулируйте аргумент в пользу акции. Какой расход мог бы изменить ваше решение? Запишите, по какой метрике вы будете сравнивать группы.',
         'Сначала посмотрите, сколько приносит один покупатель. Теперь включите тех, кто ничего не купил. Почему для решения о запуске важен именно второй расчёт?',
         'Допустим, число заказов останется прежним. При какой максимальной цене доставки вклад на участника в акции сравняется с контролем? Проверьте соседние значения.',
         'Назовите эффект на участника, предел цены и одно условие, которое придётся проверить до запуска на всю аудиторию.'],
        ['Конверсия выросла с 10 до 12 %, на два процентных пункта. За каждый из 1 200 заказов теперь платит магазин. Посчитаю, сколько денег остаётся на человека, которому предложили условия теста.',
         'У покупателя в контроле вклад 300 ₽, в акции 200 ₽. У остальных он нулевой. В контроле вышло 300 000 ₽ на 10 000 участников, в акции 240 000 ₽. **30 ₽ против 24 ₽**. Если учитывать только покупателей, мы упустим влияние акции на число покупок.',
         'Решаем уравнение 1 200 × (300 − цена) = 300 000. При **50 ₽** за доставку получим те же 30 ₽ на участника. При 51 ₽ будет уже 29,88 ₽. Расчёт верен при тех же объёмах.',
         'При текущей цене я бы не расширял акцию. Дополнительные заказы не покрыли расходы, разница составила −6 ₽ на участника. Сначала уточню тариф. Перед запуском проверю на новом тесте и число покупок, и доверительный интервал для разницы во вкладе на участника.'],
        [('Кто сделал заказ', baseline, 'experiment'),
         variants('Вклад после расходов', unit_cost, 'experiment', 'per_person', 1),
         (('Вклад на участника', scenario, 'experiment', True),
          ('Вклад на участника', scenario.replace('100 AS shipping', '50 AS shipping'), 'experiment', True))],
        dict(compare=choices('per_person', 'Кого считаем?', 'Покупатели', 'Все участники'),
             model=slider('shipping', 'Доставка, ₽', 150, (0, 'Без доплаты'), (100, 'Как в тесте'))),
        'На одного участника …\n\nПри цене доставки …\n\nПоэтому я предлагаю …')


def payments(case):
    _, orders, split, audit = [s['rows'] for s in case['steps']]
    transactions = []
    for version, lines in enumerate((orders, split)):
        for row in lines:
            for n, value in enumerate(row[2 if not version else 1].split('+'), 1):
                transactions.append([version, row[0], f'{row[0]}-{n}', number(value)])
    files = [
        sheet('items', 'По строке на позицию заказа.', dict(order_id='заказ', line_no='номер позиции'),
              ([order, i + 1] for order, count, _ in orders for i in range(count))),
        sheet('payments', 'Две версии одной кассы. Выберите одну.', dict(revision='0 — исходная, 1 — дробление',
              order_id='заказ', pay_id='платёж', amount='сумма, ₽'), transactions),
        sheet('statement', 'Отдельный отчёт для последней сверки.', dict(order_id='заказ', total='итог, ₽'),
              ((key, number(value)) for key, _, value in audit if value != '—')),
    ]
    baseline = """
SELECT order_id AS "Заказ", COUNT(*) AS "Строк после JOIN",
  SUM(amount::INT) AS "Сумма в отчёте, ₽"
FROM items JOIN payments USING (order_id)
WHERE revision = '0'
GROUP BY order_id ORDER BY order_id"""
    correction = """
WITH mode AS (SELECT 0 AS revision_no),
selected AS (
  SELECT * FROM payments, mode WHERE revision::INT = revision_no
),
by_order AS (
  SELECT order_id, SUM(amount::INT) AS paid FROM selected GROUP BY order_id
),
lines AS (
  SELECT order_id, COUNT(*) AS n FROM items GROUP BY order_id
)
SELECT (SELECT SUM(amount::INT) FROM items JOIN selected USING (order_id)) AS "JOIN, ₽",
  (SELECT SUM(DISTINCT amount::INT) FROM items JOIN selected USING (order_id)) AS "DISTINCT, ₽",
  SUM(paid) AS "По заказам, ₽"
FROM lines JOIN by_order USING (order_id)"""
    check = """
WITH mode AS (SELECT 0 AS by_key),
cash AS (
  SELECT CASE WHEN by_key = 1 THEN order_id ELSE 'Все' END AS id, SUM(amount::INT) AS paid
  FROM payments, mode WHERE revision = '0' GROUP BY 1
),
report AS (
  SELECT CASE WHEN by_key = 1 THEN order_id ELSE 'Все' END AS id, SUM(total::INT) AS reported
  FROM statement, mode GROUP BY 1
)
SELECT id AS "Заказ", paid AS "Касса, ₽", reported AS "Отчёт, ₽",
  COALESCE(reported, 0) - COALESCE(paid, 0) AS "Разница, ₽"
FROM cash FULL JOIN report USING (id) ORDER BY id"""
    return investigation(
        case, files, case['lead'] + '\n\nУ заказа бывает несколько позиций и несколько платежей. Касса хранит каждый платёж отдельно. В исходном отчёте платежи соединили с позициями по номеру заказа.',
        ['Откуда взялись шесть строк?', 'Испытайте исправление', 'Сверка с кассой', 'Можно ли отправить отчёт?'],
        ['Откройте обе выгрузки во вкладке «Запросы». Возьмите заказ 701 и платежи с revision = 0. Сколько раз в отчёт попали 700 и 500 ₽?',
         'Сравните три способа сложить деньги. Затем разделите платёж 800 ₽ по заказу 702 на два по 400 ₽. Почему SUM(DISTINCT amount) меняет результат, хотя касса получила столько же?',
         'Бухгалтер прислал другой отчёт. Сравните итог, затем раскройте заказы. Найдите расхождения в обе стороны. Что означает прочерк?',
         'Опишите причину завышения, безопасный способ собрать итог по заказу и проверку перед отправкой нового отчёта.'],
        ['У заказа 701 три позиции и два платежа. После соединения каждая позиция получила оба платежа. Поэтому вместо 700 + 500 = 1 200 ₽ в итог попало 3 × 1 200 = 3 600 ₽. Отсюда **лишние 2 400 ₽**.',
         'Уникальные суммы случайно дали верный результат в первой версии. Во второй DISTINCT оставил один платёж 400 ₽ из двух разных. Получилось 2 200 ₽. Сначала соберу платежи по заказу и отдельно посчитаю позиции. Тогда с каждой стороны ключ встретится один раз, а обе версии дадут **2 600 ₽**.',
         'В другом отчёте та же сумма. Но 703 исчез из отчёта, а 704 есть только в нём. Оба по 600 ₽. Полное внешнее соединение сохраняет обе строки. NULL говорит, что пары нет.',
         'Пока задержу рассылку. Сверю первичные записи по 703 и 704. Перед публикацией проверю уникальность ключа после агрегации, совпадение наборов заказов и сумму по каждому заказу.'],
        [('Что посчитал исходный запрос', baseline, 'items payments'),
         variants('Один платёж или два равных', correction, 'items payments', 'revision_no', 1),
         variants('Касса и новый отчёт', check, 'payments statement', 'by_key', 1)],
        dict(compare=choices('revision_no', 'Заказ 702', '800 ₽', '400 + 400 ₽'),
             model=choices('by_key', 'Уровень сверки', 'Весь день', 'По заказам')),
        'Лишняя сумма появилась из-за …\n\nИсправлю расчёт так …\n\nПеред отправкой проверю …')


def forecast(case):
    features, snapshots, districts, _ = [s['rows'] for s in case['steps']]
    files = [
        sheet('features', 'Когда сервис получил каждое поле.', dict(feature='признак', received='получили'), features),
        sheet('queue_log', 'Снимки очереди за один день.', dict(measured='измерили', received='получили',
              waiting='заказов'), snapshots),
        sheet('districts', 'Контрольная неделя после исправления.', dict(area='район', orders='заказов',
              mae='средняя ошибка, мин'), districts),
    ]
    baseline = """
SELECT feature AS "Признак", received AS "Получили"
FROM features ORDER BY received"""
    queue = """
WITH mode AS (SELECT 0 AS clock_mode),
cutoff AS (
  SELECT clock_mode, CASE WHEN clock_mode = 2 THEN '12:03' ELSE '12:00' END AS as_of
  FROM mode
)
SELECT as_of AS "Прогноз", measured AS "Измерили",
  received AS "Получили", waiting::INT AS "В очереди"
FROM queue_log, cutoff
WHERE measured <= as_of AND (clock_mode = 0 OR received <= as_of)
ORDER BY measured DESC LIMIT 1"""
    scenario = """
WITH mix AS (SELECT 20 AS outer_pct),
rates AS (
  SELECT area, mae::DOUBLE AS err, orders::INT AS n,
    CASE WHEN area = 'Окраины' THEN outer_pct ELSE 100 - outer_pct END AS weight
  FROM districts, mix
)
SELECT area AS "Район", n AS "Факт, шт.", err AS "MAE, мин", weight AS "Доля в сценарии, %"
FROM rates
UNION ALL
SELECT 'Город', SUM(n), ROUND(SUM(n * err) / SUM(n), 2), 100 FROM rates
UNION ALL
SELECT 'Сценарий', NULL, ROUND(SUM(weight * err) / 100, 2), 100 FROM rates"""
    return investigation(
        case, files, case['lead'] + '\n\nЗаказ сделан в 12:00. Сразу после оформления нужно назвать время доставки. Время в таблицах местное, все снимки очереди относятся к одному дню.',
        ['Что было известно в полдень?', 'Выберите снимок очереди', 'Ошибка по районам', 'Выпускать ли модель?'],
        ['Какой признак вы исключите из обучающей выборки? Запишите, почему на исторических данных он мог улучшить оценку.',
         'Сначала выберите последнее измерение до полудня. Затем проверьте, когда оно попало в сервис. Какой снимок можно взять для заказа в 12:00? Что изменится к 12:03?',
         'После исправления собрали новую контрольную неделю. Ошибка здесь — среднее абсолютное отклонение прогноза в минутах (MAE). Рассчитайте её для города. Измените долю заказов с окраин, сохраняя точность в районах. Как изменится средняя ошибка по городу?',
         'Объясните разницу между временем события и доступностью данных. Что нужно перепроверить до запуска и какую проблему скрывает среднее по городу?'],
        ['К 12:00 сервис уже знает расстояние и длину очереди. Время выезда курьера появится в 12:17. Если взять его из полной истории, модель получит подсказку из будущего. Это может объяснить часть расхождения между 4 и 12 минутами. Размер эффекта ещё предстоит измерить.',
         'Замер в 11:59 показывает 13 заказов, но пришёл в 12:03. В полдень последнее доступное измерение сделано в 11:57, получено в 11:58, в нём **9 заказов**. Для нового прогноза в 12:03 уже можно взять 13.',
         'На отдельной контрольной неделе средняя ошибка по городу равна (800 × 5 + 200 × 20) / 1 000 = **8 минут**. Если половина заказов придётся на окраины, при тех же ошибках по районам среднее вырастет до 12,5 минуты. Этим сценарием нельзя объяснять прежние 12 минут в приложении.',
         'Отложу общий запуск. Пересоберу данные с учётом времени поступления каждого поля, повторю проверку на более позднем периоде и сверю признаки с журналом приложения. На окраинах ошибка 20 минут, вчетверо выше, чем в центре. До запуска сравню её с действующей моделью по каждому району.'],
        [('Доступность признаков', baseline, 'features'),
         variants('Последнее доступное наблюдение', queue, 'queue_log', 'clock_mode', 1),
         ('Фактические заказы и сценарий', scenario, 'districts')],
        dict(compare=choices('clock_mode', 'Какие данные брать?', 'По замеру', 'Получены к 12:00', 'К 12:03'),
             model=slider('outer_pct', 'Заказов с окраин, %', 100, (20, 'Как в выборке'), (50, 'Поровну'))),
        'В полдень сервис знал …\n\nПо районам …\n\nДо запуска я …')


BUILDERS = dict(support=support, funnel=funnel, discount=discount, payments=payments, forecast=forecast)


def overview(template, books):
    """Emit real anchors for incoming links, even before the scripts run."""
    items = []
    for key, (title, topic, minutes, description) in books.items():
        href = f'https://cosmiksoul.github.io/warpbook/?course=analytics-101&amp;case={key}'
        checks = ''.join(f'<li>{escape(item)}</li>' for item in CHECKS[key])
        items.append(f'''<article id="book-{key}" class="hub-book">
  <svg viewBox="0 0 165 64" aria-hidden="true"></svg>
  <div><small>{escape(topic)} · {minutes} мин</small>
    <h3><a href="{href}" target="_blank" rel="noopener">{escape(title)}</a></h3>
    <p>{escape(description)}</p>
    <details><summary>Как проверить вывод</summary><ul>{checks}</ul></details>
  </div>
  <div class="hub-launch">
    <a data-investigate="{key}" target="_blank" rel="noopener" href="{href}">Открыть блокнот ↗</a>
    <a href="cases.html?case={key}">Короткий кейс →</a>
    <a download href="investigations/{key}.zip">Скачать данные и блокнот</a>
  </div>
</article>''')
    return template.replace('<!--books-->', '\n'.join(items))


def install(folder, cases):
    target = folder / 'investigations'
    target.mkdir(parents=True, exist_ok=True)
    by_key = {case['key']: case for case in cases}
    for key in TOPICS:
        book = BUILDERS[key](by_key[key])
        (target / (key + '.json')).write_text(json.dumps(book, ensure_ascii=False), 'utf8')
        entries = {item['name'] + '.csv': item['csv'] for item in book['files']}
        entries.update({name + '.json': json.dumps(book[name], ensure_ascii=False, indent=2)
                        for name in ('work', 'review')})
        guide = [book['title'], 'https://cosmiksoul.github.io/warpbook/?course=analytics-101&case=' + key,
                 'Если открываете файлы вручную, сначала сохраните текущий отчёт в Warpbook.',
                 '1. Загрузите все CSV в пустой сеанс. Оставьте текстовые типы столбцов.',
                 '2. В разделе «Отчёт» откройте work.json. Нажмите на текст, чтобы записать ответ.',
                 '3. В обычном Warpbook параметры можно менять вручную в SQL. Выполните запрос после правки.']
        for ctrl in book['controls'].values():
            values = ', '.join(f'{n} = {label}' for n, label in ctrl['options'])
            guide.append(f'{ctrl["param"]} ({ctrl["label"]}): {values}')
        guide.append('4. Сохраните работу в JSON. Для сверки откройте review.json с теми же данными.')
        guide.extend(['Проверьте вывод', *CHECKS[key]])
        entries['start.txt'] = '\n\n'.join(guide)
        with ZipFile(target / (key + '.zip'), 'w') as archive:
            for filename, value in entries.items():
                archive.writestr(ZipInfo(filename), value.encode('utf8'), compress_type=ZIP_DEFLATED)
