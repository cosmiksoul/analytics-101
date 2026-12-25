"""Данные страницы «Моё обучение». Подписи и результаты берутся из текущих уроков."""
from tools.learning import question_bank
from tools import design
from tools.learning_paths import compile_paths


def dashboard(course, catalog):
    modules = {b['key']: design.short_name(b) for b in course['blocks'] if b['ready']}
    lessons = {p['id']: dict(id=p['id'], file=p['file'], title=p['title'], num=p['num'],
                             mod=b['key'], topic=t['name'], minutes=p.get('minutes') or 0,
                             optional=bool(p.get('optional')))
               for b in course['blocks'] for t in b['topics'] for p in t['pages'] if p.get('file')}
    bank = question_bank(tuple(lessons))
    routes, _ = compile_paths(course)
    paths = {key: dict(title=route['title'], stages=[s['ids'] for s in route['stages']])
             for key, route in routes.items()}
    for pid, row in lessons.items():
        row['sections'] = catalog[pid]['sections']
        row['questions'] = {}
        for key, q in bank[pid].items():
            correct = [i for i, o in enumerate(q['opts']) if len(o) > 1 and o[1]]
            if len(correct) != 1 or len(q['opts']) != catalog[pid]['choices'][key]:
                raise ValueError(f'Проверьте варианты {pid} {key}')
            row['questions'][key] = [correct[0], len(q['opts']), q['sec']]
        if row['questions'].keys() != catalog[pid]['choices'].keys():
            raise ValueError(f'Вопросы из материалов не совпали с уроком {pid}')
    return dict(lessons=lessons, modules=modules, paths=paths)
