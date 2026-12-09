import { createWorld } from './sim.mjs';
import { createMap, legends } from './map.mjs';

const paths = {
  world: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',
  people: '<circle cx="9" cy="7.5" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m1-15.5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 4.5V20"/>',
  economy: '<path d="M3 3v17h18M8 15l4-4 3 3 6-7m-5 0h5v5"/>',
  government: '<path d="m3 8 9-5 9 5v2H3V8Zm2 11h14M3 21h18M7 11v7m5-7v7m5-7v7"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M10 3h4l.7 2.4 1.4.8 2.4-.6 2 3.5-1.7 1.8v2.2l1.7 1.8-2 3.5-2.4-.6-1.4.8L14 21h-4l-.7-2.4-1.4-.8-2.4.6-2-3.5 1.7-1.8v-2.2L3.5 9l2-3.5 2.4.6 1.4-.8L10 3Z"/>',
  wheat: '<path d="M5 21 19 7M8 18c-4-.7-5-3.6-4-6 3 .1 5 1.9 4 6Zm4-4c-4-.7-5-3.6-4-6 3 .1 5 1.9 4 6Zm4-4c-3.4-.8-4.5-3.5-3.4-5.7 2.7.1 4.6 1.9 3.4 5.7Zm-6 7c.6-3.8 3.4-5.2 6-4.2-.1 3-1.8 5-6 4.2Zm4-4c.6-3.8 3.4-5.2 6-4.2-.1 3-1.8 5-6 4.2Zm4-4c-.5-3.5 1.3-6 4-6-.1 3.1-1.2 5-4 6Z"/>',
  building: '<path d="M3 21h18M5 21V8l8-4v17m0-10h6v10M8 10h1m-1 4h1m-1 4h1m7-4h.1m-.1 4h.1"/>',
  coins: '<ellipse cx="10" cy="6" rx="6" ry="3"/><path d="M4 6v4c0 1.7 2.7 3 6 3h1m-7-3v4c0 1.7 2.1 2.9 5 3"/><ellipse cx="16" cy="15" rx="5" ry="2.5"/><path d="M11 15v3.5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V15"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4m8-4v4M4 10h16m-10 5h4"/>',
  play: '<path d="m8 5 12 7-12 7Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 5v14m6-14v14" stroke-width="3"/>',
  save: '<path d="M5 4h12l3 3v13H4V4h1Zm3 0v6h8V4M8 20v-6h8v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  center: '<circle cx="12" cy="12" r="5"/><path d="M12 3v4m0 10v4M3 12h4m10 0h4"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m14 6-6 6 6 6"/>',
  pin: '<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  home: '<path d="m3 11 9-7 9 7m-16-.5V20h14v-9.5M10 20v-5h4v5"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm6 12v6m-3-3h6"/>',
};

const el = id => document.getElementById(id);
const icon = (name, size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const escape = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const number = new Intl.NumberFormat();
const currency = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });
const shortCurrency = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const money = n => currency.format(n / 100);
const cap = s => s[0].toUpperCase() + s.slice(1);
const line = (label, value) => `<div class="line"><span>${label}</span><b>${value}</b></div>`;
const section = (label, extra = '') => `<div class="section-head"><h3>${label}</h3>${extra ? `<span>${extra}</span>` : ''}</div>`;
const metric = (label, value) => `<div class="metric">${label}<strong>${value}</strong></div>`;
const inventory = account => Object.entries(account.inventory).map(([g, n]) => line(cap(g), number.format(n))).join('');
const sheet = el('sheet');
const storageKey = 'capitalism-world-v1';
const traits = { O: 'Openness', C: 'Conscientiousness', E: 'Extraversion', A: 'Agreeableness', N: 'Neuroticism' };

let sim = createWorld();
try {
  const raw = localStorage.getItem(storageKey);
  if (raw) {
    const saved = createWorld();
    saved.restore(JSON.parse(raw));
    const audit = saved.audit();
    if (audit.valid && audit.money === audit.issued) sim = saved;
  }
} catch (error) {
  console.warn('Could not restore the local world', error);
}

