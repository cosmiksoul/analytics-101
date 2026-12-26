"""Короткий каталог наград. Идентификаторы совпадают с ключами прогресса."""
import json
import subprocess
from html import escape
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[1] / 'engine'


def award_helpers():
    source = ENGINE.parent / 'supabase/functions/course-sync/awards.js'
    return source.read_text('utf8').replace('export function ', 'function ')


def install(folder, course, paths, labs):
    chapters, files, modules = {}, {}, {}
    for block in course['blocks']:
        # A local pilot has no public awards until the full module is available.
        if not block['ready'] or any(not p.get('file') for t in block['topics'] for p in t['pages']):
            continue
        key = block['key']
        modules[key] = block['name']
        for topic in block['topics']:
            lessons = {p['id']: p['file'] for p in topic['pages'] if p.get('file')}
            if lessons:
                chapters[key + '-' + topic['n']] = [topic['name'], list(lessons)]
                files.update(lessons)
    catalog = dict(modules=modules, chapters=chapters, files=files, paths=paths, labs=labs,
                   done=course['storageKey'])
    code = award_helpers() + '\n' + '\n'.join((ENGINE / f).read_text('utf8') for f in ('medals.js', 'badges.js'))
    data = json.dumps(catalog, ensure_ascii=False, separators=(',', ':'))
    (folder / 'design' / 'badges.js').write_text(
        "(() => {\n'use strict';\nconst catalog = " + data + ";\n" + code + "\n})();\n", 'utf8')


def public_pages(site, design, share_meta, favicon):
    """Render the same medals without accessing any reader's profile."""
    catalog = subprocess.run(['node', str(ENGINE.parent / 'tools/public_badges.cjs'),
                              str(site / 'design/badges.js'), str(site / 'design/profile-catalog.js')],
                             check=True, stdout=subprocess.PIPE, encoding='utf8')
    for b in json.loads(catalog.stdout):
        key = b['id']
        name = f'badge-{key}.html'
        title = b['title'] + ' · Награда курса «Аналитика 101»'
        desc = b['caption'] + '. ' + b['detail']
        cover = f'design/badge-cards/{key}.png'
        if not (site / cover).is_file():
            raise SystemExit(f'Нет обложки {cover}. Запустите node tools/render_badge_cards.cjs')
        social = share_meta(name, title, desc, cover=(cover, b['caption'] + ' · ' + b['title']))
        button = {'consent': 'Настройки статистики', 'survey': 'К опросу', 'map': 'К карте знаний'}.get(key)
        if not button:
            button = 'К заданию' if b['group'] == 'practice' and key != 'first' else 'Открыть урок'
        yield name, f'''<!doctype html>
<html lang="ru" prefix="og: https://ogp.me/ns#" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{favicon}<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
{social}{design.head('badge')}</head>
<body data-screen="badge">
{design.NAV}
<main class="public-badge">
  <div class="emblem {b['tone']}">{b['svg']}</div>
  <section>
    <p class="badge-type">{escape(b['caption'])}</p>
    <h1>{escape(b['title'])}</h1>
    <h2>Как получить награду</h2>
    <p>{escape(b['detail'])}</p>
    <div class="public-actions">
      <a class="btn accent" href="{escape(b['link'])}">{button} →</a>
      <button type="button" class="btn ghost" data-share-badge="{key}" data-share-title="{escape(b['title'])}">Поделиться</button>
    </div>
    <a class="my-awards" href="personal.html#badges">Моя коллекция наград →</a>
  </section>
</main>
<footer><a href="index.html">Аналитика 101</a><a rel="license" href="license.html">Лицензия</a><a rel="privacy-policy" href="privacy.html">Конфиденциальность</a></footer>
</body></html>'''


def public_profile(design, share_meta, favicon, endpoint):
    title = 'Коллекция наград · Аналитика 101'
    desc = 'Медали за модули, значки за главы, практику и серии занятий в бесплатном учебнике по аналитике.'
    social = share_meta('profile.html', title, desc, cover=('design/collection-preview.png', title))
    return f'''<!doctype html>
<html lang="ru" prefix="og: https://ogp.me/ns#" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="referrer" content="no-referrer">
{favicon}<title>{title}</title>
<meta name="description" content="{desc}">
{social}{design.head('profile')}</head>
<body data-screen="profile">
{design.NAV}
<main id="publicCollection" data-endpoint="{escape(endpoint)}">
  <noscript>Чтобы открыть коллекцию, включите JavaScript в браузере.</noscript>
</main>
<footer><a href="index.html">Аналитика 101</a><a rel="license" href="license.html">Лицензия</a><a rel="privacy-policy" href="privacy.html">Конфиденциальность</a></footer>
</body></html>'''
