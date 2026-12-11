import { lotteryGames } from './lottery-games.js';
import { escapeHtml as h, parleyIcon } from './screens.js';
import { viewLink } from './routes.js';
import { guacharoGames } from './guacharo-game.js';

const featuredIds = ['guacharo', 'guacharito', 'kiniela', 'chaima', 'panda', 'tripleta'];
const tabs = [
  ['all', 'Todos'], ['animalitos', 'Animalitos'], ['triples', 'Triples'],
  ['tripletas', 'Tripletas'], ['lotto', 'Lotto'], ['kiniela', 'Kiniela'],
];
const slides = ['guacharo', 'guacharito', 'kiniela', 'panda'];
const games = new Map(lotteryGames.map(game => [game.id, game]));
const art = id => '/assets/loteria/' + id + '.png';
const normalize = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const multiplier = game => `${game.multiplier}x1`;

function gameCard(game) {
  const body = `<img src="${art(game.id)}" width="150" height="133" alt="" loading="lazy">
    <strong>${h(game.name)}</strong>${game.multiplier ? `<small>${multiplier(game)}</small>` : ''}`;
  if (guacharoGames.has(game.resultId)) return `<a class="lobby-game" href="${viewLink(game.resultId)}" data-view="${game.resultId}">${body}</a>`;
  return game.category === 'kiniela'
    ? `<a class="lobby-game" href="${viewLink('liga-kiniela')}" data-view="liga-kiniela">${body}</a>`
    : `<button type="button" class="lobby-game" data-lobby-game="${game.id}">${body}</button>`;
}

