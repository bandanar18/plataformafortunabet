import { escapeHtml as h, parleyIcon } from './screens.js';

export const kinielaViews = new Set(['quiniela', 'liga-kiniela']);

const edition = 'Kiniela Champions VII';
const deadline = Date.parse('2027-01-19T16:00:00-04:00');
const unit = 1000;
const amount = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const matches = [
  { home: 'Aston Villa', away: 'Dortmund', crests: ['aston-villa', 'dortmund'] },
  { home: 'Inter', away: 'Liverpool', crests: ['inter', 'liverpool'] },
];
const recent = [
  ['34558', 'HAAAAEAAAA'], ['34601', 'HAAAAHAAAA'], ['34597', 'HHEAHHEHAE'],
  ['34635', 'AEHEHEEHEE'], ['34589', 'HAAAEHAHAH'], ['34581', 'AAAAAAHAAA'],
  ['34641', 'HAAAHHAAHA'], ['34579', 'HAHHAHAAHA'], ['34643', 'HAAAAEEEAA'],
  ['34549', 'HAEAAEEAAE'], ['34538', 'HHHHHHHHHH'], ['34634', 'HAEEHAAHAA'],
];
const draftKey = 'fortuna-kiniela-champions-vii';
const letters = ['H', 'E', 'A'];

const crest = name => `<img class="kin-crest" src="/assets/kiniela-${name}.png" width="38" height="38" alt="">`;
const action = (name, text, extra = '') => `<button type="button" data-kin="${name}" ${extra}>${text}</button>`;
const labelFor = (match, side) => ({ H: match.home, E: 'Empate', A: match.away })[side];
const strip = pattern => `<span class="kin-dots" aria-hidden="true">${[...pattern].map(side => `<i data-side="${side}"></i>`).join('')}</span>`;

function matchRow(match, index) {
  return `<div class="kin-match">
    <div class="kin-number">${index + 1}</div>
    <div class="kin-match-meta"><div><strong>Martes 19 enero - 04:00 pm</strong><span>UEFA CHAMPIONS LEAGUE</span></div>
      ${action('fixture', '?', `data-index="${index}" aria-label="Detalles de ${h(match.home)} vs ${h(match.away)}"`)}</div>
    <div class="kin-outcomes">
      ${crest(match.crests[0])}
      ${letters.map(side => action('pick', side === 'E' ? 'E' : h(labelFor(match, side)),
        `data-index="${index}" data-side="${side}" aria-pressed="false" aria-label="${h(labelFor(match, side))}${side === 'E' ? ` en ${h(match.home)} vs ${h(match.away)}` : ''}"`)).join('')}
      ${crest(match.crests[1])}
    </div>
  </div>`;
}

