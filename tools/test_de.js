// Локальные проверки расчётных моделей DE. Нужен только Node.js.
// Запуск из корня репозитория: node tools/test_de.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const course = require('../engine/course.json');
const pages = course.blocks.find(b => b.key === 'de').topics.flatMap(t => t.pages).filter(p => p.file);
const normalized = s => String(s).replace(/\s+/gu, '');
let cases = 0, states = 0;

function model(page) {
  // Локальные доверенные исходники уроков. Берём именно те функции, которые использует страница.
  const file = path.join(__dirname, '..', 'pages', page.id, 'page.js');
  const src = fs.readFileSync(file, 'utf8');
  const exports = page.id === 'de-1-1' ? 'snapshot' : page.id === 'de-1-2' ? 'inspect' : 'ui, workshop';
  const marker = 'window.PAGE =';
  assert.ok(src.includes(marker), page.id);
  const code = src.replace(marker, 'window.test = {' + exports + '}; ' + marker);
  const context = { window: {} };
  vm.runInNewContext(code, context, {filename: file, timeout: 3000});
  return context.window.test;
}

function domain([key, label, initial, choices, max, step = 1]) {
  if (typeof initial === 'boolean') return [false, true];
  if (Array.isArray(choices)) return choices.map(([v]) => v);
  const min = choices;
  assert.ok(min <= initial && initial <= max && min < max && step > 0, label);
  const count = Math.floor((max - min) / step + 1e-6);
  const positions = [0, 1, Math.floor(count / 2), count];
  return [...new Set([initial, ...positions.map(i => min + i * step)])];
}

for (const page of pages) {
  const {snapshot, inspect, ui, workshop} = model(page);
  if (snapshot) {
    [4900,9360,6500].forEach((sum,i) => {
      assert.equal(snapshot(5+i).sum, sum);
      assert.equal(snapshot(5+i,true).sum, i===2 ? 9360 : sum);
      cases += 2;
    });
    continue;
  }
  if (inspect) {
    assert.equal(inspect(0).sum, 6500);
    assert.match(inspect(1).error, /1017/);
    assert.match(inspect(2).error, /1068/);
    assert.equal(inspect(3).cut, 10);
    assert.equal(inspect(4).sum, 9360);
    cases += 5;
    continue;
  }
  const {controls, render, tests} = workshop;
  assert.ok(controls.length >= 2 && tests.length >= 3, page.id);
  const defaults = Object.fromEntries(controls.map(c => [c[0],c[2]]));
  const keys = Object.keys(defaults);
  assert.equal(keys.length, controls.length, page.id);
  const ranges = controls.map(domain);
  function check(params, expected) {
    const label = page.id + ' ' + JSON.stringify(params);
    const output = render(params, ui);
    for (const field of ['view', 'result', 'why']) {
      assert.ok(output[field], label);
      assert.doesNotMatch(String(output[field]), /\b(?:NaN|undefined|Infinity)\b|\[object Object\]/, label);
    }
    if (expected !== undefined) {
      assert.ok(normalized(output.result).includes(normalized(expected)), label + ' → ' + output.result + ', ожидалось ' + expected);
      cases++;
    } else states++;
  }
  for (const [overrides, expected] of tests) {
    for (const key of Object.keys(overrides)) assert.ok(keys.includes(key), page.id + ' ' + key);
    check({...defaults,...overrides}, expected);
  }
  // Все переключатели, начало, середина и конец диапазона. Ограничиваем размер декартова произведения.
  const size = ranges.reduce((n, values) => n * values.length, 1);
  for (let j = 0; j < Math.min(size, 1000); j++) {
    let index = size > 1000 ? Math.round(j * (size - 1) / 999) : j;
    const params = {};
    ranges.forEach((values,i) => {
      params[keys[i]] = values[index % values.length];
      index = Math.floor(index / values.length);
    });
    check(params);
  }
}
console.log('Уроков DE — ' + pages.length + ', примеров с эталоном — ' + cases + ', дополнительных сочетаний — ' + states);
