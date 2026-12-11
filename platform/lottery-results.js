import { escapeHtml as h } from './screens.js';
import { viewLink } from './routes.js';

const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' });
const localTime = new Intl.DateTimeFormat('es-VE', { timeZone: 'America/Caracas', hour: '2-digit', minute: '2-digit' });
const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const names = { 'lotoven.com': 'LotoVen', 'elgrandatero.com.ve': 'El Grandatero', 'sorteolisto.com': 'SorteoListo',
  'resultado-animalitos.com': 'Resultado Animalitos' };
const source = (url, label) => url
  ? `<a class="lottery-source" target="_blank" rel="noopener noreferrer" href="${h(url)}">${h(label ?? names[new URL(url).hostname] ?? new URL(url).hostname)}</a>`
  : h(label);

class LotteryResults extends HTMLElement {
  connectedCallback() {
    const today = localDate.format(new Date());
    const game = this.getAttribute('game');
    const category = this.getAttribute('category');
    this.innerHTML = `${game ? '' : `<nav class="action-row" aria-label="Resultados de lotería">
      <a class="button" href="${viewLink('animalitos')}" data-view="animalitos">Catálogo de Lotería</a>
      <a class="button" href="${viewLink('resultados-animalitos')}" data-view="resultados-animalitos" ${category === 'animalitos' ? 'aria-current="page"' : ''}>Animalitos</a>
      <a class="button" href="${viewLink('resultados-triples')}" data-view="resultados-triples" ${category === 'triples-terminales' ? 'aria-current="page"' : ''}>Triples y terminales</a>
    </nav>`}
    <form class="form-grid surface">
      <label>Fecha del sorteo<input type="date" name="date" value="${today}" max="${today}" required></label>
      ${game ? '' : '<label>Buscar sorteo<input type="search" name="search" placeholder="P. ej. La Granjita"></label>'}
      <button class="button primary" type="submit">Consultar</button>
    </form>
    ${game ? '' : `<details class="surface"><summary>Buscar un número o animal en resultados recientes</summary>
      <form class="form-grid lottery-api-search">
        <label>Número o animal<input type="search" name="term" maxlength="40" placeholder="P. ej. 05 o León" required></label>
        <button class="button" type="submit">Buscar en SorteoListo</button>
      </form><div class="lottery-matches" role="status"></div>
    </details>`}
    <p class="notice lottery-status" role="status"></p><div class="lottery-grid"></div>`;
    const form = this.querySelector('form');
    this.date = form.elements.date;
    this.search = form.elements.search;
    this.status = this.querySelector('.lottery-status');
    this.grid = this.querySelector('.lottery-grid');
    form.addEventListener('submit', event => {
      event.preventDefault();
      this.selectedDate = this.date.value;
      this.searchRequest?.abort();
      this.querySelector('.lottery-matches')?.replaceChildren();
      this.refresh();
    });
    this.selectedDate = today;
    const apiSearch = this.querySelector('.lottery-api-search');
    apiSearch?.addEventListener('submit', event => {
      event.preventDefault();
      this.searchRecent(apiSearch.elements.term.value);
    });
    this.visibility = () => {
      if (!document.hidden && !this.request && this.selectedDate === localDate.format(new Date())) this.refresh();
    };
    document.addEventListener('visibilitychange', this.visibility);
    this.search?.addEventListener('input', () => this.renderResults());
    this.refresh();
  }

  disconnectedCallback() {
    this.request?.abort();
    this.searchRequest?.abort();
    clearTimeout(this.timer);
    document.removeEventListener('visibilitychange', this.visibility);
  }

