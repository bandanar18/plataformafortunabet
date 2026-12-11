import { banners, games, providerNotes, reports, streamSource, vendors } from './content.js';
import { viewLink } from './routes.js';
import { guacharoGames } from './guacharo-game.js';
import { brandName } from '../brand.js';

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

const h = escapeHtml;
const money = value => Number(value).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const button = (label, action, extra = '') => `<button type="button" class="button" data-action="${h(action)}" ${extra}>${h(label)}</button>`;
const link = (label, target) => `<a class="button" href="${viewLink(target)}" data-view="${h(target)}">${h(label)}</a>`;
export const options = items => items.map(value => `<option>${h(value)}</option>`).join('');

export function table(columns, rows, empty = 'No hay registros para mostrar.') {
  return `<div class="table-overflow"><table>
    <thead><tr>${columns.map(x => `<th scope="col">${h(x)}</th>`).join('')}</tr></thead>
    <tbody>${rows.length ? rows.map(row => `<tr>${row.map(x => `<td>${h(x)}</td>`).join('')}</tr>`).join('')
      : `<tr><td colspan="${columns.length}">${h(empty)}</td></tr>`}</tbody>
    </table></div>`;
}

function section(title, content) {
  return `<section class="work-area"><h1>${h(title)}</h1>${content}</section>`;
}

function provider(item) {
  return section(item.name, `<div class="surface">
    ${item.icon ? `<img class="provider-icon" src="${h(item.icon)}" alt="">` : ''}
    <h2>${providerNotes[item.id] ? 'Proveedor integrado' : 'Vista del producto'}</h2>
    <p>${h(providerNotes[item.id] ?? 'La vista del producto no se cargó durante el recorrido.')}</p>
    <p class="notice">Contenido del proveedor no disponible en la réplica local.</p>
  </div>`);
}

function chip(label, name, value, selected) {
  return `<button type="button" class="chip" data-action="${name}" data-value="${h(value)}" aria-pressed="${selected}">${h(label)}</button>`;
}

const parleyIcons = {
  user: '<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2z"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 8h15m3 3h-6v5h6m-3-2.5h.01"/>',
  trophy: '<path d="M8 3h8v7a4 4 0 0 1-8 0zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 3v5m-4 2h8"/>',
  award: '<circle cx="12" cy="8" r="5"/><path d="m9 12-2 9 5-3 5 3-2-9"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 8h.01m4 4h.01m4 4h.01m0-8h.01m-8 8h.01"/>',
  sparkles: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zm7 13v5m-2.5-2.5h5M5 3v4M3 5h4"/>',
  cash: '<circle cx="12" cy="12" r="9"/><path d="M15 8h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9m3-10v12"/>',
  game: '<path d="M7 6h10c2 0 3 2 4 6 1 4-1 6-3 4l-2-2H8l-2 2c-2 2-4 0-3-4 1-4 2-6 4-6zm1 3v4m-2-2h4m6 0h.01m2-2h.01"/>',
  screen: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="m10 8 5 2.5-5 2.5zm2 9v3m-4 0h8"/>',
  flame: '<path d="M12 3c1 5-4 6-4 11-2-1-2-3-2-4-5 8 1 11 6 11s8-3 7-7c-.5-3-2-5-4-6l-1 4c-2-3 1-6-2-9z"/>',
  chart: '<path d="M4 4v16h17m-13-4v-5m5 5V7m5 9V4"/>',
  chat: '<path d="M4 5h16v12H9l-5 4zM8 10h8m-8 3h5"/>',
  headset: '<path d="M4 13v-2a8 8 0 1 1 16 0v2m-16 0h3v6H4zm13 0h3v6h-3zm3 6c0 2-3 2-7 2"/>',
  settings: '<path d="m10 3-1 3-3 1-2 3 2 2v3l2 3 3-1 2 2 3-1 1-3 3-1v-4l-3-1-1-3-3-1-2 2z"/><circle cx="12" cy="12" r="3"/>',
  refresh: '<path d="M20 10a8 8 0 1 0-2 8m2-14v6h-6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.6 6.4M3 5v7h7m2-5v5l4 2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  bank: '<path d="m3 9 9-5 9 5zm2 2v6m4-6v6m6-6v6m4-6v6M3 20h18"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  logout: '<path d="M10 4H4v16h6m3-13 5 5-5 5m-4-5h10"/>',
  radio: '<path d="M8 16a6 6 0 0 1 0-8m8 0a6 6 0 0 1 0 8M5 19a10 10 0 0 1 0-14m14 0a10 10 0 0 1 0 14"/><circle cx="12" cy="12" r="1"/>',
};

