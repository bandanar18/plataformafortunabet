import { guacharoGames, guacharoDay, guacharoOpen, lotteryPlayCount } from './guacharo-game.js';
import { escapeHtml as h, parleyIcon } from './screens.js';
import { viewLink } from './routes.js';

const money = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const hourLabel = value => `${String(Number(value.slice(0, 2)) % 12 || 12).padStart(2, '0')}:${value.slice(3)} ${Number(value.slice(0, 2)) < 12 ? 'am' : 'pm'}`;
const formatDate = date => date.split('-').reverse().join('-');
const numberWords = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
  'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const tens = ['treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta'];

function pandaResult(result) {
  const code = result.match(/(?:^|\s)(\d{1,2})(?=\s|$)/)?.[1];
  if (!code || Number(code) > 75) return result;
  if (code === '00') return 'DOBLE CERO 00';
  const number = Number(code);
  const words = numberWords[number] ?? [tens[Math.floor(number / 10) - 3], numberWords[number % 10]]
    .slice(0, number % 10 ? 2 : 1).join(' y ');
  return words.toUpperCase() + ' ' + code;
}

function animalTile([code, name], folder) {
  const label = (folder === 'tripleta' ? code.replace(/^0([1-9])$/, '$1') : code) + '-' + name;
  return `<button type="button" class="gua-animal" data-animal="${code}" aria-pressed="false" aria-label="${h(label)}">
    <img src="/assets/${folder}/${code}.png" width="85" height="85" alt=""><span>${h(label)}</span></button>`;
}

class GuacharoGame extends HTMLElement {
  connectedCallback() {
    this.gameId = this.getAttribute('game') ?? 'guacharo-activo';
    this.game = guacharoGames.get(this.gameId);
    const { folder, animals, hours, name, rules } = this.game;
    const millionaire = folder === 'guacharito';
    const chaima = folder === 'chaima';
    const panda = folder === 'panda';
    const tripleta = Boolean(this.game.pickCount);
    const pleno = millionaire || panda || tripleta;
    const centered = panda ? 5 : tripleta ? 6 : 0;
    const theme = millionaire ? 'millionaire' : folder;
    const logoSize = chaima ? [98, 65] : panda ? [71, 71] : tripleta ? [104, 105] : [81, 65];
    const tile = animal => animalTile(animal, folder);
    this.names = new Map(animals);
    this.date = guacharoDay();
    this.hours = new Set();
    this.animals = new Set();
    this.results = new Map();
    this.tickets = [];
    const rowSizes = [10, 10, 10, 10, 10, 9, 10, 9, 9, 9, 3];
    let offset = 2;
    const millionaireRows = millionaire ? rowSizes.map(size => {
      const row = animals.slice(offset, offset + size);
      offset += size;
      return `<div class="gua-row">${row.map(tile).join('')}</div>`;
    }).join('') : '';
    this.innerHTML = `<section class="gua-board gua-${theme}" aria-label="${h(name)}">
      <aside class="gua-schedule">
        <a class="gua-blue" href="${viewLink('animalitos')}" data-view="animalitos">Volver Lobby <span aria-hidden="true">⏴</span></a>
        <img class="gua-logo" src="/assets/${folder}/logo.png" width="${logoSize[0]}" height="${logoSize[1]}" alt="${h(name)}">
        ${hours.length ? `
        <h2>Horarios</h2>
        <div class="gua-hours">${hours.map(hour => `<button type="button" data-hour="${hour}" aria-pressed="false"><span>${hourLabel(hour)}</span><span class="gua-draw" hidden></span></button>`).join('')}
          <button type="button" data-gua="all" aria-pressed="false">Seleccionar todos</button></div>` : ''}
      </aside>
      <section class="gua-center" aria-label="Seleccionar animales">
        <div class="gua-controls"><button class="gua-blue" type="button" data-gua="history">Historial de Ticket 🎟</button>
          ${pleno ? `<button class="gua-pleno" type="button" data-gua="pleno"><img src="/assets/${folder}/pleno.png" width="162" height="${panda ? 30 : 43}" alt="Pleno"></button>`
            : chaima ? '' : '<button class="gua-red" type="button" data-gua="wheel">Ver rueda</button>'}</div>
        <div class="gua-animal-board"><div class="gua-zero">${animals.slice(0, 2).map(tile).join('')}</div>
        ${millionaire ? millionaireRows : `<div class="gua-grid">${animals.slice(2, centered ? -centered : undefined).map(tile).join('')}</div>`}
        ${centered ? `<div class="gua-row gua-${theme}-last">${animals.slice(-centered).map(tile).join('')}</div>` : ''}</div>
        <p class="gua-rules">${rules}</p>
      </section>
      <aside class="gua-ticket" aria-label="Ticket de ${h(name)}">
        <div class="gua-ticket-head"><span>Fecha<br><b data-gua-date>${formatDate(this.date)}</b></span>
          <span>Balance<br><b data-gua-balance>—</b></span></div>
        <form data-form="guacharo-ticket">
          <div class="gua-ticket-body">
            <div class="gua-ticket-entries"></div>
            <label class="gua-stake" hidden>Monto por jugada (Bs.)<input type="number" name="stake" min="0.01" max="999999999" step="0.01" placeholder="0,00"></label>
            <div class="gua-ticket-total"><span data-gua-count>Jugadas 0</span><span>Total<br><b data-gua-total>Bs. 0</b></span></div>
          </div>
          <button class="gua-red gua-generate" type="submit">Generar ticket</button>
          <p class="gua-status" role="status"></p>
        </form>
      </aside>
      <details class="parley-dock gua-dock" open><summary aria-label="Herramientas rápidas">›</summary>
        <button type="button" data-action="chat" aria-label="Chat">${parleyIcon('chat')}</button>
        <button type="button" data-action="parley-support" aria-label="Soporte">${parleyIcon('headset')}</button>
        <button type="button" data-action="account" aria-label="Cajero">${parleyIcon('cash')}</button>
        <button type="button" data-action="settings" aria-label="Configuración">${parleyIcon('settings')}</button>
      </details>
    </section>${millionaire || panda ? `<footer class="gua-footer${panda ? ' gua-panda-footer' : ''}"><img src="/assets/${panda ? 'panda/footer' : 'loteria/p360x'}.png" width="39" height="21" alt="P360x"></footer>` : ''}
    <dialog class="gua-dialog" aria-labelledby="gua-dialog-title">
      <div class="gua-dialog-head"><h2 id="gua-dialog-title"></h2><form method="dialog"><button type="submit" aria-label="Cerrar">×</button></form></div>
      <div class="gua-dialog-body"></div>
    </dialog>`;
    this.form = this.querySelector('[data-form="guacharo-ticket"]');
    this.stake = this.form.elements.stake;
    this.dialog = this.querySelector('dialog');
    this.status = this.querySelector('.gua-status');
    this.onclick = event => this.onControl(event);
    this.stake.addEventListener('input', () => this.updateTotal());
    this.renderPicks();
    this.refresh();
  }