let s = sim.state;
let paused = true;
let speed = 1;
let tab = 'world';
let selected = null;
let settlement = 0;
let overlay = 'terrain';
let search = '';
let toastTimer;
let acc = 0;
let last = performance.now();
let lastSave = last;
let lastPanel = 0;

const map = createMap(el('map'), { scale: el('scale'), settlement: focusSettlement, select });

function initials(name) {
  return name.split(' ').slice(0, 2).map(p => p[0]).join('');
}

function meter(label, value) {
  const n = Math.max(0, Math.min(100, Math.round(value)));
  return `<div class="trait"><div><span>${label}</span><b>${n}%</b></div><div class="bar"><i style="width:${n}%"></i></div></div>`;
}

function head(title, description, image) {
  return `<div class="sheet-head"><div><h2 id="inspector-title" tabindex="-1">${title}</h2>
    <p class="muted">${description}</p></div><span class="sheet-icon">${icon(image, 17)}</span></div>`;
}

function row(attr, id, image, title, subtitle, end = '', pressed) {
  return `<button class="list-row ${attr === 'focus' ? 'place-row' : ''}" data-${attr}="${id}" ${pressed === undefined ? '' : `aria-pressed="${pressed}"`}>
    <span class="avatar">${image}</span><div><strong>${title}</strong><small>${subtitle}</small></div>
    ${end ? `<span class="row-end">${end}</span>` : ''}${icon('next', 14)}
  </button>`;
}

function peopleRows(people, balances = false) {
  return `<div class="row-list">${people.map(p => row('person', p.id, escape(initials(p.name)), escape(p.name),
    (balances ? escape(s.tribes[p.tribe].name) + ' · ' : '') + escape(p.action),
    balances && s.tribes[p.tribe].currency ? money(p.cash) : '')).join('')}</div>`;
}

function chronicle(events, empty) {
  if (!events.length) return `<p class="muted">${empty}</p>`;
  return `<ol class="events">${events.map(event => `<li><i></i><div><time>${dateText(event.day)}</time>${escape(event.text)}</div></li>`).join('')}</ol>`;
}

function dateText(day) {
  return 'Year ' + (1 + Math.floor(day / 365)) + ' · Day ' + (1 + day % 365);
}

function chart() {
  const recent = s.history.slice(-30);
  if (recent.length < 2) return '<p class="muted">A trend appears after the first week.</p>';
  const max = Math.max(1, ...recent.map(x => x.food));
  const point = (d, i) => [6 + i * 208 / (recent.length - 1), 64 - 58 * d.food / max];
  const series = recent.map(point).map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ');
  const latest = recent.at(-1).food;
  return `<svg class="chart" viewBox="0 0 220 70" role="img" aria-label="Recorded food stocks. First ${recent[0].food}, latest ${latest}, peak ${max}.">
    <path d="M6 23H214M6 43H214M6 64H214" stroke="#ece6f2" stroke-dasharray="3 3"/>
    <polygon points="6,64 ${series} 214,64" fill="#ede5f8"/>
    <polyline points="${series}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
  </svg><div class="chart-caption"><span>${dateText(recent[0].day)}</span><span>${latest} food</span></div>`;
}

function describeCamp(t, residents, buildings) {
  if (!residents.length) return 'Nobody has settled this site yet.';
  if (!buildings.some(b => b.kind === 'home')) return 'The founders need food, four wood, and two stone to build their first shelter.';
  if (!t.firstTool && t.knowledge < 2 && s.founderStart) return 'A hand tool takes two wood and one stone. It helps citizens bring home more from each trip.';
  if (t.knowledge < 2) return 'Foraging and experimenting help the settlement discover agriculture.';
  if (!t.currency) return 'The settlement can open a market once it has at least six residents, four adults, and two food per resident in reserve.';
  return 'Citizens can take paid work and invest surplus savings in local businesses.';
}

