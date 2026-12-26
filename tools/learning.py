"""Сборка трёх учебных страниц. Все пути, темы и тексты берём из учебника."""
import html
import json
import re
import subprocess
from functools import lru_cache
from pathlib import Path

from tools import design
from tools.learning_paths import compile_paths

ROOT = Path(__file__).resolve().parents[1]
ENGINE = ROOT / 'engine'
MATERIALS = ROOT / 'dist' / 'materials'
esc = html.escape
TITLES = {'paths': 'Маршруты', 'review': 'Повторение', 'practice': 'Практика'}
ICONS = {
    'paths': '<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="5" r="2.5"/>'
             '<path d="M7.5 18H16a3.3 3.3 0 0 0 0-6.6H8a3.2 3.2 0 0 1 0-6.4h8.5"/>',
    'review': '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6M9 13l2 2 5-6"/>',
    'practice': '<path d="m7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18"/>',
}


def read(path):
    return path.read_text(encoding='utf-8')


def shortcuts(active=''):
    out = []
    for key, title in TITLES.items():
        attr = ' aria-current="page"' if key == active else ''
        out.append(f'<a href="{key}.html"{attr}><svg aria-hidden="true" viewBox="0 0 24 24">{ICONS[key]}</svg>{title}</a>')
    return '<nav class="study-nav" aria-label="Учебные разделы">' + ''.join(out) + '</nav>'


def catalog(course):
    return {p['id']: dict(id=p['id'], file=p['file'], title=p['title'], num=p['num'], minutes=p['minutes'],
                          module=b['key'], topic=b['key'] + '-' + t['n'], name=t['name'])
            for b in course['blocks'] for t in b['topics'] for p in t['pages'] if p.get('file')}


@lru_cache(maxsize=1)
def question_bank(ids):
    # Скрипт использует только встроенные модули Node. В вопросах встречаются результаты расчётов JS.
    result = subprocess.run(['node', str(ROOT / 'tools' / 'lesson_questions.cjs')],
                            input=json.dumps(ids).encode(), stdout=subprocess.PIPE, check=True)
    return json.loads(result.stdout)


def saved_option_id(question, index):
    # Редакторы могут менять порядок показа, сохраняя исходные номера в optionIds.
    ids = question.get('optionIds')
    if ids is None:
        return index
    if (not isinstance(ids, list) or not all(type(i) is int for i in ids)
            or sorted(ids) != list(range(len(question['opts'])))):
        raise ValueError(f"Неверные optionIds {ids} у вопроса {question['q']}")
    return ids[index]


def quizzes(lessons, article):
    bank = question_bank(tuple(lessons))
    result = {}
    for pid in lessons:
        markup = article(pid)
        sections = {s: [anchor, html.unescape(title)] for s, title, anchor in re.findall(
            r'<section [^>]*data-sec="([^"]*)"[^>]*data-title="([^"]*)"[^>]*>\s*<h2 id="([^"]+)"', markup)}
        if set(bank[pid]) != set(re.findall(r'data-q="([^"]+)"', markup)):
            raise ValueError(f'{pid}: проверьте список вопросов')
        quiz = {}
        for key, q in bank[pid].items():
            correct = [i for i, opt in enumerate(q['opts']) if len(opt) > 1 and opt[1]]
            if len(correct) != 1 or q['sec'] not in sections:
                raise ValueError(f'{pid}, {key}: проверьте ответ и раздел')
            anchor, title = sections[q['sec']]
            if q['sec'] == 'check':
                anchor = 'question-' + key
                title += ', вопрос ' + key[1:]
            quiz[key] = dict(text=q['q'], options=[opt[0] for opt in q['opts']], correct=correct[0],
                             correctId=saved_option_id(q, correct[0]),
                             section=[anchor, title], why=q['why'], code=q.get('code', ''))
        result[pid] = quiz
    return result


# Время на задание без установки программ. Каждая позиция соответствует уроку главы.
# 1 — короткая проверка, 2 — самостоятельный расчёт, 3 — разбор случая, 4 — проект.
WORKLOAD = {
    'team': '111 112 122 122 222 224',
    'da': '2122 1223 12223 112 112 12222 123 1123 2223 223 22323',
    'bi': '111 1111 11121 1122 1122 1223 1222 1222 1223 1222 1222 344',
    'de': '12 1222 12223 1222 12223 1222 1223 12223 1223 1223 1223 1223 1223 1223 344',
    'ml': '111 1222 12223 12223 12223 1223 1223 1223 1223 12223 12223 1223 123 122233 344',
    'ai': '111 1222 1222 12223 1222 12223 1223 1223 1223 1223 1223 1223 1223 1223 1223 344',
}


