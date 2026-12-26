"""Задачи для DuckDB в Warpbook. Запросы в решениях переносимы и в SQLite."""
def task(key, lesson, title, prompt, starter, hint, solution, *, ordered=False, pack='shop'):
    return dict(id=key, lesson=lesson, title=title, prompt=prompt, starter=starter, hint=hint,
                solution=solution, ordered=ordered, pack=pack)


TASKS = [
    task('march', 'da-3-1', 'Крупные покупки марта',
         'Найдите оплаченные заказы марта 2026 года на сумму от 5 000 ₽. Выведите номер и сумму, сначала самые дорогие. При равной сумме первым идёт меньший номер.',
         'SELECT order_id, amount\nFROM orders\nLIMIT 5;',
         'Замените LIMIT фильтром по status, order_date и amount. Верхнюю границу месяца удобнее задать первым днём апреля.',
         """SELECT order_id, amount
FROM orders
WHERE status = 'paid' AND amount >= 5000
  AND order_date >= '2026-03-01' AND order_date < '2026-04-01'
ORDER BY amount DESC, order_id;""", ordered=True),
    task('lights', 'da-3-1', 'Пять ламп для витрины',
         'Отберите пять самых доступных товаров категории «свет». Выведите product_id и цену по возрастанию цены, а при равенстве по возрастанию product_id.',
         'SELECT * FROM products LIMIT 5;',
         'Отберите категорию в WHERE. Лимит применяйте уже к упорядоченным строкам.',
         """SELECT product_id, price
FROM products
WHERE category = 'свет'
ORDER BY price, product_id
LIMIT 5;""", ordered=True),
    task('channels', 'da-3-1', 'Откуда приходят покупатели',
         'Покажите без повторов каналы привлечения клиентов из Беларуси (BY). Верните только канал. Источник привлечения известен при регистрации.',
         'SELECT country_code, channel FROM customers LIMIT 8;',
         'Канал покупки в orders может отличаться от канала привлечения. Уберите повторы с помощью DISTINCT.',
         "SELECT DISTINCT channel FROM customers WHERE country_code = 'BY';"),
    task('countries', 'da-3-2', 'Страна без клиентов',
         'Для каждой страны из справочника выведите код и число клиентов. Даже страна без регистраций должна попасть в ответ с нулём.',
         'SELECT * FROM countries;',
         'Поставьте countries слева. COUNT(*) посчитает даже строку без совпадения. Что посчитает COUNT(customer_id)?',
         """SELECT c.country_code, COUNT(u.customer_id) AS customers
FROM countries c LEFT JOIN customers u USING (country_code)
GROUP BY c.country_code;"""),
    task('quiet', 'da-3-2', 'Кто ещё не купил',
         'Выведите customer_id всех клиентов без оплаченных заказов. Включите тех, кто ничего не заказывал, и тех, у кого остались только отмены.',
         'SELECT customer_id, status FROM orders LIMIT 5;',
         'Ограничьте правую таблицу оплаченными заказами прямо в ON. У кого после этого order_id будет NULL?',
         """SELECT c.customer_id
FROM customers c LEFT JOIN orders o
  ON o.customer_id = c.customer_id AND o.status = 'paid'
WHERE o.order_id IS NULL;"""),
    task('revenue', 'da-3-2', 'Выручка без повторов',
         'Для каждого канала заказа выведите канал, выручку в рублях и число проданных единиц. Учитывайте только оплаченные заказы. Цена позиции в order_items указана за штуку.',
         'SELECT order_id, channel, amount, qty, price\nFROM orders JOIN order_items USING (order_id)\nLIMIT 10;',
         'После соединения сумма заказа повторяется для каждой позиции. Посчитайте выручку на уровне позиции как qty × price.',
         """SELECT channel, SUM(qty * price) AS revenue, SUM(qty) AS units
FROM orders JOIN order_items USING (order_id)
WHERE status = 'paid'
GROUP BY channel;"""),
    task('brands', 'da-3-3', 'Бренды с высоким оборотом',
         'Оставьте бренды с выручкой от 200 000 ₽ за весь период. Выведите название бренда, число оплаченных заказов и их сумму. Используйте бренд заказа.',
         "SELECT brand, amount FROM orders WHERE status = 'paid' LIMIT 5;",
         'Статус известен до группировки, общая выручка бренда станет известна только после неё. Для второй проверки нужен HAVING.',
         """SELECT brand, COUNT(*), SUM(amount)
FROM orders
WHERE status = 'paid'
GROUP BY brand
HAVING SUM(amount) >= 200000;"""),
    task('ratings', 'da-3-3', 'Сколько заказов оценили',
         'По каждому каналу покажите три поля в таком порядке — канал, число оплаченных заказов, число оплаченных заказов с оценкой.',
         'SELECT channel, rating, status FROM orders LIMIT 10;',
         'COUNT(rating) пропускает строки с NULL. COUNT(*) учитывает каждую строку группы.',
         "SELECT channel, COUNT(*), COUNT(rating)\nFROM orders WHERE status = 'paid'\nGROUP BY channel;"),
    task('returning', 'da-3-3', 'Повторные покупки',
         'Сколько клиентов оплатили хотя бы два заказа за весь период? Верните одно число.',
         "SELECT customer_id, COUNT(*) AS n\nFROM orders WHERE status = 'paid'\nGROUP BY customer_id;",
         'Отфильтруйте группы с помощью HAVING. Внешним запросом посчитайте, сколько групп осталось.',
         """SELECT COUNT(*) FROM (
  SELECT customer_id FROM orders WHERE status = 'paid'
  GROUP BY customer_id HAVING COUNT(*) >= 2
) AS repeat_buyers;"""),
    task('promo', 'da-3-4', 'Пустой промокод',
         'Посчитайте все заказы без промокода за весь период. В выгрузке пропуск записан двумя способами — NULL и пустой строкой. Верните одно число.',
         'SELECT promo_code, COUNT(*) FROM orders GROUP BY promo_code;',
         "Превратите пустую строку в NULL с помощью NULLIF(promo_code, '').",
         "SELECT COUNT(*) FROM orders WHERE NULLIF(promo_code, '') IS NULL;"),
    task('referrals', 'da-3-4', 'Кто никого не пригласил',
         'Запрос не возвращает строк. Исправьте его так, чтобы получить номера всех клиентов, которые никого не пригласили. Каждый номер нужен один раз.',
         'SELECT customer_id FROM customers\nWHERE customer_id NOT IN (SELECT referrer_id FROM customers);',
         'Среди referrer_id есть NULL. Уберите его из подзапроса или проверьте отсутствие совпадений через NOT EXISTS.',
         """SELECT c.customer_id FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM customers r WHERE r.referrer_id = c.customer_id
);"""),
    task('refunds', 'da-3-4', 'Сначала оплатили, затем отменили',
         'Верните номера отменённых заказов, для которых в журнале есть хотя бы одна запись paid. Нужна одна строка на заказ.',
         "SELECT * FROM order_status_log ORDER BY changed_at LIMIT 8;",
         'Текущий статус хранится в orders. Проверку прошлого статуса вынесите в EXISTS.',
         """SELECT o.order_id FROM orders o
WHERE o.status = 'cancelled'
  AND EXISTS (SELECT 1 FROM order_status_log l
              WHERE l.order_id = o.order_id AND l.status = 'paid');"""),
    task('top', 'da-3-5', 'Лидер каждого канала',
         'Найдите самый дорогой оплаченный заказ каждого канала. При равенстве выберите меньший номер. Выведите канал, номер и сумму.',
         "SELECT channel, order_id, amount\nFROM orders WHERE status = 'paid'\nORDER BY amount DESC LIMIT 10;",
         'Пронумеруйте строки внутри канала функцией ROW_NUMBER. Оставьте первый номер в каждой группе.',
         """WITH ranked AS (
  SELECT channel, order_id, amount,
    ROW_NUMBER() OVER (PARTITION BY channel ORDER BY amount DESC, order_id) AS rn
  FROM orders WHERE status = 'paid'
)
SELECT channel, order_id, amount FROM ranked WHERE rn = 1;"""),
    task('running', 'da-3-5', 'Накопленная выручка',
         'За каждый день с продажами с 1 по 7 марта 2026 года покажите дату и накопленную с начала марта выручку. Учитывайте только оплаченные заказы. Даты расположите по возрастанию.',
         "SELECT order_date, amount FROM orders\nWHERE order_date BETWEEN '2026-03-01' AND '2026-03-07';",
         'Сначала посчитайте выручку по дням. Внешним SUM с окном сложите итоги от первой строки до текущей.',
         """WITH days AS (
  SELECT order_date, SUM(amount) AS revenue FROM orders
  WHERE status = 'paid' AND order_date BETWEEN '2026-03-01' AND '2026-03-07'
  GROUP BY order_date
)
SELECT order_date, SUM(revenue) OVER (ORDER BY order_date)
FROM days ORDER BY order_date;""", ordered=True),
    task('changes', 'da-3-5', 'Разница со вчерашним итогом',
         'Сравните суммы оплаченных заказов по дням с 1 по 7 марта 2026 года. Покажите дату и разность между выручкой дня и предыдущего дня продаж. В первой строке оставьте NULL. Упорядочьте даты по возрастанию.',
         "SELECT order_date, SUM(amount) AS revenue\nFROM orders WHERE status = 'paid'\nGROUP BY order_date ORDER BY order_date;",
         'Ограничьте период до расчёта LAG. Вычтите предыдущую сумму из текущей.',
         """WITH days AS (
  SELECT order_date, SUM(amount) AS revenue FROM orders
  WHERE status = 'paid' AND order_date BETWEEN '2026-03-01' AND '2026-03-07'
  GROUP BY order_date
)
SELECT order_date, revenue - LAG(revenue) OVER (ORDER BY order_date)
FROM days ORDER BY order_date;""", ordered=True),
    task('receipts', 'bi-6-2', 'Откуда взялись лишние платежи',
         'После соединения позиций и платежей отчёт показывает 5 000 ₽. По таблицам items и payments верните для каждого заказа номер, стоимость товаров и полученную оплату. В обеих суммах каждый факт должен участвовать один раз. Поле "order" пишите в двойных кавычках.',
         'SELECT "order", SUM(qty * price), SUM(amount)\nFROM items JOIN payments USING ("order")\nGROUP BY "order";',
         'Сначала сверните items и payments по отдельности до одной строки на заказ. Только после этого соедините два результата.',
         """WITH goods AS (
  SELECT "order", SUM(qty * price) AS total FROM items GROUP BY "order"
), cash AS (
  SELECT "order", SUM(amount) AS paid FROM payments GROUP BY "order"
)
SELECT "order", total, paid FROM goods JOIN cash USING ("order");""", pack='checks'),
    task('audit', 'bi-10-1', 'Проверка перед публикацией',
         'Измените запрос так, чтобы он нашёл заказы, по которым orders.total отличается от суммы payments.amount после соединения с items. Покажите номер, исходный итог и завышенную сумму. Номер заказа хранится в поле "order".',
         'SELECT "order", total FROM orders;',
         'Воспроизведите ошибку в отдельном CTE и сравните его результат с orders.total по номеру заказа.',
         """WITH report AS (
  SELECT "order", SUM(amount) AS inflated
  FROM items JOIN payments USING ("order") GROUP BY "order"
)
SELECT "order", total, inflated
FROM orders JOIN report USING ("order")
WHERE total <> inflated;""", pack='checks')
]
