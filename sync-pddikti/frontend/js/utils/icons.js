const ICONS = {
  dashboard:
    '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />',
  users:
    '<circle cx="10.5" cy="8" r="3.5" /><path d="M15 19.5a4.5 4.5 0 0 0-9 0" /><path d="M18 18.5a3.5 3.5 0 0 0-2.2-3.25" /><path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6" />',
  database:
    '<ellipse cx="12" cy="5.5" rx="7.5" ry="3" /><path d="M4.5 5.5v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-6" /><path d="M4.5 11.5v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-6" />',
  refresh:
    '<path d="M20 11a8.1 8.1 0 0 0-14.7-4L3 9.5" /><path d="M3 4.5v5h5" /><path d="M4 13a8.1 8.1 0 0 0 14.7 4L21 14.5" /><path d="M21 19.5v-5h-5" />',
  sync:
    '<path d="M4 8h13" /><path d="m14 5 3 3-3 3" /><path d="M20 16H7" /><path d="m10 13-3 3 3 3" />',
  "book-open":
    '<path d="M12 6.5C10.5 5.2 8.2 4.5 5.5 4.5h-2v13h2c2.7 0 5 .7 6.5 2 1.5-1.3 3.8-2 6.5-2h2v-13h-2c-2.7 0-5 .7-6.5 2Z" /><path d="M12 6.5v13" />',
  plus: '<path d="M12 5v14M5 12h14" />',
  search: '<circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" />',
  close: '<path d="m6 6 12 12M18 6 6 18" />',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" />',
  copy:
    '<rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" />',
  check: '<path d="m5 13 4 4L19 7" />',
  "arrow-left": '<path d="M19 12H5" /><path d="m11 18-6-6 6-6" />',
  "arrow-right": '<path d="M5 12h14" /><path d="m13 6 6 6-6 6" />',
  warning:
    '<path d="M12 3 2.8 19.2A1 1 0 0 0 3.7 20.7h16.6a1 1 0 0 0 .9-1.5L12 3Z" /><path d="M12 9v4" /><path d="M12 16.5h.01" />',
  info:
    '<circle cx="12" cy="12" r="8.5" /><path d="M12 11v5" /><path d="M12 7.5h.01" />',
  clock: '<circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" />',
  inbox:
    '<path d="M4 13.5h4l1.5 2h5l1.5-2h4" /><path d="M6.5 4.5h11l3 9v4a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2v-4l3-9Z" />',
  "check-circle":
    '<path d="m8.5 12.5 2.5 2.5 4.5-5" /><circle cx="12" cy="12" r="8.5" />'
};

export function icon(name, className = "h-5 w-5") {
  const paths = ICONS[name] ?? ICONS.info;
  const template = document.createElement("template");

  template.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="${className}" aria-hidden="true">${paths}</svg>`;

  return template.content.firstElementChild;
}