  async searchRecent(term) {
    this.searchRequest?.abort();
    const request = new AbortController();
    this.searchRequest = request;
    const output = this.querySelector('.lottery-matches');
    output.textContent = 'Buscando…';
    const params = new URLSearchParams({ category: this.getAttribute('category'), date: this.selectedDate, q: term });
    try {
      const response = await fetch('/api/lottery-search?' + params, { signal: request.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (request.signal.aborted) return;
      output.innerHTML = data.length ? `<ul>${data.map(row => `<li>${h(row.hour)} · ${h(row.name)} · <strong>${h(row.result)}</strong> · ${source(row.url)}</li>`).join('')}</ul>`
        : 'No se encontraron coincidencias para la fecha consultada. La búsqueda cubre los últimos 14 días.';
    } catch (error) {
      if (!request.signal.aborted) output.textContent = error.message;
    }
  }

  async refresh() {
    clearTimeout(this.timer);
    this.request?.abort();
    const request = new AbortController();
    this.request = request;
    if (this.data?.date !== this.selectedDate) {
      this.data = null;
      this.grid.replaceChildren();
    }
    this.grid.setAttribute('aria-busy', 'true');
    if (!this.data) this.status.textContent = 'Consultando resultados…';
    const params = new URLSearchParams({ category: this.getAttribute('category'), date: this.selectedDate });
    try {
      const response = await fetch('/api/lottery-results?' + params, { signal: request.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (request.signal.aborted) return;
      this.data = data;
      this.date.max = data.today;
      this.renderResults();
    } catch (error) {
      if (!request.signal.aborted) {
        this.status.textContent = error.message === 'Selecciona una categoría y una fecha válida hasta hoy.'
          ? error.message : 'La consulta falló. Vuelve a pulsar Consultar para reintentar.';
        if (this.data) this.status.textContent += ' Se conservan los últimos resultados mostrados.';
      }
    } finally {
      if (!request.signal.aborted) {
        this.request = null;
        this.grid.removeAttribute('aria-busy');
        if (!document.hidden && this.selectedDate === localDate.format(new Date())) {
          this.timer = setTimeout(() => { if (!document.hidden) this.refresh(); }, this.data?.refreshIntervalMs ?? 30_000);
        }
      }
    }
  }

  renderResults() {
    if (!this.data) return;
    const { available, games, checkedAt, warnings, date, today, providerConnected, refreshIntervalMs } = this.data;
    const term = normalize(this.search?.value.trim() ?? '');
    const gameId = this.getAttribute('game');
    const filtered = games.filter(game => gameId ? game.id === gameId : normalize(game.name).includes(term));
    const withResults = filtered.filter(game => game.rows.length);
    const withoutResults = filtered.filter(game => !game.rows.length);
    const when = checkedAt ? ' Revisión: ' + localTime.format(new Date(checkedAt)) + ' (Venezuela).' : '';
    const notice = available ? `${withResults.length} de ${filtered.length} sorteos del catálogo con resultados para ${date}.${when}`
      : 'Las fuentes no respondieron. Puedes revisar el catálogo o reintentar la consulta.';
    const live = date === today ? ` Consulta automática cada ${refreshIntervalMs / 1000} s mientras la pestaña esté visible.` : '';
    this.status.textContent = notice + live + (providerConnected ? ' API del proveedor conectada.' : '')
      + (available && warnings.length ? ' Fuentes sin respuesta: ' + warnings.join(', ') + '.' : '');
    this.grid.innerHTML = withResults.map(game => `<article class="surface"><h2>${h(game.name)}</h2>
      <table class="lottery-table"><thead><tr><th scope="col">Hora</th><th scope="col">Resultado</th><th scope="col">Fuente</th></tr></thead>
      <tbody>${game.rows.map(row => `<tr><td>${h(row.hour)}</td><td><strong>${h(row.result)}</strong></td><td>${source(row.url, row.sourceName)}</td></tr>`).join('')}</tbody>
      </table></article>`).join('') + (withoutResults.length ? `<section class="surface lottery-missing">
      <h2>Catálogo sin resultados disponibles para esta fecha</h2><ul>
      ${withoutResults.map(game => `<li>${h(game.name)}${game.links.length ? ' · ' + game.links.map(source).join(' · ')
        : game.unpublished ? ' · sin publicaciones encontradas en las fuentes integradas' : ''}</li>`).join('')}
      </ul></section>` : '') + (!filtered.length ? '<p>No se encontró un sorteo con ese nombre.</p>' : '');
  }
}

customElements.define('lottery-results', LotteryResults);