  disconnectedCallback() {
    this.request?.abort();
    clearTimeout(this.timer);
  }

  setAccount(balance, tickets) {
    this.tickets = tickets.filter(ticket => (ticket.gameId ?? 'guacharo-activo') === this.gameId);
    this.querySelector('[data-gua-balance]').textContent = typeof balance === 'number' ? 'Bs. ' + money.format(balance) : '—';
  }

  ticketInput() {
    return { gameId: this.gameId, date: this.date, animals: [...this.animals].sort(), hours: [...this.hours].sort(), stake: this.stake.value };
  }

  setSaving(saving) {
    this.saving = saving;
    for (const control of this.querySelectorAll('[data-animal], .gua-generate, [name="stake"]')) {
      control.disabled = saving;
    }
    this.renderHours();
  }

  ticketCreated(id) {
    this.animals.clear();
    this.hours.clear();
    this.stake.value = '';
    this.renderPicks();
    this.status.textContent = `Ticket de prueba ${id} registrado.`;
  }

  async refresh() {
    const today = guacharoDay();
    if (today !== this.date) {
      this.date = today;
      this.hours.clear();
      this.results.clear();
      this.querySelector('[data-gua-date]').textContent = formatDate(today);
    }
    this.renderPicks();
    if (!this.game.hours.length) {
      this.timer = setTimeout(() => this.refresh(), 30_000);
      return;
    }
    const request = new AbortController();
    this.request = request;
    try {
      const response = await fetch('/api/lottery-results?' + new URLSearchParams({ category: 'animalitos', date: today }), { signal: request.signal });
      if (!response.ok) return;
      const data = await response.json();
      if (request.signal.aborted) return;
      const game = data.games.find(entry => entry.id === this.gameId);
      if (game?.rows.length) this.results = new Map(game.rows.map(row => [row.hour, row.result]));
      this.renderPicks();
    } catch {
      // Keep the last results while the source is unavailable.
    } finally {
      if (!request.signal.aborted) this.timer = setTimeout(() => this.refresh(), 30_000);
    }
  }

  availableHours() {
    return this.game.hours.filter(hour => !this.results.has(hour) && guacharoOpen(this.game, this.date, hour));
  }

