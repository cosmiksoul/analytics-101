// Front views only. Keep the shapes legible even in the 64 px practice cards.
(() => {
  const blue = '#3253e8', navy = '#193592', mid = '#82aaff';
  const pale = '#c9dcff', paper = '#edf4ff', orange = '#ff6038';
  const stop = (x, y, color = blue) =>
    `<circle cx="${x}" cy="${y}" r="9" fill="white" stroke="${color}" stroke-width="6"/>`;
  const check = (x, y) => `
    <circle cx="${x}" cy="${y}" r="29" fill="${orange}" stroke="white" stroke-width="5"/>
    <path d="M${x-12} ${y}l8 8 17-18" stroke="white" stroke-width="7"/>`;

  const plates = {
    paths: `
      <rect x="18" y="31" width="204" height="104" rx="15" fill="${pale}"/>
      <path d="M18 71h61l40-40m-72 0v40m32 0 64 64m-97 0 48-48m7 48 65-65h56m-56 0-39-39m41 104V99h54"
            stroke="white" stroke-width="6" clip-path="inset(0) fill-box"/>
      <path d="M40 108h24q8 0 14-6l39-39q6-6 14-6h14q8 0 14 6l15 15" stroke="${blue}" stroke-width="10"/>
      ${stop(40,108)}${stop(101,79)}
      <path d="M181 85c-6-8-28-28-28-46a28 28 0 0 1 56 0c0 18-22 38-28 46Z" fill="${orange}" stroke="white" stroke-width="4"/>
      <circle cx="181" cy="39" r="11" fill="white"/>`,

    practice: `
      <rect x="20" y="17" width="152" height="109" rx="14" fill="${blue}"/>
      <path d="M20 45V31q0-14 14-14h124q14 0 14 14v14Z" fill="${navy}"/>
      <path d="M38 31h.1M52 31h.1M66 31h.1" stroke="${pale}" stroke-width="7"/>
      <path d="m46 66 17 15-17 15m29 0h16" stroke="white" stroke-width="8"/>
      <rect x="111" y="55" width="108" height="84" rx="12" fill="${pale}" stroke="white" stroke-width="5"/>
      <path d="M128 121v-20h16v20Z" fill="${mid}"/>
      <path d="M157 121V87h16v34Z" fill="${blue}"/>
      <path d="M186 121V73h16v48Z" fill="${orange}"/>`,

    personal: `
      <rect x="23" y="19" width="166" height="116" rx="15" fill="${pale}"/>
      <circle cx="66" cy="54" r="15" fill="${blue}"/>
      <path d="M39 93a27 19 0 0 1 54 0Z" fill="${blue}"/>
      <path d="M112 54h52m-52 23h28" stroke="white" stroke-width="9"/>
      <path d="M45 113h120" stroke="white" stroke-width="11"/>
      <path d="M45 113h78" stroke="${blue}" stroke-width="11"/>
      ${check(187,109)}`,

    map: `
      <path d="M26 30h33q9 0 16 7l80 80q7 7 16 7h43" stroke="${mid}" stroke-width="10"/>
      <path d="M26 124h33q9 0 16-7l80-80q7-7 16-7h43" stroke="${blue}" stroke-width="10"/>
      <path d="M26 77h188" stroke="${blue}" stroke-width="10"/>
      ${stop(26,30,mid)}${stop(26,124)}${stop(26,77)}
      ${stop(214,30)}${stop(214,124,mid)}
      ${stop(115,77)}${check(194,77)}`,

    sql: `
      <rect x="25" y="17" width="151" height="118" rx="13" fill="${pale}"/>
      <path d="M25 47V30q0-13 13-13h125q13 0 13 13v17Z" fill="${blue}"/>
      <path d="M25 76h151M25 105h151M75 47v88M126 47v88" stroke="white" stroke-width="5" stroke-linecap="butt"/>
      <path d="M42 32h17m31 0h19m31 0h19" stroke="white" stroke-width="6"/>
      <circle cx="181" cy="96" r="40" fill="${orange}" stroke="white" stroke-width="5"/>
      <path d="m172 79 25 17-25 17Z" fill="white" stroke="white" stroke-width="5"/>`,

    ltv: `
      <path d="M23 134v-19h24v19Zm42 0V88h24v46Z" fill="${pale}"/>
      <path d="M107 134V69h24v65Zm42 0V49h24v85Zm42 0V37h24v97Z" fill="${mid}"/>
      <path d="M23 55h194" stroke="${orange}" stroke-width="5" stroke-dasharray="9 11"/>
      <path d="M24 104Q72 16 210 15" stroke="${blue}" stroke-width="8"/>
      <circle cx="66" cy="55" r="11" fill="${orange}" stroke="white" stroke-width="4"/>
      <circle cx="210" cy="15" r="8" fill="${blue}"/>`,

    review: `
      <rect x="43" y="18" width="130" height="123" rx="13" fill="${pale}"/>
      <rect x="80" y="10" width="56" height="20" rx="7" fill="${blue}"/>
      <path d="m62 54 6 6 12-14m-18 38 6 6 12-14m-18 38 6 6 12-14" stroke="${blue}" stroke-width="6"/>
      <path d="M97 54h49M97 84h32m-32 30h24" stroke="white" stroke-width="8"/>
      <circle cx="173" cy="103" r="38" fill="${orange}" stroke="white" stroke-width="5"/>
      <path d="M173 82v21l15 9" stroke="white" stroke-width="7"/>`,

    cases: `
      <path d="M26 117V36q0-14 14-14h46l16 17h72q14 0 14 14v64Z" fill="${navy}"/>
      <rect x="43" y="51" width="127" height="65" rx="6" fill="${pale}"/>
      <path d="M26 66h162v51q0 14-14 14H40q-14 0-14-14Z" fill="${blue}"/>
      <path d="M179 90l34 34" stroke="${orange}" stroke-width="18"/>
      <circle cx="154" cy="65" r="42" fill="${paper}" stroke="white" stroke-width="15"/>
      <circle cx="154" cy="65" r="42" stroke="${navy}" stroke-width="9"/>
      <path d="m131 76 16-16 11 9 18-19" stroke="${blue}" stroke-width="6"/>
      <circle cx="176" cy="50" r="6" fill="${orange}"/>`,

    notebook: `
      <rect x="41" y="21" width="130" height="120" rx="12" fill="${pale}"/>
      <path d="M63 13v19m29-19v19m29-19v19m29-19v19" stroke="${blue}" stroke-width="8"/>
      <path d="M99 52a35 35 0 1 0 35 35H99Z" fill="${blue}"/>
      <path d="M106 45v35h35a35 35 0 0 0-35-35" fill="white"/>
      <g transform="translate(208 35) rotate(16)">
        <rect x="-11" y="-10" width="22" height="90" rx="5" fill="${orange}"/>
        <path d="M-11 78h22L0 100Z" fill="${blue}"/>
        <path d="M-11 8h22" stroke="white" stroke-width="5" stroke-linecap="butt"/>
      </g>`
  };

  window.CourseUI.plate = kind => `
    <svg viewBox="0 0 240 154" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
      ${plates[kind] || ''}
    </svg>`;
})();
