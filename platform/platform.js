import { categories } from './menu.js';
import { groups, originalPaths, viewLink } from './routes.js';
import { banners } from './content.js';
import { brandName, brandLogo } from '../brand.js';
import { bannerContent, escapeHtml as h, parleyIcon, renderView, slip, ticketAmounts } from './screens.js';
import { simulatorPicks } from './simulator.js';
import { horseRace, horseViews } from './horse-program.js';
import { hipismoNav, hipismoView, horseCost, horseDocument, horseDraft, readHorseSelections } from './hipismo.js';
import { accountTabs, accountView, walletForm } from './user-panel.js';
import { kinielaViews } from './kiniela.js';
import './lottery-lobby.js';
import './guacharo.js';
import { guacharoGames, lotteryPlayCount } from './guacharo-game.js';
import './lottery-results.js';
import './live-feeds.js';

const shell = document.querySelector('#cabecera');
const main = document.querySelector('#contenido');
const dialog = document.querySelector('#panel');
const items = new Map(categories.flatMap((group, i) => groups[i].map((id, index) => [id, {
  id, category: group.name, name: group.items[index]?.name ?? group.name, icon: group.items[index]?.icon ?? '',
}])));
for (const [id, [name]] of accountTabs) items.set(id, { ...items.get(id), id, category: 'CUENTA', name });
for (const [id, name] of horseViews) items.set(id, { ...items.get(id), id, name, category: 'HORSE RACING' });
items.set('maquinas', { id: 'maquinas', category: 'SLOTS', name: 'Catálogo de máquinas' });
items.set('resultados-animalitos', { id: 'resultados-animalitos', name: 'Resultados de animalitos' });
items.set('resultados-triples', { id: 'resultados-triples', name: 'Resultados de triples y terminales' });
for (const [id, { name }] of guacharoGames) items.set(id, { id, name });

function byLocation() {
  const requested = new URLSearchParams(location.search).get('vista');
  if (requested && items.has(requested)) return requested;
  return Object.entries(originalPaths).find(([, path]) => path === location.pathname)?.[0] ?? 'parlay';
}

