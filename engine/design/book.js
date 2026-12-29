// The same spread is used on the home page and on the social preview.
function book(dark) {
  const blue = '#3253e8', orange = '#ff6038';
  const left = dark ? '#e2ecff' : '#fff';
  const right = dark ? '#b7cdff' : '#c9dcff';
  const points = [
    [368,227],[374,265],[393,220],[406,245],[416,190],[432,213],
    [442,161],[459,183],[472,128],[489,150],[511,112],[527,137],[544,114]
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 430" aria-hidden="true"
      fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M33 89q0-15 15-15h180l92 22 92-22h180q15 0 15 15v254q0 15-15 15H443q-78 0-110 26h-26q-32-26-110-26H48q-15 0-15-15Z" fill="${blue}"/>
    <path d="M60 59Q186 16 320 83Q454 16 580 59V329Q451 292 320 358Q189 292 60 329Z" fill="${left}"/>
    <path d="M320 83Q454 16 580 59V329Q451 292 320 358Z" fill="${right}"/>
    <path d="M498 43q22 1 44 6v46l-22-13-22 13Z" fill="${orange}"/>

    <path d="M104 108h99" stroke="${blue}" stroke-width="16"/>
    <path d="M104 145h166m-166 31h133" stroke="${right}" stroke-width="12"/>
    <rect x="98" y="210" width="175" height="70" rx="7" fill="${right}"/>
    <path d="M98 245h175m-114-35v70m56-70v70" stroke="${left}" stroke-width="7" stroke-linecap="butt"/>

    <path d="M350 146h200m-200 46h200m-200 46h200M400 105v179m50-179v179m50-179v179" stroke="${left}" stroke-width="2.5"/>
    <path d="M350 105v179h200" stroke="#82aaff" stroke-width="6"/>
    <path d="M368 253 548 98" stroke="#527be6" stroke-width="4" stroke-dasharray="8 10"/>
    ${points.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${blue}"/>`).join('')}
    <path d="M520 254l38 36" stroke="#193592" stroke-width="19"/>
    <circle cx="491" cy="228" r="40" fill="${left}" stroke="${blue}" stroke-width="11"/>
    <path d="M463 228h56m-28-28v56" stroke="${right}" stroke-width="4"/>
    <circle cx="491" cy="228" r="14" fill="${orange}"/>
  </svg>`;
}