class LotteryLobby extends HTMLElement {
  connectedCallback() {
    this.category = this.getAttribute('category') === 'triples-terminales' ? 'triples' : 'all';
    this.innerHTML = `<section class="lobby-shell" aria-label="Catálogo de Lotería">
      <div class="lobby-banner" aria-label="Promociones de Lotería">
        <div class="lobby-slide"></div>
        <div class="lobby-dots" aria-label="Seleccionar banner">${slides.map((id, index) =>
          `<button type="button" data-lobby-slide="${index}" aria-label="${h(games.get(id).name)}"></button>`).join('')}</div>
      </div>
      <div class="lobby-toolbar"><div class="lobby-width lobby-toolbar-inner">
        <nav aria-label="Categorías de Lotería">${tabs.map(([id, title]) =>
          `<button type="button" data-lobby-tab="${id}" aria-pressed="${id === this.category}">${id === 'kiniela' ? '<small>Nuevo</small> ' : ''}${title}</button>`).join('')}</nav>
        <div class="lobby-controls"><select aria-label="Multiplicador" name="multiplier">
          <option value="">Multiplicador</option>${[30, 37, 40, 50, 60, 70].map(value => `<option value="${value}">${value}x1</option>`).join('')}</select>
          <label class="lobby-search"><span aria-hidden="true">⌕</span><input type="search" name="search" aria-label="Buscar juegos" placeholder="Buscar juegos"></label></div>
      </div></div>
      <div class="lobby-width lobby-products">
        <section class="lobby-featured"><h2>Productos destacados <span aria-hidden="true">★</span></h2><div class="lobby-grid"></div></section>
        <section class="lobby-explore"><h2>Explorar los juegos</h2><div class="lobby-grid"></div>
          <p class="lobby-empty" role="status" hidden>No hay juegos que coincidan con los filtros.</p></section>
      </div>
      <footer class="lobby-footer">
        <img src="/assets/loteria/p360x.png" width="52" height="28" alt="P360x">
        <span>© 2026 P360x. Todos los derechos reservados.</span>
        <a href="${viewLink('resultados-animalitos')}" data-view="resultados-animalitos">Consultar resultados</a>
      </footer>
      <details class="parley-dock lobby-dock" open><summary aria-label="Herramientas rápidas">›</summary>
        <button type="button" data-action="chat" aria-label="Chat">${parleyIcon('chat')}</button>
        <button type="button" data-action="parley-support" aria-label="Soporte">${parleyIcon('headset')}</button>
        <button type="button" data-action="account" aria-label="Cajero">${parleyIcon('cash')}</button>
        <button type="button" data-action="settings" aria-label="Configuración">${parleyIcon('settings')}</button>
      </details>
    </section>
    <dialog class="lobby-dialog" aria-labelledby="lobby-dialog-title">
      <div class="lobby-dialog-head"><h2 id="lobby-dialog-title"></h2>
        <form method="dialog"><button type="submit" aria-label="Cerrar">×</button></form></div>
      <div class="lobby-dialog-body"></div>
    </dialog>`;
    this.search = this.querySelector('input[name="search"]');
    this.multiplier = this.querySelector('select');
    this.dialog = this.querySelector('dialog');
    this.search.addEventListener('input', () => this.renderGames());
    this.multiplier.addEventListener('change', () => this.renderGames());
    this.dialog.addEventListener('close', () => this.dialog.querySelector('.lobby-dialog-body').replaceChildren());
    this.onclick = event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.lobbyTab) {
        this.category = button.dataset.lobbyTab;
        for (const tab of this.querySelectorAll('[data-lobby-tab]')) {
          tab.setAttribute('aria-pressed', String(tab === button));
        }
        this.renderGames();
      } else if (button.dataset.lobbySlide != null) {
        this.renderSlide(Number(button.dataset.lobbySlide));
      } else if (button.dataset.lobbyGame) {
        this.openGame(games.get(button.dataset.lobbyGame));
      }
    };
    this.renderSlide(0);
    this.renderGames();
  }

  renderSlide(index) {
    const id = slides[index];
    const game = games.get(id);
    const slide = this.querySelector('.lobby-slide');
    slide.dataset.slide = id;
    slide.innerHTML = index === 0
      ? `<a href="${viewLink('guacharo-activo')}" data-view="guacharo-activo" aria-label="Abrir Guácharo Activo"><img src="/assets/loteria/guacharo-banner.jpg" width="1759" height="419" alt="Tus animalitos favoritos todos los días · Guácharo Activo"></a>`
      : `<div class="lobby-slide-card"><img src="${art(id)}" width="150" height="133" alt="">
        <div><strong>${h(game.name)}</strong>
        ${id === 'kiniela'
          ? `<a class="button" href="${viewLink('liga-kiniela')}" data-view="liga-kiniela">Ver quiniela</a>`
          : guacharoGames.has(game.resultId) ? `<a class="button" href="${viewLink(game.resultId)}" data-view="${game.resultId}">Ver juego</a>`
          : `<button class="button" type="button" data-lobby-game="${id}">Ver juego</button>`}</div></div>`;
    for (const dot of this.querySelectorAll('[data-lobby-slide]')) {
      dot.setAttribute('aria-pressed', String(Number(dot.dataset.lobbySlide) === index));
    }
  }

  renderGames() {
    const query = normalize(this.search.value.trim());
    const value = this.multiplier.value;
    const filtered = lotteryGames.filter(game => (!value || game.multiplier === Number(value))
      && (this.category === 'all' || game.category === this.category)
      && normalize(game.name).includes(query));
    const featured = this.querySelector('.lobby-featured');
    const highlights = featuredIds.map(id => games.get(id)).filter(game => filtered.includes(game));
    featured.hidden = !highlights.length;
    featured.querySelector('.lobby-grid').innerHTML = highlights.map(gameCard).join('');
    this.querySelector('.lobby-explore .lobby-grid').innerHTML = filtered.map(gameCard).join('');
    this.querySelector('.lobby-empty').hidden = Boolean(filtered.length);
  }

  openGame(game) {
    const category = ['triples', 'tripletas'].includes(game.category) ? 'triples-terminales' : 'animalitos';
    this.dialog.querySelector('h2').textContent = game.name;
    const allResults = category === 'animalitos' ? 'resultados-animalitos' : 'resultados-triples';
    const byGame = game.category !== 'tripletas';
    this.dialog.querySelector('.lobby-dialog-body').innerHTML = `<div class="lobby-game-info">
      <img src="${art(game.id)}" width="90" height="80" alt="">
      <div>${game.multiplier ? `<strong>Multiplicador de referencia: ${multiplier(game)}</strong>` : ''}
        <a href="${viewLink(allResults)}" data-view="${allResults}">Ver todos los resultados</a></div></div>
      ${byGame ? `<lottery-results category="${category}" game="${h(game.resultId)}"></lottery-results>`
        : '<p>El historial de Tripleta no está disponible en la fuente de resultados.</p>'}`;
    this.dialog.showModal();
  }
}

customElements.define('lottery-lobby', LotteryLobby);