def workload(p):
    chapter, lesson = map(int, p['num'].split('.'))
    rows = WORKLOAD.get(p['module'], '').split()
    if chapter > len(rows) or lesson > len(rows[chapter - 1]):
        return 2
    return int(rows[chapter - 1][lesson - 1])


def paragraphs(text):
    """Текст из practice.md без HTML. Ответы держим под отдельным раскрытием."""
    def inline(line):
        return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', re.sub(r'`([^`]+)`', r'<code>\1</code>', esc(line)))
    result = []
    for line in text.splitlines():
        if line.startswith('## '):
            result.append('<h4>' + inline(line[3:]) + '</h4>')
        elif line.strip():
            result.append('<p>' + inline(re.sub(r'^- ', '• ', line)) + '</p>')
    return ''.join(result)


BROWSER_TASKS = {'da-1-2', 'bi-1-1', 'bi-1-2', 'bi-1-3', 'ai-1-1', 'ai-1-2', 'ai-1-3'}
BROWSER_TASKS.update(f'team-{chapter}-{unit}' for chapter in range(1, 7) for unit in range(1, 4))
# Данные, которые нужны только для расширенного примера из урока.
EXTRA_DATA = {'da-3-3', 'da-3-4', 'da-4-2', 'da-6-5', 'da-7-1', 'da-8-4', 'da-9-4'}


def practice_guides(lessons):
    guides = {}
    for path in sorted((ENGINE / 'practice-guides').glob('*.tsv')):
        for i, line in enumerate(read(path).splitlines(), 1):
            fields = line.split('\t')
            if len(fields) != 5 or not all(f.strip() for f in fields):
                raise ValueError(f'{path}:{i}: нужны код, действие, результат, проверка и первый шаг')
            pid, action, result, check, start = fields
            if pid in guides or pid not in lessons or lessons[pid]['module'] != path.stem:
                raise ValueError(f'{path}:{i}: повтор или неверный код {pid}')
            guides[pid] = dict(action=action, result=result, check=check, start=start)
    if set(lessons) != set(guides):
        raise ValueError(f'Нет инструкций к заданиям: {sorted(set(lessons) - set(guides))}')
    return guides


def practice(lessons):
    materials = json.loads(read(MATERIALS / 'index.json'))
    guides = practice_guides(lessons)
    da = {}
    for line in read(ENGINE / 'da-practice.tsv').splitlines():
        num, filename, task = line.split('\t')
        da[num] = (filename, task)
    tasks = {}
    for pid, p in lessons.items():
        entry = materials['pages'][pid]
        names = [f['name'] for f in entry['files']]
        if 'practice.md' in names:
            body = read(MATERIALS / p['file'] / 'practice.md').split('\n', 1)[1].strip()
            # В архиве эти подсказки нужны. На карточке запуск и сверка имеют свои разделы.
            prompt, _, last = body.rpartition('\n\n')
            if prompt and last.startswith(('Попробуйте решить задачу по таблицам или на странице урока.',
                                           'Выполните задание сначала в уроке или на бумаге.',
                                           'Запишите, какого результата вы ожидаете и почему. Проверьте свою догадку расчётом.',
                                           'Прежде чем запускать программу, запишите, какой результат вы ожидаете и почему.',
                                           'Запишите, какой результат вы ожидаете и почему. Проверьте себя в интерактивном примере')):
                body = prompt
        elif p['module'] == 'da' and p['num'] in da:
            filename, task = da[p['num']]
            if not any(n == filename or n.startswith(filename + '/') for n in names):
                raise ValueError(f'{pid}: не найден файл для практики {filename}')
            body = task
        else:
            raise ValueError(f'{pid}: не найдено условие задания')
        if pid in BROWSER_TASKS:
            # Вторая часть этих памяток описывает только CSV из дополнительного архива.
            if p['module'] in ('bi', 'ai'):
                body = body.partition('\n\n')[0]
            body = body.replace('Найдите в orders.csv два заказа', 'Найдите в интерактиве два заказа')
        parts = re.split(r'^## (?:Разбор|Решение)\s*$', body, maxsplit=1, flags=re.M)
        # В задачах на постановку вопроса читатель сначала формулирует его сам.
        start, reply, tail = parts[0].partition('\n## Ответ заказчика\n')
        content = paragraphs(start)
        if reply:
            answer, next_heading, rest = tail.partition('\n## ')
            content += '<details class="solution clarification"><summary>Прочитать ответ заказчика</summary>'
            content += paragraphs(answer) + '</details>' + paragraphs(next_heading.lstrip() + rest)
        solution = ''
        if pid == 'de-1-2':
            # В архиве все прогнозы идут до разбора. На сайте каждый опыт можно сверить отдельно.
            def experiments(text):
                return re.split(r'^## (?=\d+\. )', text, flags=re.M)
            _, *prompts = experiments(parts[0])
            _, *answers = experiments(parts[1])
            content = paragraphs('Запишите сумму и дату среза из таблицы `daily`. В конце первого запуска '
                                 'скрипт сам имитирует сбой. Обратите внимание, когда появляется сообщение. '
                                 'Перед каждым новым запуском `python load.py` предскажите, изменится ли '
                                 'сумма оплат и удастся ли записать срез в витрину.')
            if len(prompts) != 3 or len(answers) != 3:
                raise ValueError('DE 1.2: нужны три опыта с разборами')
            for prompt, answer in zip(prompts, answers):
                if prompt.splitlines()[0] != answer.splitlines()[0]:
                    raise ValueError('DE 1.2: заголовок разбора не совпадает с опытом')
                content += paragraphs('## ' + prompt) + '<details class="solution"><summary>Сверить результат</summary>'
                content += paragraphs(answer.partition('\n')[2]) + '</details>'
        elif len(parts) == 2:
            solution = paragraphs(parts[1])
        elif pid == 'da-3-1':
            solution = paragraphs('Исходный запрос вернёт пять заказов. Первым идёт заказ 1191 на 18 390 ₽. '
                                  'Дальше идут 1112, 1041, 1052 и 1114. Если порядок другой, проверьте '
                                  '`WHERE status = \'paid\'` и `ORDER BY amount DESC, order_id`.')
        extensions = {Path(f).suffix for f in names}
        tools = [label for label, ext in [('SQL', {'.sql', '.sqlite'}), ('Python', {'.py', '.ipynb'}),
                                          ('Jupyter', {'.ipynb'}), ('CSV', {'.csv'}), ('JSON', {'.json'})]
                 if extensions & ext]
        browser = pid in BROWSER_TASKS
        if p['module'] == 'team' and browser:
            tools.insert(0, 'Браузер')
        downloads = [['Дополнительно · файлы урока' if browser else 'Скачать файлы урока', entry['zip']]]
        for data in entry.get('shared', []):
            label = 'Дополнительно' if pid in EXTRA_DATA else 'Нужно для задания'
            downloads.append([label + ' · ' + data, materials['data'][data]['zip']])
        tasks[pid] = dict(**guides[pid], body=content, solution=solution, files=names, tools=tools,
                          downloads=downloads, level=workload(p), browser=browser,
                          requirements='requirements.txt' in names)
    return tasks