function readSession(key, fallback) {
  try {
    return JSON.parse(sessionStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

const state = {
  current: byLocation(), category: null, profile: false, banner: 0,
  picks: [], stake: '', slip: 'ticket', kind: 'Parlay', notice: '', balance: null, saving: false, playerId: null,
  payWith: 'auto', terms: false, mode: new URLSearchParams(location.search).has('simulador') ? 'simulation' : 'scoreboard',
  openTickets: new Set(),
  settings: readSession('cordialito-demo-preferences', { decimal: false, language: 'Español', scroll: true }),
  tickets: [], accounts: [], playerName: null, playerEmail: null, walletRows: [],
  walletFilter: { from: '', to: '', size: 10, page: 1 },
  report: {}, page: 1, vendor: '', search: '', gameCount: 12,
  horseTickets: [], lotteryTickets: [], horse: horseDraft(byLocation()),
};

const icon = (url, extra = '') => url ? `<img src="${h(url)}" alt="" ${extra}>` : '';
const viewAnchor = (id, label = items.get(id)?.name, className = '') =>
  `<a href="${viewLink(id)}" class="${className}" data-view="${id}">${h(label)}</a>`;
const parleyCategories = [
  ['Billetera', 'wallet'], ['Casino', 'dice'], ['Quinielas', 'trophy'], ['Deporte', 'award'],
  ['Hipismo', 'sparkles'], ['Lotería', 'cash'], ['Maquinita', 'game'], ['Virtuales', 'screen'],
  ['Crash', 'flame'], ['Reportes', 'chart'],
];

shell.innerHTML = `<div class="top-bar">
  <div class="identity"><button type="button" class="compact mobile-menu" data-action="mobile-menu" aria-label="Menú">☰ <span>Menú</span></button>
    <a href="${viewLink('parlay')}" data-view="parlay" aria-label="Inicio de la plataforma">
    <img src="${brandLogo}" class="logo" width="280" height="44" alt="${brandName}"><span class="parley-brand">${brandName}</span></a></div>
  <div class="account-actions"><button type="button" class="compact" data-action="balance" aria-label="Consultar saldo demo">
      <span data-balance>Saldo de prueba</span><span class="balance-legacy" aria-hidden="true">↻</span><span class="parley-balance-icon">${parleyIcon('refresh')}</span></button>
    <button type="button" class="compact" data-action="profile-menu" aria-expanded="false" aria-controls="account-menu"><span class="parley-account-icon">${parleyIcon('user')}</span><span data-player>◉ DEMO</span> <span aria-hidden="true">⌄</span></button></div>
  <div id="account-menu" class="profile-menu" hidden>
    <strong class="account-menu-name" data-menu-player>DEMO</strong>
    <a href="/?acceso=1" data-guest-account>Iniciar sesión</a>
    <a href="/Registrarse" data-guest-account>Crear cuenta</a>
    <button type="button" data-action="notifications">${parleyIcon('chat')} Notificaciones</button>
    <button type="button" data-action="chat">${parleyIcon('headset')} Chat</button>
    <button type="button" data-action="account">${parleyIcon('cash')} Panel usuario</button>
    <button type="button" data-action="profile-settings">${parleyIcon('settings')} Configuración</button>
    <button type="button" data-action="profile">${parleyIcon('user')} Perfil</button>
    <button type="button" data-action="exit">${parleyIcon('logout')} Salir</button>
  </div>
</div>
<nav class="nav-bar" aria-label="Productos">
  <button type="button" class="compact nav-previous" aria-label="Desplazar productos a la izquierda" aria-controls="product-track" data-action="nav-scroll" data-value="-1" disabled>‹</button>
  <div class="nav-track" id="product-track">${categories.map((group, index) => group.items.length
    ? `<button class="nav-item" type="button" data-action="category" data-value="${index}" aria-controls="catalog-menu" aria-expanded="false">
      ${icon(group.icon)}<span class="nav-default-label">${h(group.name)}</span>
      <span class="parley-nav-icon">${parleyIcon(parleyCategories[index]?.[1] ?? 'screen')}</span><span class="parley-nav-label">${h(parleyCategories[index]?.[0] ?? group.name)}</span>
      ${index === 8 ? `<span class="badge parley-crash-badge">${group.items.length}</span>` : `<span class="badge">${group.items.length}</span>`}</button>`
    : `<a href="${viewLink('stream')}" data-view="stream" class="nav-item"><span class="parley-nav-icon">${parleyIcon('radio')}</span>Stream</a>`).join('')}</div>
  <div class="nav-end"><button type="button" class="compact" aria-label="Desplazar productos a la derecha" aria-controls="product-track" data-action="nav-scroll" data-value="1">›</button>
    <button type="button" class="compact" data-action="banners">Banners <span class="parley-banners-arrow" aria-hidden="true">↑</span></button></div>
  <div id="catalog-menu" class="catalog-menu" hidden></div>
</nav>${hipismoNav()}`;

const horseNav = shell.querySelector('.hip-nav');
const productTrack = shell.querySelector('#product-track');
const [previousProducts, nextProducts] = shell.querySelectorAll('[data-action="nav-scroll"]');

function updateProductArrows() {
  previousProducts.disabled = productTrack.scrollLeft < 1;
  nextProducts.disabled = productTrack.scrollWidth - productTrack.clientWidth - productTrack.scrollLeft < 1;
}

productTrack.addEventListener('scroll', updateProductArrows, { passive: true });
new ResizeObserver(updateProductArrows).observe(productTrack);

function render() {
  const view = items.get(state.current);
  const hipismo = view.category === 'HORSE RACING';
  const userPanel = accountTabs.has(view.id);
  const kiniela = kinielaViews.has(view.id);
  document.body.dataset.platformView = state.current;
  document.body.toggleAttribute('data-hipismo', hipismo);
  document.body.toggleAttribute('data-user-panel', userPanel);
  document.body.toggleAttribute('data-kiniela', kiniela);
  document.body.toggleAttribute('data-lottery-lobby', ['animalitos', 'triples-terminales'].includes(view.id) || guacharoGames.has(view.id));
  const sportsButton = shell.querySelector('[data-value="3"][data-action="category"]');
  if (state.current === 'parlay') sportsButton.setAttribute('aria-current', 'true');
  else sportsButton.removeAttribute('aria-current');
  const horseButton = shell.querySelector('[data-value="4"][data-action="category"]');
  if (hipismo) horseButton.setAttribute('aria-current', 'true');
  else horseButton.removeAttribute('aria-current');
  horseNav.hidden = !hipismo;
  for (const link of horseNav.querySelectorAll('[data-view]')) {
    if (link.dataset.view === view.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  main.innerHTML = kiniela ? '<liga-kiniela></liga-kiniela>'
    : hipismo ? hipismoView(view.id, state) : userPanel ? accountView(view.id, state) : renderView(view, state);
  main.querySelector('guacharo-game')?.setAccount(state.balance, state.lotteryTickets);
  const player = main.querySelector('.stream-video');
  if (player) {
    const fallback = main.querySelector('.stream-unavailable');
    player.addEventListener('error', () => { fallback.hidden = false; });
    player.addEventListener('loadedmetadata', () => { fallback.hidden = true; });
    fallback.hidden = !player.error;
  }
  updateProductArrows();
  main.querySelector('sports-scoreboard[markets]')?.showPicks(state.picks);
  document.title = view.name + ' | ' + brandName;
}

function renderTicket() {
  const ticket = main.querySelector('#ticket-parlay');
  if (ticket) {
    for (const card of ticket.querySelectorAll('[data-ticket-id]')) {
      if (card.open) state.openTickets.add(card.dataset.ticketId);
      else state.openTickets.delete(card.dataset.ticketId);
    }
    const scroll = ticket.scrollTop;
    ticket.outerHTML = slip(state);
    main.querySelector('#ticket-parlay').scrollTop = scroll;
  }
  const count = main.querySelector('.ticket-link span');
  if (count) count.textContent = state.picks.length;
  main.querySelector('sports-scoreboard[markets]')?.showPicks(state.picks);
}

const legacyTickets = readSession('cordialito-demo-tickets', []);
let accountRequest;
let ticketRequest;
let horseRequest;
let walletRequest;
let guacharoRequest;

const activityDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' });
const activityTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Caracas' });

function showAccount(data) {
  state.balance = data.balance;
  state.playerId = data.accountId;
  if (state.playerName !== data.player || state.playerEmail !== data.email) state.accounts = [];
  state.playerName = data.player;
  state.playerEmail = data.email;
  state.tickets = data.player ? data.tickets : [...data.tickets, ...legacyTickets];
  state.horseTickets = data.horseTickets ?? [];
  state.lotteryTickets = data.lotteryTickets ?? [];
  const activity = (id, type, result, amount, before, timestamp, date) => ({
    id, type, result, amount, before, timestamp,
    date: timestamp ? activityTime.format(new Date(timestamp)) : date,
    day: timestamp ? activityDay.format(new Date(timestamp)) : date.split('/').reverse().join('-'),
    user: data.player ?? 'Demo',
  });
  state.walletRows = data.tickets.flatMap(ticket => [
    ...(ticket.status === 'Anulado' || (ticket.status === 'Ganado' && (!ticket.claimRequired || ticket.paidAt))
      ? [activity(ticket.id, ticket.status === 'Anulado' ? 'Reembolso de prueba' : 'Premio de prueba',
        'Acreditado', ticket.amount, ticket.payoutBalanceBefore, ticket.paidAt, ticket.date)]
      : []),
    activity(ticket.id, 'Ticket de prueba', 'Registrado', -ticket.stake, ticket.balanceBefore, ticket.createdAt, ticket.date),
  ]).concat(state.horseTickets.map(ticket => activity(ticket.id, 'Ticket hípico de prueba',
    'Registrado', -ticket.amount, ticket.balanceBefore, ticket.createdAt)), (data.walletMoves ?? []).map(move =>
    activity(move.id, `${move.direction === 'deposit' ? 'Depósito' : 'Retiro'} (${move.method})`,
      'Completado', move.amount, move.balanceBefore, move.createdAt)), state.lotteryTickets.map(ticket =>
    activity(ticket.id, guacharoGames.get(ticket.gameId ?? 'guacharo-activo').name, 'Registrado', -ticket.amount, ticket.balanceBefore, ticket.createdAt)))
    .sort((a, b) => (b.timestamp ?? b.day).localeCompare(a.timestamp ?? a.day));
  shell.querySelector('[data-balance]').textContent = formatBalance(state.balance);
  horseNav.querySelector('[data-hip-balance]').textContent = formatBalance(state.balance).replace('Bs.S ', '');
  shell.querySelector('[data-player]').textContent = data.player || 'DEMO';
  shell.querySelector('[data-menu-player]').textContent = data.player || 'DEMO';
  for (const link of shell.querySelectorAll('[data-guest-account]')) link.hidden = Boolean(data.player);
  main.querySelector('guacharo-game')?.setAccount(state.balance, state.lotteryTickets);
}

function formatBalance(value) {
  return typeof value === 'number' ? 'Bs.S ' + value.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—';
}

async function sendTicketRequest(options) {
  const response = await fetch('/api/demo-tickets', { ...options, signal: AbortSignal.timeout(20_000) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  showAccount(data);
  return data;
}

function postTicket(body) {
  return sendTicketRequest({
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ account: state.playerId ? 'player' : 'guest', accountId: state.playerId, ...body }),
  });
}

async function runTicketAction(action, ticketId) {
  if (state.saving) return;
  state.saving = true;
  state.notice = action === 'simulate' ? 'Simulando resultado…' : 'Acreditando el premio…';
  renderTicket();
  try {
    if (accountRequest) await accountRequest;
    const data = await postTicket({ action, ticketId });
    const ticket = data.tickets.find(item => item.id === ticketId);
    state.notice = action === 'claim' ? `Premio de ${formatBalance(ticket.amount)} acreditado al saldo de prueba.`
      : ticket.status === 'Ganado' ? 'La simulación dio un ticket ganador. Ya puedes cobrar el premio.' : 'El ticket perdió en la simulación.';
  } catch (error) {
    state.notice = error.name === 'TimeoutError' ? 'La solicitud tardó demasiado. Puedes volver a intentarlo.' : error.message;
  } finally {
    state.saving = false;
    if (state.current === 'parlay') renderTicket();
    else if (state.current === 'tickets-parlay' || accountTabs.has(state.current) || document.body.hasAttribute('data-hipismo')) render();
  }
}

async function refreshAccount() {
  if (state.saving) return;
  if (!accountRequest) accountRequest = sendTicketRequest().finally(() => { accountRequest = null; });
  try {
    await accountRequest;
    if (state.current === 'parlay') renderTicket();
    else if (state.current === 'tickets-parlay' || accountTabs.has(state.current) || document.body.hasAttribute('data-hipismo')) render();
  } catch {
    if (state.current === 'parlay') {
      state.notice = 'No se pudo consultar el saldo de prueba. Intenta registrar el ticket de nuevo.';
      renderTicket();
    }
  }
}

const menu = document.querySelector('#catalog-menu');

function showCategory(index) {
  state.category = index;
  menu.hidden = index === null;
  shell.querySelectorAll('[data-action="category"]').forEach(button =>
    button.setAttribute('aria-expanded', String(Number(button.dataset.value) === index)));
  if (index === null) return;
  menu.innerHTML = groups[index].map(id => {
    const item = items.get(id);
    return `<a href="${viewLink(id)}" data-view="${id}" class="catalog-link" ${id === state.current ? 'aria-current="page"' : ''}>
      ${icon(item.icon)}<span>${h(item.name)}</span></a>`;
  }).join('') + (categories[index].name === 'SLOTS' ? viewAnchor('maquinas', 'Catálogo de máquinas', 'catalog-link') : '');
}

function setProfile(open) {
  state.profile = open;
  shell.querySelector('#account-menu').hidden = !open;
  shell.querySelector('[data-action="profile-menu"]').setAttribute('aria-expanded', String(open));
}

function navigate(view, push = true) {
  if (!items.has(view)) return;
  const enteringAccount = accountTabs.has(view) && !accountTabs.has(state.current);
  if (push && state.current !== view) history.pushState(null, '', viewLink(view));
  state.current = view;
  state.horse = horseDraft(view);
  Object.assign(state, {
    page: 1, report: {}, notice: '', vendor: '', search: '', gameCount: 12,
  });
  if (dialog.open) dialog.close();
  showCategory(null);
  setProfile(enteringAccount && matchMedia('(min-width: 1100px)').matches);
  render();
  if (['parlay', 'tickets-parlay'].includes(view) || guacharoGames.has(view) || (accountTabs.has(view) && state.balance === null)
      || document.body.hasAttribute('data-hipismo')) refreshAccount();
  window.scrollTo(0, 0);
}

function open(title, content) {
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${h(title)}</h2>
    <button type="button" class="compact" data-action="close" aria-label="Cerrar">✕</button></div>${content}`;
  if (!dialog.open) dialog.showModal();
}

function settings() {
  return `<form data-form="settings" class="config-rows">
    <strong>BALANCE</strong><label>Show Achievements in Decimals <input name="decimal" type="checkbox" ${state.settings.decimal ? 'checked' : ''}></label>
    <strong>LOCALIZATION</strong><label>Language: <select name="language">
    ${['Francés', 'Inglés', 'Español', 'Portugués'].map(lang => `<option ${lang === state.settings.language ? 'selected' : ''}>${lang}</option>`).join('')}
    </select></label><label>Show Scrolls in Bets <input name="scroll" type="checkbox" ${state.settings.scroll ? 'checked' : ''}></label>
    <button class="button primary">Guardar</button></form>`;
}

function mobileMenu() {
  return `<div class="tile-grid">${categories.map((group, i) => group.items.length
    ? `<button type="button" class="catalog-link" data-action="mobile-category" data-value="${i}">${icon(group.icon)}${h(group.name)}</button>`
    : viewAnchor('stream', 'Stream', 'catalog-link')).join('')}</div>`;
}

function updateEstimate() {
  const target = main.querySelector('#estimate');
  if (!target) return;
  const { stake, profit } = ticketAmounts(state);
  const amount = value => value.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  target.textContent = amount(profit);
  main.querySelector('#total-risk').textContent = amount(stake);
}

function updateHorseTicket(form) {
  const draft = state.horse;
  draft.units = form.elements.units.value;
  draft.entries = new Set([...form.querySelectorAll('[data-horse-position]:checked')].map(input => input.name));
  const { combinations, total } = horseCost(readHorseSelections(form, draft.market), draft.market, draft.units);
  form.querySelector('#hip-combinations').textContent = combinations;
  form.querySelector('#hip-total').textContent = formatBalance(total).replace('Bs.S ', '');
  for (const all of form.querySelectorAll('[data-horse-all]')) {
    const entries = [...form.querySelectorAll(`[data-horse-position="${all.dataset.horseAll}"]`)];
    const selected = entries.filter(entry => entry.checked).length;
    all.checked = selected === entries.length;
    all.indeterminate = selected > 0 && selected < entries.length;
  }
}

const handlers = {
  category: value => {
    const token = Number(value);
    setProfile(false);
    showCategory(state.category === token ? null : token);
  },
  'mobile-menu': () => open('Menú', mobileMenu()),
  'mobile-category': value => open(categories[value].name, `<div class="tile-grid">${groups[value].map(id =>
    viewAnchor(id, items.get(id).name, 'catalog-link')).join('')}${categories[value].name === 'SLOTS'
      ? viewAnchor('maquinas', 'Catálogo de máquinas', 'catalog-link') : ''}</div>`),
  'nav-scroll': direction => productTrack.scrollBy({
    left: Number(direction) * Math.min(320, productTrack.clientWidth),
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  }),
  'stream-retry': () => {
    const player = main.querySelector('.stream-video');
    if (player) {
      main.querySelector('.stream-unavailable').hidden = true;
      player.load();
    }
  },
  'profile-menu': () => {
    showCategory(null);
    setProfile(!state.profile);
  },
  balance: async () => {
    await refreshAccount();
    if (accountTabs.has(state.current)) return;
    open('Balance', `<div class="surface"><h3>Saldo disponible</h3><p>${formatBalance(state.balance)}</p><p class="subtle">Cuenta de prueba</p></div>`);
  },
  notifications: () => navigate('mensajes'),
  chat: () => open('Chat', '<p>Canal externo. Conversación no disponible en la réplica local.</p>'),
  'parley-support': () => navigate('mensajes'),
  'horse-document': value => open(['Programa de carrera', 'Ejemplares', 'Calendario del hipódromo'][value],
    horseDocument(state.horse, value)),
  'horse-race': value => {
    if (state.saving) return;
    const [track, number] = value.split(':');
    const race = Number(number);
    if (!horseRace(track, race)) return;
    Object.assign(state.horse, { track, race, entries: new Set() });
    state.notice = '';
    render();
    main.querySelector('.hip-race-tabs [aria-pressed="true"]')?.focus({ preventScroll: true });
  },
  'horse-page': value => {
    const page = Number(value);
    if (!Number.isInteger(page) || page < 1) return;
    if (state.current === 'hipismo-retrospectos') {
      if (!horseRace(state.horse.track, page)) return;
      state.horse.race = page;
    } else state.horse.page = page;
    render();
  },
  account: () => navigate('retiros-recargas'),
  profile: () => navigate('perfil'),
  settings: () => open('System configuration', settings()),
  'profile-settings': () => {
    if (accountTabs.has(state.current)) navigate('seguridad');
    else open('System configuration', settings());
  },
  banners: () => open('BANNERS', bannerContent(state.banner)),
  banner: value => {
    state.banner = (state.banner + Number(value) + banners.length) % banners.length;
    open('BANNERS', bannerContent(state.banner));
  },
  close: () => dialog.close(),
  exit: async () => {
    try {
      const response = await fetch('/api/player-session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }),
      });
      if (!response.ok) throw new Error('No se pudo cerrar la sesión.');
    } catch {
      open('Cerrar sesión', '<p>No se pudo cerrar la sesión. Intenta de nuevo.</p>');
      return;
    }
    for (const name of ['cordialito-demo', 'cordialito-demo-tickets', 'cordialito-demo-preferences']) sessionStorage.removeItem(name);
    location.assign('/');
  },
  'remove-pick': eventId => {
    state.picks = state.picks.filter(pick => pick.eventId !== eventId);
    state.notice = '';
    renderTicket();
  },
  'clear-slip': () => { state.picks = []; state.stake = ''; state.terms = false; state.notice = ''; renderTicket(); },
  'slip-pay': value => { state.payWith = value; renderTicket(); },
  'slip-mode': value => {
    state.mode = value;
    if (value === 'scoreboard') state.picks = state.picks.filter(pick => !simulatorPicks.some(sample => sample.eventId === pick.eventId));
    state.notice = '';
    renderTicket();
  },
  'sim-example': () => {
    state.picks = simulatorPicks.slice(0, state.kind === 'Directa' ? 1 : 2);
    if (!state.stake) state.stake = '10';
    state.notice = '';
    renderTicket();
  },
  'simulate-ticket': value => runTicketAction('simulate', value),
  'claim-ticket': value => runTicketAction('claim', value),
  'slip-terms': () => open('Términos del ticket de prueba', '<p>Al registrar la jugada se debita el riesgo en saldo de prueba. Si el ticket gana, usa Cobrar premio en Mis Tickets para acreditar el retorno.</p><p>El simulador usa resultados aleatorios con probabilidades derivadas de las cuotas. Solo sirven para la demostración.</p><p>La directa admite una selección. El parlay admite entre dos y diez selecciones de partidos distintos.</p>'),
  'slip-tab': value => { state.slip = value; renderTicket(); if (value === 'historial') refreshAccount(); },
  'slip-kind': value => {
    state.kind = value;
    if (value === 'Directa') state.picks = state.picks.slice(-1);
    state.notice = '';
    renderTicket();
  },
  'refresh-slip': refreshAccount,
  paginate: value => { state.page += Number(value); render(); },
  'wallet-modal': direction => open(direction === 'deposit' ? 'Depositar fondos de prueba' : 'Retirar fondos de prueba',
    walletForm(direction, state.balance)),
  'wallet-page': value => { state.walletFilter.page = Number(value); render(); },
  'verify-account': () => open('Verificar correo', `<p>${h(state.playerEmail)}</p><p>El envío del correo de verificación está pendiente de conexión.</p>`),
  'add-account': () => open('AGREGAR CUENTA', `<form class="form-grid" data-form="payment-alias">
    <label>Método<select name="method"><option>Transferencia bancaria</option><option>Pago Móvil</option></select></label>
    <label>Moneda<select name="currency"><option>VES</option><option>USD</option></select></label>
    <label>Alias de prueba<input name="alias" required maxlength="24" autocomplete="off"></label>
    <button class="button primary">Agregar</button></form>`),
  vendor: value => { state.vendor = value; state.gameCount = 12; render(); },
  'more-games': () => { state.gameCount += 12; render(); },
  game: value => open(value, '<p>Ficha de demostración. El juego del proveedor no está integrado.</p>'),
};

main.addEventListener('parlay-pick', event => {
  if (state.current !== 'parlay' || state.saving) return;
  const pick = event.detail;
  const existing = state.picks.find(item => item.eventId === pick.eventId);
  const others = state.picks.filter(item => item.eventId !== pick.eventId);
  state.slip = 'ticket';
  state.notice = '';
  if (existing?.side === pick.side && existing.market === pick.market
      && existing.threshold === pick.threshold && existing.line === pick.line) state.picks = others;
  else if (state.kind === 'Directa') state.picks = [pick];
  else if (others.length < 10) state.picks = [...others, pick];
  else state.notice = 'El ticket admite hasta diez selecciones.';
  renderTicket();
});

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-view]');
  if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    navigate(link.dataset.view);
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
    return;
  }
  const trigger = event.target.closest('button[data-action]');
  if (trigger) {
    if (state.saving && trigger.closest('#ticket-parlay')) return;
    const handler = handlers[trigger.dataset.action];
    if (handler) handler(trigger.dataset.value ?? '');
  }
  if (!event.target.closest('.nav-bar')) showCategory(null);
  if (!event.target.closest('.account-actions,.profile-menu')) setProfile(false);
});

document.addEventListener('input', event => {
  if (event.target.name === 'units' && event.target.form?.dataset.form === 'horse-ticket') updateHorseTicket(event.target.form);
  const terms = event.target.closest('[data-form="ticket"] [name="terms"]');
  if (terms) state.terms = terms.checked;
  const input = event.target.closest('[data-form="ticket"] [name="stake"]');
  if (input) {
    state.stake = input.value;
    updateEstimate();
  }
});

main.addEventListener('change', event => {
  const input = event.target;
  if (input.matches('[data-wallet-size]')) {
    Object.assign(state.walletFilter, { size: Number(input.value), page: 1 });
    render();
  } else if (input.dataset.horseField) {
    Object.assign(state.horse, { [input.dataset.horseField]: input.value, entries: new Set(), page: 1 });
    if (input.dataset.horseField === 'track') state.horse.race = 1;
    state.notice = '';
    render();
    main.querySelector(`[data-horse-field="${input.dataset.horseField}"]`)?.focus({ preventScroll: true });
  } else if (input.form?.dataset.form === 'horse-ticket') {
    if (input.dataset.horseAll !== undefined) {
      for (const entry of input.form.querySelectorAll(`[data-horse-position="${input.dataset.horseAll}"]`)) entry.checked = input.checked;
    }
    updateHorseTicket(input.form);
  }
});

document.addEventListener('submit', async event => {
  const form = event.target;
  if (!form.dataset.form) return;
  event.preventDefault();
  const values = new FormData(form);
  switch (form.dataset.form) {
    case 'settings':
      state.settings = { decimal: values.has('decimal'), language: values.get('language'), scroll: values.has('scroll') };
      sessionStorage.setItem('cordialito-demo-preferences', JSON.stringify(state.settings));
      dialog.close();
      main.querySelector('sports-scoreboard[markets]')?.updateOddsFormat(state.settings.decimal);
      renderTicket();
      break;
    case 'report':
      state.report = Object.fromEntries(values);
      state.page = 1;
      break;
    case 'games-search':
      state.search = values.get('query').trim();
      state.gameCount = 12;
      break;
    case 'ticket': {
      if (state.saving || state.picks.length < (state.kind === 'Directa' ? 1 : 2) || !form.reportValidity()) return;
      state.saving = true;
      state.notice = 'Verificando las cuotas y el saldo de prueba…';
      renderTicket();
      try {
        if (accountRequest) await accountRequest;
        if (state.balance === null) await sendTicketRequest();
        const bet = { kind: state.kind, mode: state.mode,
          stake: values.get('stake'),
          picks: state.picks.map(({ eventId, day, market, side, threshold, line }) => ({ eventId, day, market, side, threshold, line })) };
        const fingerprint = JSON.stringify([state.playerId, bet]);
        if (ticketRequest?.fingerprint !== fingerprint) ticketRequest = { fingerprint, id: crypto.randomUUID() };
        const result = await postTicket({ ...bet, requestId: ticketRequest.id });
        state.openTickets.add(result.ticketId);
        ticketRequest = null;
        state.picks = [];
        state.stake = '';
        state.terms = false;
        state.slip = 'historial';
        state.notice = state.mode === 'simulation' ? 'Ticket de prueba registrado. Pulsa Simular resultado en Mis Tickets.'
          : 'Ticket de prueba registrado. Consulta el resultado y cobra el premio en Mis Tickets.';
      } catch (error) {
        state.notice = error.name === 'TimeoutError' ? 'La solicitud tardó demasiado. Reintenta con el mismo ticket para consultar el registro.' : error.message;
      } finally {
        state.saving = false;
        if (state.current === 'tickets-parlay') render();
        else renderTicket();
      }
      return;
    }
    case 'wallet-history':
      if (values.get('from') && values.get('to') && values.get('from') > values.get('to')) {
        main.querySelector('.account-notice').textContent = 'La fecha Desde debe ser anterior o igual a Para.';
        return;
      }
      Object.assign(state.walletFilter, { from: values.get('from'), to: values.get('to'), page: 1 });
      state.notice = '';
      break;
    case 'wallet-action': {
      if (state.saving) return;
      const submit = form.querySelector('[type="submit"]');
      state.saving = submit.disabled = true;
      try {
        if (accountRequest) await accountRequest;
        if (state.balance === null) await sendTicketRequest();
        const move = { action: 'wallet-move', direction: form.dataset.direction, method: values.get('method'), amount: values.get('amount') };
        const fingerprint = JSON.stringify([state.playerId, move]);
        if (walletRequest?.fingerprint !== fingerprint) walletRequest = { fingerprint, id: crypto.randomUUID() };
        await postTicket({ ...move, requestId: walletRequest.id });
        walletRequest = null;
        dialog.close();
        Object.assign(state.walletFilter, { from: '', to: '', page: 1 });
        state.notice = move.direction === 'deposit' ? 'Depósito de prueba registrado.' : 'Retiro de prueba registrado.';
        render();
      } catch (error) {
        form.querySelector('[role="status"]').textContent = error.name === 'TimeoutError' ? 'La solicitud tardó. Reintenta el mismo movimiento.' : error.message;
      } finally {
        state.saving = submit.disabled = false;
      }
      return;
    }
    case 'guacharo-ticket': {
      if (state.saving) return;
      const game = form.closest('guacharo-game');
      const bet = { action: 'guacharo-register', ...game.ticketInput() };
      if (!lotteryPlayCount(game.game, bet.animals.length, bet.hours.length)) {
        game.status.textContent = game.game.pickCount ? 'Selecciona exactamente tres animales.'
          : 'Selecciona al menos un horario abierto y un animal.';
        return;
      }
      state.saving = true;
      game.setSaving(true);
      try {
        if (accountRequest) await accountRequest;
        if (state.balance === null) await sendTicketRequest();
        const fingerprint = JSON.stringify([state.playerId, bet]);
        if (guacharoRequest?.fingerprint !== fingerprint) guacharoRequest = { fingerprint, id: crypto.randomUUID() };
        const result = await postTicket({ ...bet, requestId: guacharoRequest.id });
        guacharoRequest = null;
        game.ticketCreated(result.ticketId);
      } catch (error) {
        game.status.textContent = error.name === 'TimeoutError' ? 'La solicitud tardó. Reintenta con la misma jugada.' : error.message;
      } finally {
        state.saving = false;
        game.setSaving(false);
        if (accountTabs.has(state.current)) render();
      }
      return;
    }
    case 'horse-ticket': {
      if (state.saving || !form.reportValidity()) return;
      const draft = state.horse;
      const { track, race, market } = draft;
      const positions = readHorseSelections(form, market);
      const units = Number(values.get('units'));
      if (!horseCost(positions, market, units).combinations) {
        form.querySelector('[role="status"]').textContent = 'Selecciona ejemplares válidos para completar el ticket.';
        return;
      }
      state.saving = true;
      form.querySelector('[type="submit"]').disabled = true;
      try {
        if (accountRequest) await accountRequest;
        if (state.balance === null) await sendTicketRequest();
        const bet = { action: 'horse-register', track, race, market, positions, units };
        const fingerprint = JSON.stringify([state.playerId, bet]);
        if (horseRequest?.fingerprint !== fingerprint) horseRequest = { fingerprint, id: crypto.randomUUID() };
        const result = await postTicket({ ...bet, requestId: horseRequest.id });
        horseRequest = null;
        draft.entries.clear();
        draft.units = '';
        if (state.horse === draft) state.notice = `Ticket de prueba ${result.ticketId} registrado.`;
      } catch (error) {
        if (state.horse === draft) state.notice = error.name === 'TimeoutError'
          ? 'La solicitud tardó. Reintenta con el mismo ticket.' : error.message;
      } finally {
        state.saving = false;
        if (document.body.hasAttribute('data-hipismo')) render();
      }
      return;
    }
    case 'security': {
      const submit = form.querySelector('button');
      if (submit.disabled) return;
      submit.disabled = true;
      const status = main.querySelector('.account-notice');
      try {
        const response = await fetch('/api/player-session', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15_000),
          body: JSON.stringify({ action: 'password', currentPassword: values.get('current'), password: values.get('password') }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        form.reset();
        status.textContent = 'Contraseña actualizada.';
      } catch (error) {
        status.textContent = error.message;
      } finally {
        submit.disabled = false;
      }
      return;
    }
    case 'payment-alias':
      state.accounts.push([values.get('method'), values.get('currency'), values.get('alias'), 'Demo']);
      form.reset();
      dialog.close();
      break;
    default:
      return;
  }
  render();
});

dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || dialog.open) return;
  showCategory(null);
  setProfile(false);
});

window.addEventListener('popstate', () => navigate(byLocation(), false));
if (accountTabs.has(state.current) && matchMedia('(min-width: 1100px)').matches) setProfile(true);
render();
refreshAccount();