function worldPanel(people) {
  const t = s.tribes[settlement];
  const residents = people.filter(p => p.tribe === t.id);
  const buildings = s.buildings.filter(b => b.tribe === t.id);
  const stage = !residents.length ? 'Unsettled site' : escape(t.phase);
  return head('Settlement watch', 'Inspect a settlement or see what its residents are doing.', 'pin') +
    `<div class="row-list">${s.tribes.map(place => {
      const count = people.filter(p => p.tribe === place.id).length;
      const state = count ? escape(place.phase) + ' · ' + count + (count === 1 ? ' resident' : ' residents') : 'Unsettled site';
      return row('focus', place.id, `<span style="color:${place.color}">${icon(count ? 'home' : 'pin', 15)}</span>`,
        escape(place.name), state, '', settlement === place.id);
    }).join('')}</div>` +
    section(escape(t.name), stage) +
    `<div class="chapter"><strong>${residents.length ? buildings.some(b => b.kind === 'home') ? 'Settlement progress' : 'The first shelter' : 'Potential settlement'}</strong>
      <p>${describeCamp(t, residents, buildings)}</p></div>` +
    (residents.length ? section('Residents', number.format(residents.length)) + peopleRows(residents.slice(0, 3)) : '') +
    section('Chronicle') + chronicle(s.events.slice(0, 8), 'No events have been recorded.');
}

function personPanel(p) {
  const partner = s.people.find(q => q.id === p.partner && q.alive);
  const job = s.firms.find(f => f.id === p.job && !f.closed);
  return head(escape(p.name), `${escape(s.tribes[p.tribe].name)} · ${escape(cap(p.sex))} · Age ${Math.floor(p.age)}`, 'people') +
    `<div class="chapter"><strong>${escape(p.alive ? p.action : 'Deceased')}</strong><p>${escape(p.reason)}</p></div>` +
    section('Household and work') + line('Shelter', p.home ? 'Housed' : 'No shelter') +
    line('Partner', partner ? escape(partner.name) : '—') + line('Children', p.children) +
    (p.pregnancy ? line('Expected birth', dateText(p.pregnancy.due)) : '') +
    line('Employer', job ? escape(job.name) : '—') + line('Cash', money(p.cash)) + line('Lifetime wages', money(p.earned)) +
    section('Needs') + meter('Health', p.health) + meter('Food satisfaction', 100 - p.hunger) +
    meter('Energy', p.energy) + meter('Social connection', p.social) +
    section('Inventory') + inventory(p) + section('Skills and preferences') +
    meter('Practical skill', p.skill * 100) + line('Learning experience', p.education.toFixed(2)) +
    line('Simulated IQ', p.iq) + meter('Risk tolerance', p.risk * 100) +
    Object.entries(traits).map(([key, name]) => meter(name, p.traits[key] * 100)).join('');
}

function firmPanel(f) {
  const owner = s.people.find(p => p.id === f.owner && p.alive);
  return head(escape(f.name), `${escape(cap(f.kind))} · ${escape(s.tribes[f.tribe].name)}`, 'building') +
    `<div class="chapter"><strong>${f.closed ? 'Closed' : 'Operating'}</strong><p>${f.closed ? 'Payroll ran out and the remaining assets were returned to the owner.' : 'Workers are paid from the firm’s cash when they complete a shift.'}</p></div>` +
    section('Operations') + line('Owner', owner ? escape(owner.name) : 'Community') + line('Cash', money(f.cash)) +
    line('Daily pay', money(f.wage)) + line('Shifts today', f.workers.length) +
    line('Units produced today', f.produced) + line('Days since founding', f.days) +
    section('Inventory') + inventory(f);
}

function matchingPeople(people) {
  const needle = search.trim().toLocaleLowerCase();
  return people.filter(p => !needle || [p.name, p.action, s.tribes[p.tribe].name]
    .some(v => v.toLocaleLowerCase().includes(needle))).sort((a, b) => b.cash - a.cash || a.name.localeCompare(b.name));
}

function updatePeopleList(people) {
  const matches = matchingPeople(people);
  const list = el('citizen-list');
  if (list) list.innerHTML = matches.length ? peopleRows(matches, true) : '<p class="muted">No citizens matched this search.</p>';
}

