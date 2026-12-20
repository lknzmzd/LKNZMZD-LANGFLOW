const paths={
  book:'M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-5-2-10 1v14',
  bookmark:'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1z',
  layers:'m2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
  plug:'m14 8 5-5m-2 8 5-5M7 14l-5 5m5-9 7 7-2 2c-4 4-11-3-7-7l2-2Zm3-3 3-3 7 7-3 3M5 8l11 11',
  gear:'M9.5 2h5l.6 2.7 2 .9 2.4-1.1 2.4 4.2-2.2 1.8v3l2.2 1.8-2.4 4.2-2.4-1.1-2 .9-.6 2.7h-5l-.6-2.7-2-.9-2.4 1.1-2.4-4.2 2.2-1.8v-3L2.1 8.7l2.4-4.2 2.4 1.1 2-.9.6-2.7ZM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0',
  down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',arrow:'M3 12h17m-7-7 7 7-7 7',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m5-6q2-3 4-3h3m-3-3 3 3-3 3',
  switch:'M4 8h16l-4-4M20 16H4l4 4',close:'M6 6l12 12M6 18 18 6',
  external:'M6 18 18 6M6 6h12v12',download:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
  edit:'m4 15 12-12 5 5L9 20l-6 1zM14 5l5 5',check:'m4 12 5 5L20 6',
  audio:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',
  calendar:'M3 6h18v15H3zM7 3v5m10-5v5M3 11h18m-14 4h3m4 0h3',
  file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h6',
  home:'M2 11 12 3l10 8M5 10v11h5v-6h4v6h5V10',case:'M3 7h18v13H3zM8 7V4h8v3M3 12h18m-9-1v3',
  health:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',train:'M5 3h14v15H5zM5 11h14M9 15h.1m6 0h.1M8 18l-3 3m11-3 3 3',
  cup:'M4 8h13v6q0 6-6 6h-1q-6 0-6-6zM17 9h2a3 3 0 0 1 0 6h-2M7 4h.1m4 0h.1',
  refresh:'M20 10a8 8 0 1 0 0 5m0-11v6h-6'
};
const svg=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>';
const icon=name=>'<i>'+svg(name)+'</i>';
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=svg(i.dataset.icon));
