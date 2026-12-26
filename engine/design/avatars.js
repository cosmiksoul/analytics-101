// Портреты для коллекции. В разметку попадают только готовые рисунки из этого набора.
(() => {
  'use strict';
  const names = Object.freeze({
    fox:'Лиса', owl:'Сова', cat:'Кот', panda:'Панда',
    rabbit:'Кролик', bear:'Медведь', penguin:'Пингвин', raccoon:'Енот'
  });
  const ink='#192346', milk='#fff9eb', pink='#ff8d8a';
  const path = (d,fill,stroke='none',w=2.6) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const line = (d,c=ink,w=2.6) => path(d,'none',c,w);
  const oval = (x,y,rx,ry,c,stroke='none',w=2.6) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`;
  const dot = (x,y,r,c,s,w) => oval(x,y,r,r,c,s,w);
  const pair = shape => shape+`<g transform="translate(100 0) scale(-1 1)">${shape}</g>`;
  const eye = (x,y,r=4.4) => oval(x,y,r,r*1.14,ink)+dot(x-1.1,y-1.6,r*.33,'white');
  const eyes = (x,y,r) => eye(x,y,r)+eye(100-x,y,r);
  const cheeks = (x,y,c=pink) => pair(oval(x,y,5.6,3,c));
  const smile = y => line(`M42 ${y}q4 5 8 0q4 5 8 0M50 ${y}v-4`,ink,2.4);
  const nose = (y,c=ink) => path(`M44 ${y}c0-3 12-3 12 0q0 3-6 6q-6-3-6-6`,c);
  const portrait = (bg,art) =>
    `<svg aria-hidden="true" viewBox="0 0 100 100" stroke-linecap="round" stroke-linejoin="round">${dot(50,50,50,bg)}${art}</svg>`;

  const icons = {
    fox: portrait('#b8dbff',
      path('M17 44Q14 31 19 16Q25 14 39 28Q50 25 61 28Q75 14 81 16Q86 31 83 44L91 56L85 55L89 63L64 78Q50 89 36 78L11 63L15 55L9 56Z','#ff762f',ink)
      +pair(path('M21 39L22 22L33 32Z',ink)+path('M23 38L24 28L30 33Z','#ffad8b'))
      +path('M14 62Q26 57 34 61Q47 64 50 71Q53 64 66 61Q74 57 86 62L63 77Q50 87 37 77Z',milk)
      +pair(path('M27 44Q30 37 38 40Q35 45 27 44',milk))
      +eyes(33,53)+cheeks(25,62,'#ffb085')+nose(65)+smile(73)),

    owl: portrait('#ffdb85',
      path('M18 45Q14 36 14 23Q24 29 32 25Q50 17 68 25Q76 29 86 23Q86 36 82 45Q90 81 50 86Q10 81 18 45','#8b4937',ink)
      +path('M46 40L38 30L47 33L50 28L53 33L62 30L54 40Z','#ffb354')
      +path('M22 60Q50 40 78 60Q76 80 50 84Q24 80 22 60',milk)
      +line('M36 72l4 4 4-4M56 72l4 4 4-4','#d78751',2.8)
      +path('M42 60L50 55L58 60L50 70Z','#ffad26',ink,2)
      +line('M12 47L88 47',ink,4)
      +pair(dot(31,50,17.4,'#fff8dd',ink,4)+line('M20 46Q22 40 29 39','#fabd52',3.3))
      +eyes(32,51,6)),

    cat: portrait('#aceddc',
      path('M17 44Q16 28 21 17Q30 16 40 27Q50 25 60 27Q73 15 79 17Q85 31 83 44C98 68 77 82 50 82S2 68 17 44Z','#536898',ink)
      +pair(path('M22 38L24 23Q31 27 34 32Z','#ffb2b1'))
      +path('M39 29L44 39L45 28L55 28L56 39L61 29Q50 26 39 29M47 28L50 42L53 28',ink)
      +pair(oval(33,52,8.5,9,'#ffda6d'))
      +eyes(33,52,4.1)
      +pair(oval(44,68,11,8,'#d7eaff')+line('M23 61L9 57M23 67L10 69',ink,2.6))
      +smile(68)+nose(60,'#ff9288')),

    panda: portrait('#8cdec3',
      pair(dot(25,31,13,ink)+dot(25,31,7,'#47527a'))
      +path('M16 53C18 33 32 24 50 24S82 33 84 53C91 74 71 83 50 83S9 74 16 53Z','#fff',ink)
      +pair(path('M24 49C33 35 46 41 43 53C41 65 21 68 22 55Z',ink))
      +pair(dot(35,50,3.8,'#f5fcff')+dot(36,51,2,ink))
      +cheeks(27,66,'#ffafb1')+smile(69)+nose(61)
      +path('M57 29Q58 13 74 13Q72 26 57 29Z','#72d657',ink,2.3)
      +path('M57 29Q45 27 44 17Q57 16 57 29Z','#bcf47f',ink,2.3)),

    rabbit: portrait('#ffc6d9',
      path('M30 43C8 6 35 0 43 36L55 35C62-3 89 8 70 43Q84 50 83 65C80 92 20 92 17 65Q16 50 30 43Z',milk,ink)
      +path('M32 40Q22 18 28 18Q33 17 38 37ZM60 36Q64 16 71 16Q76 17 65 39Z','#ff999e')
      +eyes(35,57)+cheeks(28,66)
      +path('M46 69H54V77Q50 79 46 77Z','white',ink,1.8)
      +line('M50 71V77',ink,1.5)+smile(69)+nose(61,'#eb6982')),

    bear: portrait('#aac3ff',
      pair(dot(26,30,13.7,'#cf773d',ink)+dot(26,30,7.8,'#904428'))
      +path('M16 55Q18 24 50 24Q82 24 84 55C90 76 72 84 50 84S10 76 16 55Z','#dc8746',ink)
      +oval(50,66,19,14,'#ffe0ae')
      +pair(line('M26 39Q32 35 37 38','#763d2b',3))
      +line('M12 49H18M43 50Q50 45 57 50M82 49H88',ink,4)
      +pair(path('M17 46Q17 42 21 42H40Q45 42 45 47L44 55Q43 62 35 62H28Q20 62 19 55Z','#fff2ce',ink,3.4))
      +eyes(33,52,4.1)+smile(71)+nose(62)),

    penguin: portrait('#c8b7ff',
      path('M19 54C19 28 31 20 44 20L40 14Q50 15 54 21L59 16L60 23Q81 27 81 54C94 89 6 89 19 54Z','#263861',ink)
      +path('M22 61C22 30 43 27 50 46C57 27 78 30 78 61C78 83 22 83 22 61Z','white')
      +eyes(36,53,4)+cheeks(31,61)
      +path('M41 62Q50 53 59 62Q50 77 41 62Z','#ffb230',ink,2)
      +path('M24 71Q50 82 76 71Q85 76 76 83Q50 93 24 83Q15 76 24 71Z','#ff6646',ink)
      +line('M31 76L29 83M66 77L68 83','#ffbf65',4)),

    raccoon: portrait('#ffbe96',
      pair(path('M18 41Q14 28 20 20Q30 17 42 29Z','#93acbf',ink)+path('M22 36L22 24Q28 24 34 30Z',ink))
      +path('M11 56L21 40Q29 28 43 26L39 20L48 23L52 16L55 25Q74 28 79 40L89 56L83 57L90 63Q50 102 10 63L17 57Z','#9bb3c8',ink)
      +path('M13 63L29 48Q40 44 50 53Q60 44 71 48L87 63Q50 98 13 63Z',milk)
      +pair(path('M14 55Q30 33 50 51L50 59Q39 58 34 69Q24 68 14 55Z',ink)
        +path('M23 44Q29 34 41 39L39 43Q30 39 23 44',milk)
        +dot(33,54,4.8,'#ffd678')+dot(34,54,3,ink)+dot(32,52,1.5,'white'))
      +nose(63)+smile(71))
  };
  const icon = id => typeof id==='string' && Object.hasOwn(icons,id) ? icons[id] : '';
  window.CourseAvatars = Object.freeze({names,icon});
})();
