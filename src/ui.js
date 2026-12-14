const paths = {
  sound: 'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8 M18 4q8 8 0 16',
  mute: 'M11 4 5 9H2v6h3l6 5z M16 9l6 6m-6 0 6-6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2a6 5 0 0 1 6-5h4a6 5 0 0 1 6 5v2',
  lock: 'M5 10h14q1 0 1 1v9q0 1-1 1H5q-1 0-1-1v-9q0-1 1-1z M7 10V7a5 5 0 0 1 10 0v3 M12 14v3',
  eye: 'M2 12Q12-3 22 12 12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hide: 'M3 3l18 18M9 5q8-1 13 7l-3 4M5 7l-3 5q6 9 14 6 M10 10l4 4',
  right: 'm9 5 7 7-7 7',
  left: 'm15 5-7 7 7 7',
  next: 'm5 5 7 7-7 7m8-14 7 7-7 7',
  back: 'M21 12H3m8-8-8 8 8 8',
  download: 'M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6',
  settings:
    'M4 6h7m4 0h5M4 12h2m4 0h10M4 18h9m4 0h3M15 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  logout: 'M11 3H4v18h7 M10 12h12m-5-5 5 5-5 5',
  cam: 'M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  pause: 'M8 4v16m8-16v16',
  close: 'M5 5l14 14M19 5 5 19',
  flag: 'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',
  people: 'M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M1 20q0-6 7-6t7 6M16 4a4 4 0 0 1 0 8m1 2q6 1 6 6',
  car: 'M2 18v-6l3-7h14l3 7v6z M3 11h18 M5 15h2m10 0h2M5 18v2m14-2v2',
}
export const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg>'
export const $ = (s) => document.querySelector(s)
export const round = (k, label, id = k) =>
  '<button type="button" class="round" id="' +
  id +
  '" aria-label="' +
  label +
  '" title="' +
  label +
  '">' +
  icon(k) +
  '</button>'
export const btn = (id, title, k = 'next', kind = 'primary') =>
  '<button id="' + id + '" class="' + kind + '">' + title + (k ? icon(k) : '') + '</button>'
export const eyebrow = (t) => '<div class="eyebrow"><i class="slash"></i>' + t + '</div>'
export const select = (id, label, list, value) =>
  '<label class="field">' +
  label +
  '<select id="' +
  id +
  '">' +
  list
    .map(([v, t]) => '<option value="' + v + '" ' + (v == value ? 'selected' : '') + '>' + t + '</option>')
    .join('') +
  '</select></label>'
export const check = (id, label, on) =>
  '<label class="check"><input type="checkbox" id="' +
  id +
  '" ' +
  (on ? 'checked' : '') +
  '>' +
  label +
  '</label>'
let message
export function notice(text) {
  $('#notice').textContent = text
  clearTimeout(message)
  message = setTimeout(() => ($('#notice').textContent = ''), 3200)
}
export function time(t) {
  const centis = Math.round(t * 100)
  return (
    String(Math.floor(centis / 6000)).padStart(2, '0') +
    ':' +
    ((centis % 6000) / 100).toFixed(2).padStart(5, '0')
  )
}