export function parleyIcon(name) {
  return `<svg class="parley-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${parleyIcons[name]}</svg>`;
}

export function ticketAmounts(state) {
  const stake = Number(state.stake) || 0;
  const rate = state.picks.reduce((total, pick) => total * pick.price, 1);
  return { stake, profit: state.picks.length ? stake * (rate - 1) : 0 };
}

function ticketStatus(ticket) {
  if (ticket.status === 'Ganado' && ticket.claimRequired) return ticket.paidAt ? 'Cobrado' : 'Ganado · por cobrar';
  return ticket.status ?? 'Demo anterior';
}

function ticketReturnLabel(ticket) {
  if (ticket.status === 'Ganado' && ticket.claimRequired && !ticket.paidAt) return 'Premio por cobrar';
  return ['Ganado', 'Anulado'].includes(ticket.status) ? 'Acreditado' : 'Retorno estimado';
}

export function slip(state) {
  const selected = state.picks;
  const minimum = state.kind === 'Directa' ? 1 : 2;
  const { stake, profit } = ticketAmounts(state);
  const odds = pick => state.settings.decimal || !Number.isFinite(pick.line) ? Number(pick.price).toFixed(2)
    : (pick.line > 0 ? '+' : '') + pick.line;
  const tab = (label, value, count) => `<button type="button" data-action="slip-tab" data-value="${value}"
    aria-pressed="${state.slip === value}">${label}${count ? ` <span>${count}</span>` : ''}</button>`;
  const tabs = `<div class="parley-ticket-tabs">${tab('Ticket', 'ticket', selected.length)}${tab('Mis Tickets', 'historial', state.tickets.length)}</div>`;
  const simulation = state.mode === 'simulation';
  const history = state.tickets.length ? state.tickets.map(ticket => `<details class="parley-ticket-card" data-ticket-id="${h(ticket.id)}" ${state.openTickets.has(ticket.id) ? 'open' : ''}>
    <summary><strong>${h(ticket.id)} (${h(ticket.kind)})</strong><span>${h(ticketStatus(ticket))}</span></summary>
    <small>${h(ticket.date)} · ${ticket.mode === 'simulation' ? 'Simulador' : 'Marcadores'}</small>
    ${ticket.selections?.length ? `<ul>${ticket.selections.map(pick => `<li>${h(pick.label)} <b>${h(odds(pick))}</b><small>${h(pick.event)}</small>
      ${pick.simulationResult ? `<span class="parley-sim-result" data-result="${h(pick.simulationResult)}">${pick.simulationResult === 'win' ? 'Acertada' : 'Fallida'}</span>` : ''}</li>`).join('')}</ul>` : ''}
    <div class="parley-ticket-values"><span>Riesgo <b>${money(ticket.stake)}</b></span><span>${ticketReturnLabel(ticket)} <b>${money(ticket.status === 'Perdido' ? 0 : ticket.amount)}</b></span></div>
    ${ticket.mode === 'simulation' && ticket.status === 'Pendiente' ? button('Simular resultado', 'simulate-ticket',
      `data-value="${h(ticket.id)}" ${state.saving ? 'disabled' : ''}`) : ''}
    ${ticket.status === 'Ganado' && ticket.claimRequired && !ticket.paidAt ? button('Cobrar premio', 'claim-ticket',
      `data-value="${h(ticket.id)}" ${state.saving ? 'disabled' : ''}`) : ''}
  </details>`).join('') : `<div class="parley-ticket-empty">${parleyIcon('trophy')}<p>Aún no tienes tickets registrados.</p></div>`;

  return `<aside id="ticket-parlay" class="slip${state.settings.scroll ? ' scroll-ticket' : ''}" aria-label="Ticket de apuestas">${tabs}
    <div class="parley-ticket-content">
      ${state.slip === 'historial' ? `${history}${button('Actualizar tickets', 'refresh-slip')}` : `
        <div class="parley-ticket-mode" aria-label="Modo de resolución">${chip('Con marcador', 'slip-mode', 'scoreboard', !simulation)}
          ${chip('Simulador', 'slip-mode', 'simulation', simulation)}</div>
        ${simulation ? `<div class="parley-simulator"><p>Resuelve el ticket al instante con resultados aleatorios. Usa saldo de prueba.</p>
          ${state.playerId ? button('Cargar jugada de ejemplo', 'sim-example') : '<a class="button" href="/Registrarse?simulador=1">Crear cuenta</a><a class="button" href="/?acceso=1&amp;simulador=1">Iniciar sesión</a>'}</div>` : ''}
        <div class="parley-ticket-mode">${chip('Directa', 'slip-kind', 'Directa', state.kind === 'Directa')}
          ${chip('Parlay', 'slip-kind', 'Parlay', state.kind === 'Parlay')}</div>
        <div class="parley-ticket-source" aria-label="Saldo de prueba"><span>SALDO (VES)</span><button type="button" disabled title="Bono no disponible">BONO</button></div>
        ${selected.length ? `<ul class="parley-ticket-picks">${selected.map(pick => `<li><strong>${h(pick.label)} <b>${h(odds(pick))}</b></strong>
          <small>${h(pick.event)}</small>${button('×', 'remove-pick', `data-value="${h(pick.eventId)}" aria-label="Quitar selección"`)}</li>`).join('')}</ul>`
          : `<div class="parley-ticket-empty">${parleyIcon('chart')}<p>Selecciona una cuota para agregar al ticket</p></div>`}
        <form data-form="ticket">
          <label class="parley-ticket-row">Riesgo <input name="stake" type="number" min="0.01" step="0.01" placeholder="0.00" value="${h(state.stake)}" required></label>
          <div class="parley-ticket-row">A Ganar <strong id="estimate">${money(profit)}</strong></div>
          <div class="parley-ticket-row">Total Riesgo <strong id="total-risk">${money(stake)}</strong></div>
          <div class="parley-pay-label">PAGO CON</div>
          <div class="parley-ticket-pay">${chip('Auto', 'slip-pay', 'auto', state.payWith === 'auto')}
            ${chip('Saldo', 'slip-pay', 'saldo', state.payWith === 'saldo')}
            <button type="button" class="chip" disabled title="Bono no disponible">Bono</button></div>
          <div class="parley-ticket-terms"><label><input name="terms" type="checkbox" ${state.terms ? 'checked' : ''} required> Acepto</label>
            ${button('Términos y Condiciones', 'slip-terms')}</div>
          <button type="submit" class="button primary" ${selected.length >= minimum && !state.saving && (!simulation || state.playerId) ? '' : 'disabled'}>Apostar ${parleyIcon('arrow')}</button>
          ${button('Cancelar', 'clear-slip')}
        </form>
        <button type="button" class="parley-ticket-promo" data-action="banners"><small>${brandName}</small><strong>BANNERS</strong></button>`}
      <p class="notice" role="status">${h(state.notice)}</p><a class="button parley-ticket-return" href="#parlay-partidos">Volver a partidos</a>
    </div></aside>`;
}

