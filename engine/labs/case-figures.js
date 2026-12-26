const digits = (n, x, y) => `<text x="${x}" y="${y}">${n}</text>`;
const diagrams = {
  payments: '<path d="M5 8h46M5 21h46M5 34h46M70 8h88M70 21h88M70 34h88"/>' + digits('2 600',6,58) + digits('5 000',84,58),
  funnel: '<path d="M0 5h68l-19 31H19z M90 5h68l-25 31h-18z"/>' + digits('12 %',14,57) + digits('8 %',111,57),
  discount: '<path d="M3 32l22-9 13 3 26-21m-12 1 12-1-2 12M92 6l20 7 11 15 31 9m-4-10 4 10-12 1"/>' + digits('заказы',3,58) + digits('вклад',102,58),
  forecast: '<path d="M2 32H159M16 32V7m128 25V7M28 12h105m-9-6 9 6-9 6"/>' + digits('12:00',0,55) + digits('12:17',111,55),
  promise: '<path d="M12 30V12h136v18M12 21H148M69 4v31"/><circle cx="69" cy="21" r="5"/>' + digits('18:00',0,56) + digits('20:00',111,56),
  close: '<path d="M4 28h150M45 8v28M115 8v28M80 0v38"/><circle cx="45" cy="28" r="5"/><circle cx="115" cy="28" r="5"/>' + digits('31.03',21,57) + digits('01.04',92,57),
  bikes: '<circle cx="55" cy="25" r="13"/><circle cx="109" cy="25" r="13"/><path d="M55 25 69 9 81 25H55M81 25 99 9H69L66 3M59 3h13M109 25 96 2h12"/>' + digits('007',41,59) + digits('7',105,59),
  support: '<path d="M8 9h65v24H8zM91 9h65v24H91z"/><path d="M8 9h53.3v24H8zM91 9h43.55v24H91z" fill="var(--case)" fill-opacity=".26"/>' + digits('82 %',23,56) + digits('67 %',106,56),
  club: '<path d="M16 5h130v34H16zM16 22h130M64 5v34M103 5v34M70 27h27M70 33h27"/>' + digits('9',35,17) + digits('4',79,17) + digits('?',120,17) + digits('14',115,35)
};