function peoplePanel(people) {
  return head('People', 'Find a citizen by name, activity, or settlement.', 'people') +
    `<input class="field" id="citizen-search" type="search" aria-label="Search citizens" placeholder="Search citizens" value="${escape(search)}">` +
    section('Residents', number.format(people.length)) + '<div id="citizen-list"></div>';
}

function economyPanel() {
  const audit = sim.audit();
  const markets = s.tribes.filter(t => t.currency);
  const firms = s.firms.slice().sort((a, b) => Number(a.closed) - Number(b.closed) || b.cash - a.cash);
  return head('Economy', 'Production, prices, and the flow of money.', 'economy') +
    `<div class="metrics">${metric('Money in circulation', money(audit.money))}${metric('Produced today', s.output)}</div>` +
    section('Food reserves', 'Weekly records') + chart() +
    section('Local prices') + (markets.length ? markets.map(t => `<h3 class="section-head">${escape(t.name)}</h3>` +
      Object.entries(s.prices[t.id]).map(([g, n]) => line(cap(g), money(n))).join('')).join('') :
      '<p class="muted">A currency market opens once a settlement has enough adults and a food surplus.</p>') +
    section('Businesses') + (firms.length ? `<div class="row-list">${firms.slice(0, 60).map(f => row('firm', f.id,
      icon('building', 16), escape(f.name), f.closed ? 'Closed' : f.workers.length + ' shifts today', money(f.cash))).join('')}</div>` :
      '<p class="muted">No businesses have opened.</p>') + section('Recent transactions') +
    chronicle(s.transactions.slice(0, 10).map(t => ({ day: t.day, text: t.kind + ' · ' + t.from + ' → ' +
      t.to + ' · ' + money(t.amount) })), 'No cash transactions have been recorded.') +
    section('Accounting') + line('Currency issued', money(audit.issued)) +
    line('Ledger', audit.valid && audit.issued === audit.money ? 'Balanced' : 'Discrepancy');
}

function policyPanel() {
  const tax = Math.round(s.tax * 100);
  return head('Policy', 'Sales tax pays for weekly relief when residents run low on cash and food.', 'government') +
    section('Sales tax') + line('All settlements', `<output id="taxval" for="tax">${tax}%</output>`) +
    `<input id="tax" class="policy-range" type="range" min="0" max="30" value="${tax}" aria-label="Sales tax percentage">` +
    section('Local treasuries') + s.tribes.map(t => line(escape(t.name), money(t.cash))).join('') +
    section('Population changes') + line('Births', s.births) + line('Deaths', s.deaths) + line('New arrivals', s.arrivals);
}

function settingsPanel() {
  return head('Settings', 'Manage this world and your local saves.', 'settings') +
    section('Save files') + '<div class="actions"><button data-action="export">Export save</button><button data-action="import">Import save</button></div>' +
    section('World') + '<div class="actions"><button data-action="new">New world</button><button data-action="help">Install help</button></div>' +
    line('World seed', s.seed) + line('Map size', s.W + ' × ' + s.H) +
    `<p class="muted" style="margin-top:12px">New worlds begin with two founders. Export a backup to keep this world before replacing it.</p>`;
}

const panels = { world: worldPanel, people: peoplePanel, economy: economyPanel, government: policyPanel, settings: settingsPanel };

function updateStats(people) {
  const firms = s.firms.filter(f => !f.closed);
  const populated = s.tribes.filter(t => t.phase !== 'Unsettled');
  const phase = populated.find(t => t.phase === 'Market town')?.phase ??
    populated.find(t => t.phase === 'Agriculture')?.phase ?? populated[0]?.phase ?? 'Unsettled';
  el('clock').textContent = dateText(s.day);
  el('pop').textContent = number.format(people.length);
  el('firms').textContent = number.format(firms.length);
  el('food').textContent = number.format([...people, ...firms, ...s.tribes].reduce((n, a) => n + a.inventory.food, 0));
  el('treasury').textContent = shortCurrency.format(s.tribes.reduce((n, t) => n + t.cash, 0) / 100);
  el('seed').textContent = 'Seed ' + s.seed;
  if (el('era').dataset.phase !== phase) {
    el('era').dataset.phase = phase;
    el('era').innerHTML = icon('spark', 15) + '<span>' + escape(phase) + '</span>';
  }
  el('world-description').textContent = s.day === 0 && s.founderStart ?
    'Two founders. An empty valley. Follow what they build.' : 'Follow the people, resources, and trade that shape the Riverlands.';
}