function sportsView(item, state) {
  const live = item.id === 'livebetting';
  const links = `${link('En Vivo', 'livebetting')}${link('Resultados', 'marcadores')}${link('Reportes', 'tickets-parlay')}`;
  if (!live) return `<div class="parley-layout">
    <aside class="parley-sidebar" aria-label="Filtros de deportes">
      <div class="parley-featured"></div>
      <details class="parley-sports-panel" open><summary><span>${parleyIcon('award')}</span> Deportes</summary>
        <div class="parley-date-tabs" aria-label="Fechas de partidos">
          <button type="button" data-parley="date" data-value="today" aria-pressed="true">Hoy</button>
          <button type="button" data-parley="date" data-value="tomorrow" aria-pressed="false">Mañana</button>
          <button type="button" data-parley="date" data-value="all" aria-pressed="false" title="Hoy y mañana">Todas</button>
        </div>
        <div class="parley-sports-list"></div>
      </details>
      <nav class="parley-sports-links" aria-label="Navegación deportiva">${links}</nav>
    </aside>
    <section class="sports-main parley-main" id="parlay-partidos" aria-label="Parley">
      <sports-scoreboard markets${state.settings.decimal ? ' decimal' : ''}></sports-scoreboard>
    </section>
    ${slip(state)}
    <a class="button ticket-link" href="#ticket-parlay">Ver ticket <span aria-label="Selecciones">${state.picks.length}</span></a>
    <details class="parley-dock" open>
      <summary aria-label="Herramientas rápidas">›</summary>
      <button type="button" data-action="chat" aria-label="Chat">${parleyIcon('chat')}</button>
      <button type="button" data-action="parley-support" aria-label="Soporte">${parleyIcon('headset')}</button>
      <button type="button" data-action="account" aria-label="Cajero">${parleyIcon('cash')}</button>
      <button type="button" data-action="settings" aria-label="Configuración">${parleyIcon('settings')}</button>
    </details>
  </div>`;
  return `<div class="sports-layout"><nav class="sports-nav" aria-label="Navegación deportiva">
    ${link('Programados', 'parlay')} ${links}
  </nav><section class="sports-main">
    <h1 class="sports-title">En Vivo</h1>
    <sports-scoreboard live></sports-scoreboard>
  </section></div>`;
}

