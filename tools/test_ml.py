"""Проверка трёх уроков ML 01 после сборки сайта. Запуск из корня: python tools/test_ml.py.
Нужны Playwright и Chromium. Проверки виджетов и ZIP используют данные из материалов.
"""
import csv
import json
from pathlib import Path
from statistics import median, mean
import subprocess
import sys
import tempfile
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

SITE = Path(__file__).resolve().parents[1] / 'site'
PAGES = sorted(SITE.glob('ml-1-*.html'))[:3]
assert len(PAGES) == 3, 'Сначала соберите сайт'
MATERIAL = SITE / 'materials'


def rows(index, name):
    with (MATERIAL / PAGES[index - 1].stem / name).open(encoding='utf-8') as file:
        return list(csv.DictReader(file))


def check_archive(page, path):
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        with page.expect_download() as request:
            page.locator('#mat .mat-all a').click()
        request.value.save_as(tmp / 'lesson.zip')
        with ZipFile(tmp / 'lesson.zip') as archive:
            assert archive.testzip() is None
            archive.extractall(tmp)
        folder = tmp / path.stem
        assert (folder / (path.stem + '.md')).read_text('utf-8').startswith('# ')
        assert (folder / 'practice.md').exists()
        for name in ('example1', 'example2', 'solution'):
            output = subprocess.run([sys.executable, name + '.py'], text=True, cwd=folder,
                                    capture_output=True, check=True).stdout.strip()
            if name != 'solution':
                key = 'demo' + name[-1]
                assert output == page.evaluate('k=>window.PAGE.code[k].out', key).strip()


def test_cutoff(page):
    data = rows(1, 'events.csv')
    got = page.evaluate("""() => {
        const mask=()=>Array.from(document.querySelectorAll('.scan input'));
        const ok=[];
        for (const t of ['18:10','18:15']){
            document.querySelector('[data-time="'+t+'"]').click();
            for(let i=0;i<32;i++){
                mask().forEach((el,j)=>el.checked=!!(i&(1<<j)));
                document.querySelector('[data-check]').click();
                ok.push([...document.querySelectorAll('.scan[data-ok]')].map(e=>e.dataset.ok==='true'));
            }
        }
        return ok;
    }""")
    expected = [[bool(i & 1 << j) == (r['available'] <= t) for j, r in enumerate(data)]
                for t in ('18:10', '18:15') for i in range(32)]
    assert got == expected
    page.locator('[data-reset]').click()
    assert page.locator('.scan input:checked').count() == 0
    return len(got)


def n(v):
    return str(round(float(v), 2)).removesuffix('.0').replace('.', ',')


def test_errors(page):
    data = rows(2, 'train.csv')
    assert data == rows(3, 'deliveries.csv')[:10]
    count = 0
    for full in (0, 1):
        for delay in (False, True):
            page.locator(f'[data-all="{full}"]').click()
            page.locator('[data-delay]').set_checked(delay)
            ys = [90 if delay and row['order_id'] == '412' else int(row['minutes'])
                  for row in data if full or float(row['km']) >= 3]
            got = page.evaluate("""() => {
                const slider=document.querySelector('.ml-lab input[type=range]');
                const result=[];
                for(let k=150;k<=600;k++){
                    slider.value=String(k/10);
                    slider.dispatchEvent(new Event('input'));
                    result.push([document.querySelector('.outcome').textContent,
                                 document.querySelector('.outcome').classList.contains('good')]);
                }
                return result;
            }""")
            minimum = sum(abs(v - median(ys)) for v in ys)
            for x, (label, good) in enumerate(got, 150):
                total = sum(abs(10*y - x) for y in ys) / 10
                assert label.startswith(f'Сумма {n(total)} мин. MAE {n(total/len(ys))} мин.'), label
                assert good == (total == minimum)
                count += 1
            for key, fn in [('mean', mean), ('med', median)]:
                page.locator(f'[data-mode="{key}"]').click()
                assert page.locator('.guess').inner_text() == n(fn(ys)) + ' мин'
    page.locator('[data-reset]').click()
    assert page.locator('.guess').inner_text() == '32 мин'
    return count


