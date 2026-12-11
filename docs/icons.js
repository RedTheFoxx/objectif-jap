const paths = {
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  dashboard:
      '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  book: '<path d="M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2zM12 6v15"/>',
  flag: '<path d="M5 21V4m0 1c6-5 9 3 15-1v10c-6 4-9-4-15 1"/>',
  cards:
      '<rect x="7" y="7" width="14" height="14" rx="2"/><path d="M16 4 5 3a2 2 0 0 0-2 2l1 11m6-2h8m-4-4v8"/>',
  notes: '<path d="M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM4 7h4m-4 5h4m-4 5h4m4-10h5m-5 4h5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  goal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  graph: '<path d="M4 20V14m5 6V10m5 10V7m5 13V3"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  move:
      '<rect x="3" y="5" width="16" height="16" rx="2"/><path d="M7 3v4m8-4v4M3 10h16m-11 5h7m-3-3 3 3-3 3"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  pen: '<path d="m4 16 11-11 4 4L8 20l-5 1zM13 7l4 4"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8zM3 13l9 5 9-5M4 17l8 4 8-4"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8"/>',
  filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>'
};
export const icon = (name, size = 18) => '<svg aria-hidden="true" width="' + size + '" height="' + size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    paths[name] + '</svg>';