function pagers(page = 1, pages = 1, language = 'en') {
  return `<div class="pager">${button(language === 'en' ? 'Previous' : 'Página anterior', 'paginate', `data-value="-1" ${page <= 1 ? 'disabled' : ''}`)}
    <span aria-current="page">${page}</span>
    ${button(language === 'en' ? 'Next' : 'Página siguiente', 'paginate', `data-value="1" ${page >= pages ? 'disabled' : ''}`)}</div>`;
}

function reportView(item, state) {
  const report = reports[item.id];
  const form = state.report;
  const rows = item.id === 'tickets-parlay' ? state.tickets.map(ticket => [
    ticket.id, ticket.date, 'Bs.S ' + money(ticket.stake), 'Bs.S ' + money(ticket.status === 'Perdido' ? 0 : ticket.amount), ticketStatus(ticket),
  ]) : report.rows;
  const filtered = rows.filter(row => (!form.date || row[0] === form.date.split('-').reverse().join('/') ||
    row[1] === form.date.split('-').reverse().join('/')) && report.filters.every(([field], index) =>
    !form[field] || form[field] === report.filters[index][1] || row.includes(form[field])));
  const size = Number(form.size) || 10;
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const page = Math.max(1, Math.min(state.page, pages));
  const selectedOptions = (items, selected) => items.map(x =>
    `<option ${String(x) === String(selected) ? 'selected' : ''}>${h(x)}</option>`).join('');
  return section(report.title, `<div class="surface">
    <form class="form-grid" data-form="report">
      ${report.date ? `<label>Fecha<input type="date" name="date" value="${h(form.date)}"></label>` : ''}
      ${report.filters.map(([label, ...values]) => `<label>${h(label)}<select name="${h(label)}">${selectedOptions(values, form[label])}</select></label>`).join('')}
      <label>Page size<select name="size">${selectedOptions([5, 10, 20, 50, 100], size)}</select></label>
      <button class="button primary">Search</button>
    </form>
    ${table(report.columns, filtered.slice((page - 1) * size, page * size))}
    ${pagers(page, pages)}
  </div>`);
}