  renderHours() {
    const all = this.querySelector('[data-gua="all"]');
    if (!all) return;
    const available = this.availableHours();
    for (const button of this.querySelectorAll('[data-hour]')) {
      const hour = button.dataset.hour;
      const result = this.results.get(hour);
      const badge = button.querySelector('.gua-draw');
      const number = result?.match(/(?:^|\s)(00|\d{1,2})(?=\s|$)/)?.[1];
      const code = number && (Number(number) ? number.padStart(2, '0') : number);
      badge.textContent = result && this.gameId === 'panda-plus' ? pandaResult(result)
        : this.names.has(code) ? this.names.get(code) + ' ' + code : result ?? '';
      badge.hidden = !result;
      button.disabled = this.saving || !available.includes(hour);
      button.setAttribute('aria-pressed', String(this.hours.has(hour)));
    }
    all.disabled = this.saving || !available.length;
    all.setAttribute('aria-pressed', String(!!available.length && available.every(hour => this.hours.has(hour))));
  }

  updateTotal() {
    const count = lotteryPlayCount(this.game, this.animals.size, this.hours.size);
    this.querySelector('[data-gua-count]').textContent = 'Jugadas ' + count;
    this.querySelector('[data-gua-total]').textContent = 'Bs. ' + (count && this.stake.value ? money.format(count * Number(this.stake.value)) : '0');
  }

  renderPicks() {
    const available = this.availableHours();
    this.hours = new Set([...this.hours].filter(hour => available.includes(hour)));
    for (const button of this.querySelectorAll('[data-animal]')) {
      button.setAttribute('aria-pressed', String(this.animals.has(button.dataset.animal)));
    }
    const entries = this.querySelector('.gua-ticket-entries');
    entries.innerHTML = `${this.hours.size ? `<p><strong>Horarios:</strong> ${[...this.hours].sort().map(hourLabel).join(', ')}</p>` : ''}
      ${this.animals.size ? `<ul>${[...this.animals].map(code => `<li><span>${code} · ${h(this.names.get(code))}</span>
        <button type="button" data-remove="${code}" aria-label="Quitar ${h(this.names.get(code))}">×</button></li>`).join('')}</ul>` : ''}`;
    this.querySelector('.gua-stake').hidden = !lotteryPlayCount(this.game, this.animals.size, this.hours.size);
    this.stake.required = !this.querySelector('.gua-stake').hidden;
    this.renderHours();
    this.updateTotal();
  }

  show(title, content) {
    this.dialog.querySelector('h2').textContent = title;
    this.dialog.querySelector('.gua-dialog-body').innerHTML = content;
    this.dialog.showModal();
  }

  onControl(event) {
    const button = event.target.closest('button');
    if (!button || this.saving) return;
    const { animal, hour, remove, gua } = button.dataset;
    if (gua === 'history') {
      this.show('Historial de Ticket', `<p>Tickets de ${h(this.game.name)} con saldo de prueba.</p>
        <ul class="gua-history">${this.tickets.map(ticket => `<li><strong>${h(ticket.id)}</strong> · ${formatDate(ticket.date)} · Bs. ${money.format(ticket.amount)}
          <div>${ticket.animals.map(code => h(code + ' · ' + this.names.get(code))).join(', ')}</div><div>${ticket.hours.map(hourLabel).join(', ')}</div></li>`).join('')
          || '<li>Aún no hay tickets registrados.</li>'}</ul>
        <a href="${viewLink('resultados-animalitos')}" data-view="resultados-animalitos">${this.game.pickCount ? 'Consultar sorteos de Animalitos' : 'Consultar resultados de Animalitos'}</a>`);
      return;
    }
    if (gua === 'wheel') {
      this.show('Rueda de Guácharo Activo', `<div class="gua-wheel">${this.game.animals.map(animal => animalTile(animal, this.game.folder)).join('')}</div>`);
      this.renderPicks();
      return;
    }
    if (gua === 'pleno') {
      this.show('Pleno', `<p>${h(this.game.rules)}.</p><p>${this.game.pickCount
        ? 'Selecciona tres animales e indica el monto de prueba.'
        : 'Selecciona un número, el horario y el monto de prueba.'}</p>`);
      return;
    }
    if (animal) {
      if (this.animals.has(animal)) this.animals.delete(animal);
      else if (this.game.pickCount && this.animals.size >= this.game.pickCount) {
        this.status.textContent = 'Quita un animal antes de seleccionar otro.';
        return;
      } else this.animals.add(animal);
    } else if (hour) {
      if (this.hours.has(hour)) this.hours.delete(hour);
      else if (this.availableHours().includes(hour)) this.hours.add(hour);
    } else if (remove) {
      this.animals.delete(remove);
    } else if (gua === 'all') {
      const available = this.availableHours();
      this.hours = new Set(available.every(value => this.hours.has(value)) ? [] : available);
    } else return;
    this.status.textContent = '';
    this.renderPicks();
  }
}

customElements.define('guacharo-game', GuacharoGame);