def compact_paths(course):
    routes, _ = compile_paths(course)
    return {key: dict(title=route['title'], stages=[s['ids'] for s in route['stages']])
            for key, route in routes.items()}


def task_prompts(tasks):
    # В поиск попадает условие без разбора, ссылок на архив и служебных разделов.
    prompts = {}
    for pid, row in tasks.items():
        text = re.split(r'<details|<h4>|<p>Начните с <code>', row['body'], maxsplit=1)[0]
        prompts[pid] = row['action'] + ' ' + ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', text)).split())
    return prompts


def study_pages(course, page, article, progress, tasks, search):
    lessons = catalog(course)
    modules = {b['key']: design.short_name(b) for b in course['blocks']}
    data = dict(paths={'routes': compile_paths(course)[0]},
                review={'quizzes': quizzes(lessons, article)},
                practice={'tasks': tasks, 'paths': compact_paths(course), 'search': search})
    pages = {}
    for key, extra in data.items():
        body = read(ENGINE / (key + '.html'))
        title = {'paths': 'Персональные маршруты', 'review': 'Работа над ошибками',
                 'practice': 'Каталог практики'}[key]
        filename = key + '.html'
        rows = lessons if key == 'review' else {
            pid: dict(row, sections=list(progress[pid]['sections'])) for pid, row in lessons.items()}
        pages[filename] = page(f'{title} · {course["title"]}', title, body,
                               cls='study ' + key, share_path=filename,
                               study_data=dict(modules=modules, lessons=rows, **extra))
    return pages


def stage_counts(course):
    # compile_paths adds the DA project when its lessons are published.
    routes, _ = compile_paths(course)
    return {key: len(route['stages']) for key, route in routes.items()}