function slots(item, state) {
  const filtered = games.filter(([name, vendor]) => (!state.vendor || vendor === state.vendor) &&
    (name + ' ' + vendor).toLowerCase().includes(state.search.toLowerCase()));
  return section(item.name, `<div class="surface">
    <form class="form-grid" data-form="games-search"><label><span>Buscar juego</span>
      <input name="query" placeholder="Buscar juego..." value="${h(state.search)}"></label><button class="button">Buscar</button></form>
    <div class="filter-row">${chip('Todos', 'vendor', '', !state.vendor)}${vendors.map(vendor => chip(vendor, 'vendor', vendor, state.vendor === vendor)).join('')}</div>
    <div class="game-grid">${filtered.slice(0, state.gameCount).map(([name, vendor], i) => `<article class="game-card">
      <div class="game-poster" aria-hidden="true">${['✶', '◆', '✷', '◈'][i % 4]}</div>
      <strong>${h(name)}<br><small class="subtle">${h(vendor)}</small></strong>
      ${button('Ver juego', 'game', `data-value="${h(name)}"`)}</article>`).join('')}</div>
    ${!filtered.length ? '<p class="subtle">No se encontraron juegos.</p>' : ''}
    ${filtered.length > state.gameCount ? button(`Ver más juegos · ${filtered.length - state.gameCount} restantes`, 'more-games') : ''}
  </div>`);
}

export function renderView(item, state) {
  if (item.id === 'parlay' || item.id === 'livebetting') return sportsView(item, state);
  if (item.id === 'marcadores') return section('Marcadores', '<sports-scoreboard history></sports-scoreboard>');
  if (item.category === 'SLOTS') return section(item.name, `<slots-catalog view="${h(item.id)}"></slots-catalog>`);
  if (reports[item.id]) return reportView(item, state);
  if (item.id === 'boton-pago') return section('Botón de Pago', '<section class="surface"><h2>Medios de pago</h2><p class="notice">Pasarela de pago no disponible en la demo.</p></section>');
  if (item.id === 'animalitos' || item.id === 'triples-terminales') {
    return `<lottery-lobby category="${item.id}"></lottery-lobby>`;
  }
  if (guacharoGames.has(item.id)) return `<guacharo-game game="${item.id}"></guacharo-game>`;
  if (item.id === 'resultados-animalitos' || item.id === 'resultados-triples') {
    return section(item.name, `<lottery-results category="${item.id === 'resultados-animalitos' ? 'animalitos' : 'triples-terminales'}"></lottery-results>`);
  }
  if (['rancing-dogs', 'elbet', 'king-midas-crash'].includes(item.id)) return slots(item, state);
  if (item.id === 'stream') return section('Stream', `<div class="stream-panel">
    <video class="stream-video" src="${h(streamSource)}" autoplay muted playsinline loop controls preload="metadata" aria-label="Video de Stream"></video>
    <div class="stream-unavailable" hidden>
      <p role="status">El proveedor no pudo cargar el video.</p>${button('Reintentar', 'stream-retry')}
    </div></div>`);
  return provider(item);
}

export function bannerContent(index) {
  const [title, src] = banners[index];
  const art = src.startsWith('https://') ? `<img src="${h(src)}" alt="${h(title)}">`
    : `<div class="banner-brand-art"><svg aria-hidden="true"><use href="/assets/playbook.svg#${h(src)}"/></svg><strong>${h(title)}</strong><span>${brandName}</span></div>`;
  return `<div class="banner-stage">${art}</div>
    <div class="banner-steps">${button('Anterior', 'banner', 'data-value="-1"')}<span>${index + 1} / ${banners.length}</span>
    ${button('Siguiente', 'banner', 'data-value="1"')}</div>`;
}