def test_holdout(page):
    data = rows(3, 'deliveries.csv')
    assert len(data) == 20
    assert [r['dispatch'] for r in data] == sorted(r['dispatch'] for r in data)
    train = data[:10]
    near = lambda r: float(r['km']) < 3
    common = median([int(r['minutes']) for r in train])
    by_zone = {s: median([int(r['minutes']) for r in train if near(r) == s]) for s in (False, True)}
    assert (common, by_zone[True], by_zone[False]) == (29, 22, 38)
    count = 0
    for decision in ('base', 'model'):
        page.locator('[data-reset]').click()
        assert page.locator('[data-open]').is_disabled()
        for j, part in enumerate((data[10:16], data[16:])):
            if j:
                page.locator(f'input[value="{decision}"]').check()
                page.locator('[data-open]').click()
                assert page.locator('[data-open]').is_disabled()
                assert page.locator('.decision :disabled').count() == 2
            for option in (1, 2, 0):
                page.locator(f'[data-filter="{option}"]').click()
                chosen = [r for r in part if not option or near(r) == (option == 1)]
                a = [abs(int(r['minutes']) - common) for r in chosen]
                b = [abs(int(r['minutes']) - by_zone[near(r)]) for r in chosen]
                assert [int(x) for x in page.locator('.meter.old').all_text_contents()] == a
                assert [int(x) for x in page.locator('.meter.fresh').all_text_contents()] == b
                assert page.locator('.avg span').all_text_contents()[1:] == [n(mean(a)), n(mean(b))]
                count += 1
    return count


def main():
    report = {}
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for width in (320, 360, 390, 768, 1366):
            page = browser.new_page(viewport={'width': width, 'height': 850}, reduced_motion='reduce',
                                    color_scheme='dark' if width in (320, 390) else 'light')
            page.set_default_timeout(7000)
            page.route('https://**/*', lambda request: request.abort())
            page.on('pageerror', lambda e: errors.append(str(e)))
            for index, path in enumerate(PAGES, 1):
                page.goto(path.as_uri())
                page.wait_for_selector('#sc-html svg')
                assert page.evaluate('document.documentElement.scrollWidth') == width
                assert page.locator('.sc-sg').count() == 8
                for step in range(8):
                    page.locator('.sc-sg').nth(step).evaluate('s => s.click()')
                    page.evaluate('() => new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
                    problems = page.evaluate("""() => {
                        const root=document.querySelector('.sc-stage').getBoundingClientRect();
                        const labels=[...document.querySelectorAll('#sc-html text')];
                        return labels.filter(l=>{const r=l.getBoundingClientRect();
                            return r.left<root.left-1 || r.right>root.right+1 || r.top<root.top-1 ||
                            r.bottom>document.querySelector('.sc-foot').getBoundingClientRect().top+1;
                        }).map(l=>l.textContent)
                    }""")
                    assert not problems, (width, index, step, problems)
                if width in (320, 1366):
                    assert page.locator('.check').count() == 6
                    for block in page.locator('.check').all():
                        correct = page.evaluate('id=>PAGE.questions[id].opts.findIndex(o=>o[1])',block.get_attribute('data-q'))
                        choice = correct if width == 1366 else (correct + 1) % 3
                        block.locator('.choice').nth(choice).click()
                        assert block.locator('.right' if width == 1366 else '.wrong').count() == 1
                        assert block.locator('.fb').inner_text()
                if width == 1366:
                    check_archive(page, path)
                    report[path.stem] = (test_cutoff, test_errors, test_holdout)[index-1](page)
            page.close()
            print('Ширина', width, '· 24 шага',flush=True)
        browser.close()
    assert not errors,errors
    print(json.dumps(report,ensure_ascii=False))


if __name__ == '__main__':
    main()
