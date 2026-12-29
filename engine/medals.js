// Рисунки глав следуют порядку тем в программе. Векторная эмаль, кант и ленты.
const chapterArt = {
  da:'code grid sql math dice bell search chart signal coin split case'.split(' '),
  bi:'clock eye chart scale book grid target funnel screen check signal cup'.split(' '),
  de:'route tool sql search arrow stack grid gear shield folder wave chip lock cloud flag'.split(' '),
  ml:'compass scale line clock tree target dots wave heart network chat camera sound gear case'.split(' '),
  ai:'chat arrow case scale pencil search book folder tool route shield chip clock cloud eye flag'.split(' '),
  team:'people brief priority branch chat flag'.split(' ')
};
const ink = {
  da:['#2344b3','#638cff','#b1e9ff','#183578'],
  bi:['#bf441e','#ff8460','#ffe894','#8f3317'],
  de:['#00685d','#23c5ae','#cdffab','#075650'],
  ml:['#5934ab','#ac83ff','#ffc8eb','#452479'],
  ai:['#0068a3','#48c1f1','#c4f6fb','#133f78'],
  team:['#af205b','#f377a5','#ffd7cc','#762047']
};
const icons = {
  account:'M0-11A9 9 0 1 1-18-11A9 9 0 1 1 0-11ZM-25 18C-25 0 7 0 7 18ZM16-12V4M8-4H24',
  people:'M-16 18C-16-2 16-2 16 18ZM8-12A8 8 0 1 1-8-12A8 8 0 1 1 8-12ZM-24 11Q-24 1-15 0M-16-8A5 5 0 1 1-16-18M24 11Q24 1 15 0M16-8A5 5 0 1 0 16-18',
  brief:'M-9-17H-18V21H18V-17H9M-8-21H8V-12H-8ZM-8-2H8M-8 9H1M6 8L10 12 16 5',
  priority:'M-20 19V-18M-26-10L-20-18-14-10M-5-14H23M-5 0H15M-5 14H6',
  branch:'M-13-9V9M-13 9C-13-1 14 7 14-9M-7-15A6 6 0 1 1-19-15A6 6 0 1 1-7-15M-7 15A6 6 0 1 1-19 15A6 6 0 1 1-7 15M20-15A6 6 0 1 1 8-15A6 6 0 1 1 20-15',
  code:'M-10-14l-14 14 14 14M10-14L24 0 10 14M5-21-5 21',
  grid:'M-22-17H22V18H-22ZM-21-5H22M-21 7H22M-8-16V17M7-5V18',
  math:'M-22-11H-4M-13-20V-2M6-11H22M-20 3L-6 17M-6 3L-20 17M6 6H21M6 14H21',
  dice:'M-18-20H18Q21-20 21-16V16Q21 20 17 20H-17Q-21 20-21 16V-16Q-21-20-18-20ZM-11-10h.5M11-10h.5M0 0h.5M-11 10h.5M11 10h.5',
  bell:'M-24 16H24M-23 13C-6 13-13-18 0-18S6 13 23 13M0 13V6',
  search:'M11-6A16 16 0 1 1-21-6 16 16 0 1 1 11-6M7 6L23 22M-12-9L-7-13',
  chart:'M-23-20V19H24M-14 8V-1M-1 8V-13M12 8V-5M23 8V-19',
  signal:'M-24 0H-14L-8-16 2 19 9-9 15 0H24',
  coin:'M20 0A20 20 0 1 1-20 0 20 20 0 1 1 20 0M-5 10V-11H2Q12-11 10-4Q10 1 3 1H-9M-9 6H4',
  split:'M-22 0H-11C0 0-6-15 6-15H21M-12 0C0 0-6 15 6 15H21M14-22L21-15 14-8M14 8L21 15 14 22',
  case:'M-22-12H22V18H-22ZM-9-12V-20H9V-12M-22-3L-2 2 22-3M0-1V6',
  clock:'M20 0A20 20 0 1 1-20 0 20 20 0 1 1 20 0M0-13V1L10 6',
  eye:'M-25 0Q0-31 25 0-1 31-25 0ZM8 0A8 8 0 1 1-8 0 8 8 0 1 1 8 0',
  scale:'M-18-14H18M0-20V18M-10 18H10M-16-12L-24 5Q-16 12-8 5L-16-12M16-12L8 5Q16 12 24 5Z',
  book:'M0 19Q-10 11-23 14V-17Q-10-20 0-12 10-20 23-17V14Q10 11 0 19V-11',
  target:'M19-4A20 20 0 1 1 4-20M10-1A10 10 0 1 1 0-10M0 0L21-21M11-20V-11H21',
  funnel:'M-22-18H22L5 3V16L-5 22V3ZM-14-8H14',
  screen:'M-22-19H22V11H-22ZM-12 20H12M0 11V19M-14 3V-3M-4 3V-11M6 3V-6M15-10H16',
  check:'M-20-10L0-21 20-10V10L0 21-20 10ZM-10 0L-3 7 11-7',
  cup:'M-13-18H13V-5Q12 10 0 10T-13-5ZM-14-13H-23Q-23 2-12 1M14-13H23Q23 2 12 1M0 11V19M-11 20H11',
  route:'M-21-12H10Q21-12 21-3T11 6H-12M-6-1L-14 6-6 13M-18-19V-6',
  tool:'M-20 13L-2-5Q-3-22 11-20L5-12 13-5 21-12Q23 3 7 4L-11 22Z',
  sql:'M-20-13C-20-23 20-23 20-13S-20-3-20-13V13C-20 23 20 23 20 13V-13M-20 0C-20 10 20 10 20 0',
  arrow:'M-23 0H20M8-12L21 0 8 12M-18-12H-8M-18 12H-8',
  stack:'M-24-9L0-21 24-9 0 3ZM-23 1L0 13 23 1M-22 11L0 22 22 11',
  gear:'M0-21V-14M0 14V21M-21 0H-14M14 0H21M-15-15L-10-10M10 10L15 15M-15 15L-10 10M10-10L15-15M14 0A14 14 0 1 1-14 0A14 14 0 1 1 14 0M-2 0H2',
  shield:'M0-22Q9-16 19-16 22 10 0 22-22 10-19-16-9-16 0-22ZM-9 0L-2 7 9-6',
  folder:'M-22 17V-18H-5L1-11H21V17ZM-21-4H20',
  wave:'M-24-5Q-12-21 0-5T24-5M-24 9Q-12-7 0 9T24 9',
  chip:'M-16-16H16V16H-16ZM-5-5H5V5H-5ZM-8-22V-16M8-22V-16M-8 22V16M8 22V16M-22-8H-16M-22 8H-16M22-8H16M22 8H16',
  lock:'M-17-2H17V20H-17ZM-11-3V-11A11 11 0 0 1 11-11V-3M0 6V12',
  cloud:'M-13 13C-27 13-28-5-15-7-11-23 10-23 13-8C27-8 28 13 16 13ZM0 8V-5M-6 1L0-5 6 1',
  flag:'M-15 21V-20M-15-16C-4-27 7-6 20-17V3C8 14-5-6-15 4',
  compass:'M21 0A21 21 0 1 1-21 0 21 21 0 1 1 21 0M-11 11L-5-5 11-11 5 5Z',
  line:'M-20-19V19H22M-13 7L-3-6 7 1 20-16',
  tree:'M0 20V-18M0-5L-14-20M0 3L17-14M0 11L-18-4M0 12L17 2M-11 20H11',
  dots:'M-12-14h.1M-3-9h.1M-17-4h.1M8 15h.1M18 7h.1M5 5h.1M-16 15L14-18',
  heart:'M0 21L-18 3C-32-14-11-27 0-12 11-27 32-14 18 3Z',
  network:'M-19-14L18 0-19 14 0 0ZM0 0V-16M0 0V16',
  chat:'M-22-18H22V10H-4L-15 20V10H-22ZM-12-8H12M-12 1H4',
  camera:'M-22-11H-11L-6-19H6L11-11H22V17H-22ZM8 2A8 8 0 1 1-8 2 8 8 0 1 1 8 2',
  sound:'M-22-3V3M-12-12V12M0-21V21M12-8V8M22-4V4',
  pencil:'M-20 20L-17 8 10-19 20-9-7 18ZM3-12L13-2M-16 8L-7 17',
  flask:'M-9-20H9M-6-20V-4L-20 16Q-21 19-16 19H16Q21 19 20 16L6-4V-20M-11 5H11',
  bookmark:'M-15-20H15V21L0 10-15 21Z',
  play:'M-12-18L18 0-12 18Z'
};
let stamp=0;
function medal(b, show=false) {
  const full=b.earned||show, mega=b.group==='module', ch=b.group==='chapter';
  const [base,light,hi,deep]=ink[b.tone]||ink.da;
  const gold=full?'#ffbf43':'#c3cfe0', rim=full?'#864b1c':'#70839c';
  const id='pin'+(++stamp);
  const grad=(k,a,m,z)=>`<linearGradient id="${id+k}" x2=".28" y2="1"><stop stop-color="${a}"/><stop offset=".48" stop-color="${m}"/><stop offset="1" stop-color="${z}"/></linearGradient>`;
  const star='M0-6 1.8-2 6-1.6 3 1.4 3.8 6 0 4-3.8 6-3 1.4-6-1.6-1.8-2Z';
  const shell=mega ? 'M0-52 45-36V0Q44 35 0 54-44 35-45 0V-36Z':
    b.group==='path'?'M0-49 42-24V24L0 49-42 24V-24Z':
    ch?'M-41-21 Q-41-34-27-38L0-45 27-38Q41-34 41-21V20Q41 35 26 39L0 45-26 39Q-41 35-41 20Z':
    'M46 0A46 46 0 1 1-46 0 46 46 0 1 1 46 0';
  // Every module has its own illustration, even before the first unlock.
  const scene={
    da:`<path d="M-25 15h50" stroke="#fff"/><path fill="${hi}" d="M-20 13V0h9v13ZM-5 13V-9H4v22ZM10 13V-19h9v32Z"/><path d="M-23-8l13-10 7 2 14-11" fill="none" stroke="#fff"/><circle cx="11" cy="-27" r="3" fill="#ffe17a"/>`,
    bi:`<path fill="white" d="M-26-1Q0-35 26-1Q0 33-26-1Z"/><circle r="14" cy="-1" fill="${deep}"/><path d="M0-1V-15A14 14 0 0 1 14-1Z" fill="#ffcc57"/><path d="M0-1H14A14 14 0 0 1-8 10Z" fill="${light}"/><circle cx="-5" cy="-6" r="3" fill="white"/>`,
    de:`<path d="M-24 9 0-3 24 9 0 22Z" fill="${hi}"/><path d="M-24-2 0-14 24-2 0 11Z" fill="${light}"/><path d="M-24-13 0-25 24-13 0 0Z" fill="#fff"/><path d="M-9-13 0-18 9-13 0-8Z" fill="#ffcc5a"/>`,
    ml:`<path stroke="white" fill="none" d="M0-21-17-3 0 17 17-3ZM-17-3H17M0-21V17"/>${[[0,-21],[-17,-3],[17,-3],[0,17],[0,-3]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="6" fill="${i===4?'#ffcf51':i%2?'#fff':hi}"/>`).join('')}`,
    ai:`<rect x="-21" y="-17" width="42" height="32" rx="11" fill="white"/><rect x="-16" y="-10" width="32" height="18" rx="7" fill="${deep}"/><path d="M-7-4V1M7-4V1" stroke="${hi}" stroke-width="4"/><path d="M0-17V-24" stroke="white"/><circle cy="-25" r="4" fill="#ffe285"/>`,
    team:`<g fill="${hi}"><circle cx="-16" cy="-7" r="7"/><circle cx="16" cy="-7" r="7"/><path d="M-26 13V9Q-25-3-15 0H15Q25-3 26 9V13Z"/></g><circle cy="-13" r="9" fill="white"/><path d="M-14 17V11C-14-4 14-4 14 11V17Z" fill="white"/><path d="M-5 8L-1 12 6 5" fill="none" stroke="${base}" stroke-width="3.5"/>`,
    flame:`<path d="M-2-27C7-10-11-7-9-1L-17-8C-28 15-6 27 3 24 20 21 27 2 11-13L9-3Q9-22-2-27Z" fill="#ff9541"/><path d="M0 0Q-16 20 0 24 16 21 0 0" fill="#fff1a1"/>`
  };
  const path=icons[b.icon]||icons.book;
  const emblem=scene[b.icon]||`<path d="${path}" fill="none" stroke="#fff" stroke-width="4.3"/>`;
  const number=mega?b.mod.toUpperCase():b.number;
  const longLabel = mega && number.length>2;
  return `<svg class="medal-art${full?'':' unearned'}" viewBox="0 0 136 144" aria-hidden="true" focusable="false">
    <defs>${grad('g','#fffbe1',gold,rim)}${grad('b',light,base,deep)}</defs>
    <g transform="translate(68 66)" stroke-linejoin="round" stroke-linecap="round">
      ${mega?[-1,1].map(s=>`<g transform="scale(${s} 1)" stroke="${rim}" stroke-width="1.5" fill="url(#${id}g)">
        <path d="M-27 37Q-62 21-59-14Q-41-5-46 13Q-40 24-27 37Z"/>
        <path d="M-44 28Q-63 25-64 4Q-48 12-44 28ZM-29 39Q-48 43-56 26Q-41 25-29 39ZM-56-2Q-65-13-56-30Q-45-15-56-2Z"/></g>`).join(''):''}
      <path d="M-29 22L-43 62-24 56-13 71 0 32 13 71 24 56 43 62 29 22Z" fill="url(#${id}b)" stroke="${deep}" stroke-width="2"/>
      <path d="M-20 33-28 55M20 33 28 55" stroke="${hi}" stroke-width="4"/>
      <path d="${shell}" transform="translate(0 3)" fill="${rim}" stroke="${rim}" stroke-width="5"/>
      <path d="${shell}" fill="url(#${id}g)" stroke="${rim}" stroke-width="2.2"/>
      <path d="${shell}" transform="scale(.879)" fill="url(#${id}b)" stroke="${deep}" stroke-width="2.4"/>
      <path d="${shell}" transform="scale(.805)" fill="none" stroke="${hi}" stroke-width="1.7" opacity=".8"/>
      <g transform="translate(0 ${number?-4:0})" stroke="${deep}" stroke-width="2.5">${emblem}</g>
      ${mega?[-1,0,1].map(i=>`<path d="${star}" transform="translate(${i*16} ${-57+Math.abs(i)*5}) scale(${i?0.79:1.04})" stroke="${rim}" stroke-width="1.2" fill="${gold}"/>`).join(''):''}
      ${number?`<rect x="${longLabel?-23:-18}" y="23" width="${longLabel?46:36}" height="20" rx="8" fill="${full?'#ffdf81':'#e3ebf5'}" stroke="${rim}" stroke-width="1.8"/>
        <text x="0" y="38" text-anchor="middle" fill="${full?'#63330c':'#374966'}" font-family="system-ui,sans-serif" font-weight="850" font-size="${longLabel?12:14}">${number}</text>`:''}
      ${full?`<path d="M-35-29l2.5-9 2.5 9 8 3-8 2-2.5 9-2.5-9-8-2Z" fill="#fff9cd"/>`:''}
    </g></svg>`;
}
