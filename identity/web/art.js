export function art(id, small = false) {
  const color = {
    orbit: ['#282153', '#8653d7', '#dfadff'],
    comet: ['#602039', '#d14349', '#ffa357'],
    lights: ['#073747', '#007775', '#80ffcb'],
  }[id];
  const uid = id + (small ? 'mini' : 'big');
  let shape = '';
  if (id === 'orbit') {
    shape =
      '<g transform="translate(170 97) rotate(-12)" stroke-linecap="round"><path d="M-23 -62V62 M23 -62V62 M-64 -21H64 M-64 21H64" stroke="#e1cfff" stroke-width="4" opacity=".45"/><path d="M-54 -52l20 20m0 -20l-20 20 M-10 -10l20 20m0 -20l-20 20 M34 32l20 20m0 -20l-20 20" stroke="#ffd777" stroke-width="9"/><g fill="none" stroke="#acfff0" stroke-width="8"><circle cx="-44" cy="42" r="13"/><circle cx="44" cy="-42" r="13"/></g></g><g transform="translate(277 48) rotate(23)"><circle r="19" fill="#d9acff"/><ellipse rx="32" ry="6" fill="none" stroke="#ffdf8b" stroke-width="4"/></g>';
  } else if (id === 'comet') {
    shape =
      '<g transform="translate(138 120) rotate(-31)" stroke-linecap="round"><path d="M0 -36L189 -26L35 6L156 23L0 35Z" fill="#ff9449"/><path d="M0 -23L148 -23L31 0L96 18L0 25Z" fill="#ffdf74"/><path d="M75 -48h60 M80 43h83 M108 -39h58" stroke="#ffad73" stroke-width="4"/><circle r="42" fill="#fff1ad"/><circle r="30" fill="#ffbd48"/><path d="M0 -26L7 -7L25 0L7 7L0 26L-7 7L-25 0L-7 -7Z" fill="#fff5cb"/></g><circle cx="71" cy="51" r="14" fill="#ed6572"/><circle cx="264" cy="150" r="9" fill="#ffb77a"/>';
  } else {
    shape =
      '<g transform="translate(170 96) rotate(9)">' +
      Array.from({ length: 9 }, (_, i) => {
        const on = [0, 2, 4, 6, 7, 8].includes(i);
        return `<g transform="translate(${((i % 3) - 1) * 44} ${(Math.floor(i / 3) - 1) * 44})"><rect x="-18" y="-15" width="36" height="36" rx="9" fill="#04313f"/><rect x="-18" y="-19" width="36" height="36" rx="9" fill="${on ? '#ffe487' : '#125766'}" stroke="${on ? '#fff6bb' : '#509794'}" stroke-width="2"/><path d="M0 -13L4 -4L12 0L4 4L0 12L-4 4L-12 0L-4 -4Z" fill="${on ? '#fffce3' : '#4b9b92'}"/></g>`;
      }).join('') +
      '</g>';
  }
  const stars = Array.from(
    { length: 40 },
    (_, i) =>
      `<circle cx="${(17 + i * 63) % 340}" cy="${(9 + i * i * 13) % 194}" fill="white" r="${(i % 3) * 0.5 + 0.6}" opacity=".48"/>`,
  ).join('');
  return `<svg aria-hidden="true" class="cover" viewBox="0 0 340 194"><defs><radialGradient id="${uid}" cx=".5" cy=".3" r=".75"><stop stop-color="${color[1]}"/><stop offset="1" stop-color="${color[0]}"/></radialGradient></defs><path fill="url(#${uid})" d="M0 0H340V194H0Z"/>${stars}<g fill="${color[2]}"><path d="M61 71l3 10 10 3-10 3-3 10-3-10-10-3 10-3zM276 99l3 8 8 3-8 3-3 9-3-9-9-3 9-3z"/></g>${shape}</svg>`;
}