function refresh(force = false) {
  const people = s.people.filter(p => p.alive);
  updateStats(people);
  const active = document.activeElement;
  if (!force && active.id === 'citizen-search') {
    updatePeopleList(people);
    return;
  }
  if (!force && active.id === 'tax') return;
  const focusKey = !force && sheet.contains(active) ? active.id ? ['id', active.id] :
    Object.entries(active.dataset).map(([key, val]) => ['data-' + key, val])[0] : null;
  const item = selected?.type === 'person' ? s.people.find(p => p.id === selected.id) :
    selected?.type === 'firm' ? s.firms.find(f => f.id === selected.id) : null;
  const html = item ? `<button class="back" data-action="back">${icon('back', 13)} Back</button>` +
    (selected.type === 'person' ? personPanel(item) : firmPanel(item)) : panels[tab](people);
  const scroll = sheet.scrollTop;
  sheet.innerHTML = '<div class="inspector-content">' + html + '</div>';
  updatePeopleList(people);
  sheet.scrollTop = scroll;
  if (focusKey) sheet.querySelector(`[${focusKey[0]}="${CSS.escape(focusKey[1])}"]`)?.focus({ preventScroll: true });
}

function renderLegend() {
  el('legend').innerHTML = legends[overlay].map(([label, color]) =>
    `<span><i style="background:${color}"></i>${label}</span>`).join('');
}

function navigatePanel(moveFocus = false) {
  sheet.scrollTop = 0;
  document.querySelector('.game-grid').classList.toggle('inspect-first', tab !== 'world');
  refresh(true);
  if (moveFocus) el('inspector-title')?.focus({ preventScroll: true });
}

function focusSettlement(id) {
  const t = s.tribes[id];
  if (!t) return;
  settlement = id;
  tab = 'world';
  selected = null;
  updateNav();
  map.focus(t.x + .5, t.y + .5, 2.8);
  navigatePanel();
  sheet.querySelector(`[data-focus="${id}"]`)?.focus({ preventScroll: true });
}

function select(type, id, center = false) {
  selected = { type, id };
  navigatePanel(true);
  if (center) {
    const p = type === 'person' ? s.people.find(p => p.id === id) :
      s.buildings.find(b => b.id === s.firms.find(f => f.id === id)?.building);
    if (p) map.focus(p.x + .5, p.y + .5, 3.2);
  }
  if (matchMedia('(max-width: 740px)').matches) {
    sheet.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  map.invalidate();
}

function updateNav() {
  document.querySelectorAll('[data-tab]').forEach(b => {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
}

function setTab(next) {
  tab = next;
  selected = null;
  updateNav();
  navigatePanel();
  map.invalidate();
}

function syncPause() {
  el('pause').innerHTML = icon(paused ? 'play' : 'pause', 16) + (paused ? 'Play' : 'Pause');
  el('pause').setAttribute('aria-label', paused ? 'Play simulation' : 'Pause simulation');
  el('pause').setAttribute('aria-pressed', String(!paused));
  el('status').textContent = paused ? 'Paused' : 'Simulation running';
  el('status-dot').classList.toggle('running', !paused);
  map.invalidate();
}

function notify(message) {
  el('toast').textContent = message;
  el('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el('toast').hidden = true; }, 2400);
}

function save(manual = false) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(s));
    if (manual) notify('World saved');
  } catch {
    if (manual) notify('Save failed. Export a backup in Settings.');
  }
}

function replaceWorld(next) {
  sim = next;
  s = sim.state;
  settlement = 0;
  search = '';
  paused = true;
  acc = 0;
  map.load(s);
  syncPause();
  setTab('world');
  save();
}

function dialog(title, copy, label, confirmAction) {
  const element = el('dialog');
  el('dialog-title').textContent = title;
  el('dialog-copy').textContent = copy;
  el('dialog-confirm').textContent = label;
  el('dialog-cancel').hidden = !confirmAction;
  element.returnValue = '';
  element.addEventListener('close', () => {
    if (element.returnValue === 'confirm') confirmAction?.();
  }, { once: true });
  element.showModal();
}

function exportSave() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'capitalism-world-' + s.day + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

el('import-file').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const next = createWorld();
    next.restore(JSON.parse(await file.text()));
    const audit = next.audit();
    if (!audit.valid || audit.money !== audit.issued) throw Error('Invalid ledger');
    replaceWorld(next);
    notify('World imported');
  } catch {
    notify('Invalid save file');
  } finally {
    e.target.value = '';
  }
});

