import { horseCombinations, horseMarkets, horseRace, horseTime, horseViews, internationalTracks, nationalTracks } from './horse-program.js';
import { viewLink } from './routes.js';
import { escapeHtml as h, parleyIcon } from './screens.js';

const formatMoney = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' });
const rows = (labels, content) => `<div class="hip-table-scroll"><table><thead><tr>${labels.map(label =>
  `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${content}</tbody></table></div>`;
const selectionName = (column, number) => `horse-${column}-${number}`;

export function horseDraft(id) {
  return {
    track: ['nacionales-5y6', 'polla-hipica', 'polla-especial', 'hipismo-remates'].includes(id) ? 'rinconada' : 'laurel',
    race: 1, market: id === 'polla-hipica' ? 'POLLA' : id === 'polla-especial' ? 'POLLA ESPECIAL' : 'WIN',
    units: '', entries: new Set(), day: '', page: 1,
  };
}

export function readHorseSelections(form, market) {
  return Array.from({ length: horseMarkets[market].positions }, (_, index) =>
    [...form.querySelectorAll(`[data-horse-position="${index}"]:checked`)].map(input => Number(input.value)));
}

export function horseCost(positions, market, units) {
  const rule = horseMarkets[market];
  const combinations = horseCombinations(positions, rule.multiRace);
  return { combinations, total: Number(units || 0) * combinations * rule.unit };
}

function schedule(tracks) {
  return tracks.flatMap(track => Array.from({ length: track.count }, (_, index) => horseRace(track.id, index + 1)))
    .sort((a, b) => a.time - b.time);
}

function scheduleTable(program, actionable = true) {
  return rows(['Hora', 'Hipódromo', 'Carrera #'], program.map(card => `<tr>
    <td>${horseTime(card.time)}</td><td>${actionable ? `<button type="button" class="hip-track-tag" data-action="horse-race"
      data-value="${card.meeting.id}:${card.number}" aria-label="${h(card.meeting.name)} carrera ${card.number}">${h(card.meeting.name)}</button>`
      : h(card.meeting.name)}</td><td>${card.number}</td></tr>`).join(''));
}

function trackSelect(tracks, draft) {
  return `<label>Hipódromo<select aria-label="Hipódromo" data-horse-field="track">${tracks.map(track => `<option value="${track.id}"
    ${track.id === draft.track ? 'selected' : ''}>${h(track.name)}</option>`).join('')}</select></label>`;
}

function ticketForm(draft, tracks, state) {
  const rule = horseMarkets[draft.market];
  const markets = rule.multiRace ? [draft.market] : Object.keys(horseMarkets).filter(key => !horseMarkets[key].multiRace);
  const entries = Array.from({ length: rule.positions }, (_, i) => [...draft.entries]
    .filter(name => name.startsWith(`horse-${i}-`)).map(name => Number(name.split('-')[2])));
  const { combinations, total } = horseCost(entries, draft.market, draft.units);
  return `<aside class="hip-ticket"><h2>Apostar ticket</h2>
    ${trackSelect(tracks, draft)}
    <label>Tipo de apuesta<select aria-label="Tipo de apuesta" data-horse-field="market">${markets.map(market => `<option ${market === draft.market ? 'selected' : ''}>${h(market)}</option>`).join('')}</select></label>
    <label for="hip-units">Unidades</label>
    <div class="hip-ticket-entry"><input id="hip-units" type="number" name="units" min="1" max="100" step="1" required placeholder="Unidades" value="${h(draft.units)}">
      <button type="submit" ${state.saving ? 'disabled' : ''}>Apostar</button></div>
    <p>Valor de la unidad: ${formatMoney.format(rule.unit)}<br>Combinaciones: <span id="hip-combinations">${combinations}</span><br>
      Valor del ticket: <span id="hip-total">${formatMoney.format(total)}</span></p>
    <button class="hip-bonus" type="button" disabled title="Bono no disponible">Apostar con Bono</button>
    <p class="hip-demo">PROGRAMA Y SALDO DE PRUEBA</p><p class="notice" role="status">${h(state.notice)}</p></aside>`;
}

function runnerInput(draft, column, runner, label) {
  const name = selectionName(column, runner.number);
  return `<input name="${name}" type="checkbox" data-horse-position="${column}" value="${runner.number}"
    aria-label="${h(runner.name)} · ${label}" ${draft.entries.has(name) ? 'checked' : ''}>`;
}

function runnerTable(card, draft, positions, leg) {
  const columns = Array.from({ length: positions }, (_, i) => leg ?? i);
  return rows(['No', 'Ejemplar', ...columns.map((_, i) => i + 1)], card.runners.map(runner => `<tr>
    <td><span class="hip-saddle" data-number="${runner.number}">${runner.number}${runner.odds ? `<small>${h(runner.odds)}</small>` : ''}</span></td>
    <td>${h(runner.name)}${runner.scratched ? '' : `<em><b>Jockey:</b> ${h(runner.jockey)} <b>Entrenador:</b> ${h(runner.trainer)}</em>`}</td>
    ${runner.scratched ? `<td colspan="${positions}">Retirado</td>` : columns.map((column, i) =>
      `<td>${runnerInput(draft, column, runner, leg == null ? 'Puesto ' + (i + 1) : 'Carrera ' + (leg + 1))}</td>`).join('')}</tr>`).join('')
    + `<tr class="hip-select-row"><td colspan="2">Seleccionar Todo</td>${columns.map((column, index) => `<td>
      <input type="checkbox" data-horse-all="${column}" aria-label="Seleccionar todo · ${leg == null ? 'Puesto ' + (index + 1) : 'Carrera ' + (leg + 1)}"
        ${card.runners.filter(runner => !runner.scratched).every(runner => draft.entries.has(selectionName(column, runner.number))) ? 'checked' : ''}>
      </td>`).join('')}</tr>`);
}

function raceDocuments(card) {
  return `<div class="hip-docs">${['Programa', 'Ejemplares', 'Calendario'].map((label, index) =>
    `<button type="button" title="${label}" aria-label="${label}" data-action="horse-document" data-value="${index}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 2h9l5 5v15H5zm9 1v5h4z" fill-rule="evenodd"/><path d="M8 11h8m-8 3h8m-8 3h6" stroke="#fff"/></svg></button>`).join('')}</div>`;
}

export function horseDocument(draft, kind) {
  const card = horseRace(draft.track, draft.race);
  if (kind === '2') return scheduleTable(schedule([card.meeting]), false);
  return rows(kind === '0' ? ['No.', 'Ejemplar', 'Jockey', 'Entrenador'] : ['No.', 'Ejemplar', 'Línea de prueba'],
    card.runners.map(runner => `<tr><td>${runner.number}</td><td>${h(runner.name)}</td>
      ${kind === '0' ? `<td>${h(runner.jockey ?? 'Retirado')}</td><td>${h(runner.trainer ?? '—')}</td>` : `<td>${h(runner.odds ?? 'Retirado')}</td>`}</tr>`).join(''));
}

function raceWorkspace(id, draft, state) {
  const multi = horseMarkets[draft.market].multiRace;
  const tracks = id === 'hipismo-internacional' ? internationalTracks : nationalTracks;
  const card = horseRace(draft.track, draft.race);
  const today = dateFormat.format(new Date());
  const recent = state.horseTickets.filter(ticket => dateFormat.format(new Date(ticket.createdAt)) === today);
  return `<form class="hip-workspace" data-form="horse-ticket">
    ${ticketForm(draft, tracks, state)}
    <section class="hip-race" aria-label="Programa de carreras">
      ${multi ? `<h1>${id === 'polla-especial' ? 'Polla Hípica Especial' : 'Polla Hípica'}</h1>` :
        `<nav class="hip-race-tabs" aria-label="Pestañas de carreras">${Array.from({ length: card.meeting.count }, (_, i) =>
          `<button type="button" data-action="horse-race" data-value="${card.meeting.id}:${i + 1}" aria-pressed="${card.number === i + 1}">Race # ${i + 1}</button>`).join('')}</nav>`}
      <p class="hip-alert">${multi ? 'Selecciona tus ejemplares en las seis carreras de la polla de prueba.' :
        'REALIZA TUS JUGADAS A TIEMPO, LA CARRERA CERRARÁ EN CUALQUIER MOMENTO.'}</p>
      ${multi ? Array.from({ length: 6 }, (_, leg) => `<details class="hip-leg" ${leg === 0 || [...draft.entries].some(entry => entry.startsWith(`horse-${leg}-`)) ? 'open' : ''}>
        <summary>Carrera ${leg + 1} · ${horseTime(horseRace(draft.track, leg + 1).time)}</summary>
        ${runnerTable(horseRace(draft.track, leg + 1), draft, 1, leg)}</details>`).join('') :
        `<div class="hip-race-meta">Race #${card.number} - Hora: ${horseTime(card.time)}${raceDocuments(card)}</div>
         ${runnerTable(card, draft, horseMarkets[draft.market].positions)}`}
    </section>
    <aside class="hip-next">
      <h2>Mis apuestas del día</h2>${recent.length ? ticketTable(recent.slice(0, 3)) : '<p class="hip-empty">No tienes apuestas realizadas el día de hoy.</p>'}
      <h2>Próximas carreras</h2>${scheduleTable(schedule(tracks).slice(0, 9), !multi)}
    </aside>
  </form>`;
}

function ticketTable(tickets) {
  return rows(['Ticket', 'Hipódromo', 'Carrera', 'Apuesta', 'Monto'], tickets.map(ticket => `<tr>
    <td><details><summary>${h(ticket.id)}</summary>${ticket.positions.map((column, i) =>
      `<p>${i + 1}. ${column.map(runner => `${runner.number} ${h(runner.name)}`).join(', ')}</p>`).join('')}</details></td>
    <td>${h(ticket.track)}</td><td>${ticket.race}</td><td>${h(ticket.market)}</td><td>${formatMoney.format(ticket.amount)}</td></tr>`).join(''));
}

function racePagination(total, current) {
  return `<nav class="hip-pagination" aria-label="Paginación">
    <button type="button" data-action="horse-page" data-value="${current - 1}" ${current === 1 ? 'disabled' : ''}>Anterior</button>
    <span>Página ${current} de ${total}</span>
    <button type="button" data-action="horse-page" data-value="${current + 1}" ${current >= total ? 'disabled' : ''}>Siguiente</button></nav>`;
}

function horseReport(id, draft, state) {
  switch (id) {
    case 'hipismo-apuestas': {
      const tickets = state.horseTickets.filter(ticket => !draft.day || dateFormat.format(new Date(ticket.createdAt)) === draft.day);
      const offset = (draft.page - 1) * 10;
      return `<label>Fecha<input type="date" data-horse-field="day" value="${h(draft.day)}"></label>
        ${tickets.length ? ticketTable(tickets.slice(offset, offset + 10)) : '<p class="hip-empty">No hay jugadas para la fecha seleccionada.</p>'}
        ${racePagination(Math.max(1, Math.ceil(tickets.length / 10)), draft.page)}`;
    }
    case 'hipismo-retrospectos': {
      const card = horseRace(draft.track, draft.race);
      return `<p>Ficha de ejemplares del programa de prueba.</p>${trackSelect(internationalTracks, draft)}
        ${horseDocument(draft, '0')}${racePagination(card.meeting.count, card.number)}`;
    }
    case 'hipismo-reglas':
      return rows(['Modalidad', 'Selección'], [
        ['WIN', 'El ejemplar debe llegar primero.'], ['PLACE', 'El ejemplar debe quedar entre los dos primeros.'],
        ['SHOW', 'El ejemplar debe quedar entre los tres primeros.'], ['EXACTA', 'Primer y segundo lugar en orden.'],
        ['TRIFECTA', 'Los tres primeros lugares en orden.'], ['SUPERFECTA', 'Los cuatro primeros lugares en orden.'],
        ['POLLA', 'Selecciona al menos un ganador en cada una de seis carreras.'],
      ].map(([name, text]) => `<tr><th scope="row">${name}</th><td>${text}</td></tr>`).join(''))
        + '<p>Las jugadas de esta versión usan saldo de prueba y se guardan sin liquidación oficial.</p>';
    case 'hipismo-remates': {
      const track = nationalTracks.find(item => item.id === draft.track);
      const offset = (draft.page - 1) * 5;
      return `<p>Calendario de prueba. Sin remates abiertos.</p>${trackSelect(nationalTracks, draft)}
        ${scheduleTable(schedule([track]).slice(offset, offset + 5), false)}${racePagination(Math.ceil(track.count / 5), draft.page)}`;
    }
  }
}

export function hipismoView(id, state) {
  const title = horseViews.find(([key]) => key === id)[1];
  const report = horseReport(id, state.horse, state);
  return `<section class="hip-shell" aria-label="${h(title)}">
    ${report === undefined ? raceWorkspace(id, state.horse, state) : `<section class="hip-report"><h1>${h(title)}</h1>${report}</section>`}
    <details class="parley-dock hip-dock" open><summary aria-label="Herramientas rápidas">›</summary>
      <button type="button" data-action="chat" aria-label="Chat">${parleyIcon('chat')}</button>
      <button type="button" data-action="parley-support" aria-label="Soporte">${parleyIcon('headset')}</button>
      <button type="button" data-action="account" aria-label="Cajero">${parleyIcon('cash')}</button>
      <button type="button" data-action="settings" aria-label="Configuración">${parleyIcon('settings')}</button></details>
  </section>`;
}

export function hipismoNav() {
  return `<nav class="hip-nav" aria-label="Navegación de Hipismo" hidden>
    <div class="hip-nav-links">${horseViews.map(([key, name]) =>
      `<a href="${viewLink(key)}" data-view="${key}">${h(name)}</a>`).join('')}</div>
    <span class="hip-balance">Saldo: VES <span data-hip-balance>—</span></span>
  </nav>`;
}
