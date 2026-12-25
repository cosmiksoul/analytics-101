// Читаем те же объекты PAGE, из которых движок рисует вопросы в браузере.
// В нескольких старых уроках варианты и пояснения вычисляются из данных.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const root = join(__dirname, '..');
const bank = {};
for (const id of JSON.parse(readFileSync(0, 'utf8'))) {
  const file = join(root, 'pages', id, 'page.js');
  const window = {};
  vm.runInNewContext(readFileSync(file, 'utf8'), {window}, {filename:file, timeout:5000});
  if (window.PAGE?.id !== id) throw new Error('Нет данных урока ' + id);
  bank[id] = window.PAGE.questions;
}
process.stdout.write(JSON.stringify(bank));