const actions = {
  back() { selected = null; navigatePanel(true); map.invalidate(); },
  export: exportSave,
  import() { el('import-file').click(); },
  new() {
    dialog('Start a new world?', 'This replaces the local save with a valley and two new founders. Export a backup first if you want to keep this world.', 'Start new world', () => {
      replaceWorld(createWorld(Date.now() >>> 0));
      notify('New world created');
    });
  },
  help() { dialog('Install on iPhone', 'Open the game in Safari. Tap Share, then Add to Home Screen. Enable Open as Web App if Safari offers it.', 'Done'); },
};

sheet.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.action) actions[d.action]();
  else if (d.person) select('person', Number(d.person), true);
  else if (d.firm) select('firm', Number(d.firm), true);
  else if (d.focus !== undefined) focusSettlement(Number(d.focus));
});

sheet.addEventListener('input', e => {
  if (e.target.id === 'tax') {
    s.tax = Number(e.target.value) / 100;
    el('taxval').value = e.target.value + '%';
  } else if (e.target.id === 'citizen-search') {
    search = e.target.value;
    updatePeopleList(s.people.filter(p => p.alive));
  }
});

document.querySelector('nav').addEventListener('click', e => {
  const b = e.target.closest('[data-tab]');
  if (b) setTab(b.dataset.tab);
});
document.querySelectorAll('[data-tab]').forEach(b => {
  const label = b.textContent;
  b.setAttribute('aria-label', label);
  b.innerHTML = icon(b.dataset.tab, 18) + '<span>' + label + '</span>';
});
document.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = icon(node.dataset.icon); });
el('date-icon').innerHTML = icon('calendar', 16);
el('save').innerHTML = icon('save', 16) + '<span>Save</span>';
el('save').setAttribute('aria-label', 'Save world');
el('plus').innerHTML = icon('plus');
el('minus').innerHTML = icon('minus');
el('center').innerHTML = icon('center');

el('pause').addEventListener('click', () => {
  paused = !paused;
  acc = 0;
  syncPause();
  refresh();
});
el('save').addEventListener('click', () => save(true));
el('plus').addEventListener('click', () => map.changeZoom(1.4));
el('minus').addEventListener('click', () => map.changeZoom(1 / 1.4));
el('center').addEventListener('click', () => map.reset());
el('layer').addEventListener('change', e => {
  overlay = e.target.value;
  renderLegend();
  map.invalidate();
});
document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
  speed = Number(b.dataset.speed);
  document.querySelectorAll('[data-speed]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
}));

function frame(now) {
  const dt = Math.min(.10, (now - last) / 1000);
  last = now;
  if (!document.hidden) {
    if (!paused) {
      acc += dt * speed;
      let count = 0;
      while (acc >= 1 && count < 5) {
        sim.daily();
        acc--;
        count++;
      }
      if (count) {
        map.invalidate();
        if (now - lastPanel >= 280 && !map.gesturing) {
          refresh();
          lastPanel = now;
        }
      }
      if (now - lastSave >= 20_000) {
        save();
        lastSave = now;
      }
    }
    map.draw(dt, acc, !paused, selected, overlay);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    save();
    acc = 0;
  }
});
window.addEventListener('pagehide', () => save());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.warn);
map.load(s);
renderLegend();
syncPause();
refresh(true);
requestAnimationFrame(frame);
