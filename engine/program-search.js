/* На главной переиспользуем ссылки из программы, включая переходы к терминам. */
(() => {
  'use strict';
  window.A101.programSearch = lessons => {
    const {tasks,cases,labs} = window.A101.search;
    const results = document.getElementById('searchResults');
    let rows, search;
    function add(parent, tag, cls, text) {
      const el = document.createElement(tag);
      el.className = cls;
      el.textContent = text;
      parent.append(el);
      return el;
    }
    // Сами ссылки переезжают в выдачу. При сбросе возвращаем их в исходные главы.
    function clear() {
      if (results.hidden) return;
      for (const {p,slot} of rows) if (p.link.parentElement !== slot) {
        p.link.href = p.link.getAttribute('href').split('#')[0];
        p.link.querySelector('.term-hit')?.remove();
        delete p.link.querySelector('.lesson-num').dataset.module;
        slot.append(p.link);
      }
      results.replaceChildren();
      results.hidden = true;
    }
    function render(raw, allowed, bookmarks, practice) {
      if (!search) {
        rows = Object.values(lessons).map(p => ({
          p, slot:p.link.parentElement, mod:p.link.closest('.subject').dataset.key,
          label:p.label + ' ' + p.mod, chapter:p.unit, terms:JSON.parse(p.link.dataset.terms), task:tasks[p.id]
        }));
        search = window.A101.searchIndex(rows, cases, labs);
      }
      const {hits, correction} = search(raw, allowed, bookmarks);
      let count = 0, trainers = 0;
      for (const {row, term, item, byTask, step, trainer, lab} of hits) {
        const li = add(results, 'li', trainer ? 'trainer-hit' : item ? 'case-hit' : 'lesson-hit', '');
        if (trainer) {
          trainers++;
          const a = add(li, 'a', 'case-link', '');
          a.href = trainer.href;
          add(a,'span','lesson-num','Тренажёр');
          const title = add(a,'span','lesson-name',trainer.title);
          if (trainer !== lab) add(title,'span','term-hit',lab.title);
          continue;
        }
        if (item) {
          const a = add(li, 'a', 'case-link', '');
          a.href = 'cases.html?case=' + item.key;
          add(a,'span','lesson-num','Кейс');
          add(a,'span','lesson-name',item.title);
          continue;
        }
        count++;
        const {p,mod,task} = row, a = p.link;
        a.querySelector('.lesson-num').dataset.module = mod.toUpperCase();
        if (step) add(a.querySelector('.lesson-name'),'span','term-hit','В кейсе · ' + step);
        if (term) {
          const en = term.en && term.en !== term.name ? ' · ' + term.en : '';
          add(a.querySelector('.lesson-name'),'span','term-hit','К термину «' + term.name + '»' + en);
          a.href = a.getAttribute('href') + '#term-' + term.anchor;
        }
        li.append(a);
        if (task) {
          const link = add(li,'a','practice-hit','Практика →');
          link.href = practice(p);
          link.setAttribute('aria-label','Практика · ' + p.label + ' ' + p.num + ' ' + p.title);
          if (byTask) add(li,'p','task-excerpt',task);
        }
      }
      results.hidden = false;
      return {count, trainers, cases:hits.length - count - trainers, correction};
    }
    return {clear, render};
  };
})();