class LigaKiniela extends HTMLElement {
  connectedCallback() {
    this.picks = matches.map(() => []);
    try {
      const stored = JSON.parse(sessionStorage.getItem(draftKey));
      if (Array.isArray(stored) && stored.length === matches.length) {
        this.picks = stored.map(column => letters.filter(side => Array.isArray(column) && column.includes(side)));
      }
    } catch {}
    this.innerHTML = `<div class="kin-scroll"><section class="kin-board" aria-label="Liga Kiniela">
      <div class="kin-hero">
        <div class="kin-hero-left">
          <img class="kin-logo" src="/assets/liga-kiniela.png" width="77" height="86" alt="Liga Kiniela">
          <section class="kin-panel kin-timer"><h2>La quiniela cierra en</h2><strong data-kin-clock></strong></section>
        </div>
        <div class="kin-hero-center">
          <section class="kin-panel kin-prize"><h2>Premio 🏅</h2><strong>Bs. ${amount.format(3_000_000)}</strong></section>
          <section class="kin-panel kin-edition"><h2>Quiniela</h2><h2>Precio</h2>
            <strong>🏆 ${edition} 🏆</strong><strong><span>Bs. ${amount.format(unit)}</span></strong></section>
        </div>
        <div class="kin-hero-actions">${action('champions', 'Campeones <span aria-hidden="true">🏆</span>')}${action('menu', 'Menú')}</div>
      </div>
      <section class="kin-recent" aria-labelledby="kin-recent">
        <div class="kin-recent-heading"><h2 id="kin-recent">🎫 Tickets recientes de esta quiniela</h2>
          <span>Presiona uno para ver las jugadas e incluso, ¡copiarlo!</span></div>
        <div class="kin-tickets" tabindex="0" aria-label="Carrusel de tickets recientes">
          ${recent.map(([id, pattern], index) => action('recent', `<small>Ticket</small><strong>#${id}</strong>${strip(pattern)}`, `data-index="${index}" aria-label="Ver ticket ${id}"`)).join('')}
        </div>
      </section>
      <section class="kin-side">
        ${action('results', '<span>Presiona aquí para ver los resultados de la quiniela:</span><strong>🏆 Kiniela Champions VI 🏆</strong>')}
        <h2 class="kin-heading">Quinielas disponibles</h2>
        ${action('edition', `<small>Código</small><strong>🏆 ${edition} 🏆 ⚽</strong>
          <small>Acumulado</small><strong>Bs. ${amount.format(3_000_000)}</strong>`, 'aria-current="true"')}
        <h2 class="kin-heading">Información y reglas sobre la quiniela</h2>
        <details class="kin-rules"><summary>Ver información <span aria-hidden="true">↓</span></summary>
          <p>Marca un resultado por partido o selecciona varias opciones para armar combinaciones. E significa empate.</p>
          <p>Esta vista de prueba incluye los dos partidos visibles en la captura. Los boletos se pueden consultar y copiar como ejemplos.</p>
        </details>
      </section>
      <section class="kin-play" aria-labelledby="kin-play">
        <h2 class="kin-heading" id="kin-play">Selecciona tus jugadas</h2>
        ${matches.map(matchRow).join('')}
        <div class="kin-summary"><div data-kin-summary></div>
          ${action('clear', 'Limpiar')}${action('review', 'Ver mi selección')}</div>
      </section>
      <button type="button" class="kin-menu-float" data-kin="menu" aria-label="Abrir menú de Quinielas">☰ Menú</button>
      <details class="parley-dock kin-dock" open><summary aria-label="Herramientas rápidas">›</summary>
        <button type="button" data-action="chat" aria-label="Chat">${parleyIcon('chat')}</button>
        <button type="button" data-action="parley-support" aria-label="Soporte">${parleyIcon('headset')}</button>
        <button type="button" data-action="account" aria-label="Cajero">${parleyIcon('cash')}</button>
        <button type="button" data-action="settings" aria-label="Configuración">${parleyIcon('settings')}</button>
      </details>
    </section></div>
    <dialog class="kin-dialog" aria-labelledby="kin-dialog-title"><div class="kin-dialog-head">
      <h2 id="kin-dialog-title"></h2><form method="dialog"><button type="submit" aria-label="Cerrar">×</button></form></div>
      <div class="kin-dialog-body"></div></dialog>`;
    this.dialog = this.querySelector('dialog');
    this.onclick = event => this.handleAction(event);
    this.updateSelection();
    this.updateClock();
    this.clock = setInterval(() => this.updateClock(), 1000);
  }

  disconnectedCallback() {
    clearInterval(this.clock);
  }

  updateClock() {
    const seconds = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
    this.querySelector('[data-kin-clock]').textContent = seconds
      ? `${Math.floor(seconds / 86400)}D ${Math.floor(seconds / 3600) % 24}H ${Math.floor(seconds / 60) % 60}M ${seconds % 60}S`
      : 'Cerrada';
  }

  updateSelection() {
    const combinations = this.picks.reduce((total, choices) => total * choices.length, 1);
    for (const button of this.querySelectorAll('button[data-kin="pick"]')) {
      button.setAttribute('aria-pressed', String(this.picks[button.dataset.index].includes(button.dataset.side)));
    }
    this.querySelector('[data-kin-summary]').textContent = `Combinaciones: ${combinations} · Total estimado: Bs. ${amount.format(combinations * unit)}`;
    this.querySelector('button[data-kin="review"]').disabled = !combinations;
  }

  saveSelection() {
    try { sessionStorage.setItem(draftKey, JSON.stringify(this.picks)); } catch {}
    this.updateSelection();
  }

  show(title, markup) {
    this.dialog.querySelector('h2').textContent = title;
    this.dialog.querySelector('.kin-dialog-body').innerHTML = markup;
    if (!this.dialog.open) this.dialog.showModal();
  }

  ticketList(picks) {
    return `<ul class="kin-ticket-detail">${matches.map((match, index) =>
      `<li><span>${h(match.home)} vs ${h(match.away)}</span><strong>${picks[index].map(side => h(labelFor(match, side))).join(' / ')}</strong></li>`).join('')}</ul>`;
  }

  handleAction(event) {
    const trigger = event.target.closest('button[data-kin]');
    if (!trigger) return;
    const index = Number(trigger.dataset.index);
    switch (trigger.dataset.kin) {
      case 'pick': {
        const side = trigger.dataset.side;
        const current = this.picks[index];
        this.picks[index] = current.includes(side) ? current.filter(item => item !== side) : [...current, side];
        this.saveSelection();
        break;
      }
      case 'recent': {
        const [id, pattern] = recent[index];
        this.show(`Ticket #${id}`, this.ticketList(matches.map((_, i) => [pattern[i]]))
          + action('copy', 'Copiar jugadas visibles', `data-index="${index}"`));
        break;
      }
      case 'copy':
        this.picks = matches.map((_, i) => [recent[index][1][i]]);
        this.saveSelection();
        this.dialog.close();
        this.querySelector('.kin-play').scrollIntoView({ block: 'start' });
        this.querySelector('[data-side][aria-pressed="true"]').focus({ preventScroll: true });
        break;
      case 'clear':
        this.picks = matches.map(() => []);
        this.saveSelection();
        break;
      case 'review':
        this.show('Mi selección', this.ticketList(this.picks) + `<p>${h(this.querySelector('[data-kin-summary]').textContent)}</p>`);
        break;
      case 'champions':
        this.show('Campeones', '<p>El listado de campeones no está incluido en la referencia.</p>');
        break;
      case 'results':
        this.show('Resultados · Kiniela Champions VI', '<p>Los resultados de esta edición no están incluidos en la referencia.</p>');
        break;
      case 'fixture':
        this.show(`${matches[index].home} vs ${matches[index].away}`, '<p>UEFA Champions League · Martes 19 de enero · 04:00 p. m.</p>');
        break;
      case 'menu':
        this.show('Menú', `<div class="kin-dialog-menu">${action('edition', 'Seleccionar jugadas')}
          ${action('info', 'Información y reglas')}${action('results', 'Resultados de la edición anterior')}
          ${action('champions', 'Campeones')}</div>`);
        break;
      case 'edition':
        if (this.dialog.open) this.dialog.close();
        this.querySelector('.kin-play').scrollIntoView({ block: 'start' });
        break;
      case 'info':
        this.dialog.close();
        this.querySelector('.kin-rules').open = true;
        this.querySelector('.kin-rules').scrollIntoView({ block: 'nearest' });
        break;
    }
  }
}

customElements.define('liga-kiniela', LigaKiniela);
