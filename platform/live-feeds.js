import { escapeHtml as h, parleyIcon } from './screens.js';

const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' });
const hourFormat = new Intl.DateTimeFormat('es-VE', { timeZone: 'America/Caracas', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const matchDate = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Caracas' });
const normalize = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const quoteKey = quote => JSON.stringify([quote.market ?? 'moneyline', quote.side, quote.threshold ?? null, quote.line]);
const signed = number => number > 0 ? '+' + number : String(number);
const phaseNames = { in: 'En vivo', post: 'Finalizado', pre: 'Programado' };
const sportIcons = {
  'Fútbol': '⚽', Baloncesto: '🏀', 'Béisbol': '⚾', 'Hockey sobre hielo': '🏒', Tenis: '🎾',
  Boxeo: '🥊', Rugby: '🏉', Bandy: '🏑', 'Fútbol americano': '🏈', 'Fútbol canadiense': '🏈',
  'Tenis de mesa': '🏓', Voleibol: '🏐', Waterpolo: '🤽', 'Fútbol sala': '⚽', MMA: '🥋',
  Golf: '⛳', Automovilismo: '🏎️', Lacrosse: '🥍',
};
const leagueKey = event => JSON.stringify([event.sport, event.leagueId ?? event.league]);
const dayOffset = (offset, from = dateFormat.format(new Date())) => {
  const date = new Date(from + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};
const marketColumns = [
  [['moneyline', '3WAY SIN OT'], ['spread', 'HANDICAP SIN OT'], ['second-result', '2DO TIEMPO 3WAY'],
    ['first-spread', '1A MITAD HANDICAP ML'], ['second-spread', '2A MITAD HANDICAP'],
    ['away-scores-both', 'VISITANTE MARCA EN AMBAS PARTES'], ['both-score', 'AMBOS EQUIPOS MARCAN'],
    ['away-total', 'VISITANTE TOTAL SIN OT 2']],
  [['total', 'TOTAL SIN OT'], ['first-result', '1ER TIEMPO 3WAY'], ['double-chance', 'DOBLE OPORTUNIDAD'],
    ['first-total', '1A MITAD TOTAL ML'], ['second-total', '2A MITAD TOTAL SIN OT'],
    ['away-wins-both', 'VISITANTE GANA AMBAS MITADES'], ['exact-score', 'MARCADOR EXACTO CAS-VIS 1'],
    ['home-total', 'CASA TOTAL SIN OT 2']],
];
const fullGameMarkets = [['moneyline', 'GANADOR DEL PARTIDO'], ['spread', 'HÁNDICAP DEL PARTIDO'], ['total', 'TOTAL DEL PARTIDO']];
const teamIcon = side => `<svg class="parley-shirt ${side}" viewBox="0 0 32 32" aria-hidden="true">
  <path fill="currentColor" stroke="var(--shirt-edge)" stroke-width="1.2" d="M8 5 3 9l3 4 3-2v16h14V11l3 2 3-4-5-4h-4.5a3.5 3.5 0 0 1-7 0z"/>
  ${side === 'home' ? '<path fill="#18181b" d="M11.5 8h2.2v18.5h-2.2zm6.8 0h2.2v18.5h-2.2z"/>'
    : '<path fill="#eab308" d="M9.5 13h13v2.2h-13z"/><path fill="none" stroke="#eab308" stroke-width="1.6" d="M12.5 5a3.5 3.5 0 0 0 7 0"/>'}
</svg>`;

async function getJson(path, signal) {
  const response = await fetch(path, { signal });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

class SportsScoreboard extends HTMLElement {
  connectedCallback() {
    const live = this.hasAttribute('live');
    const markets = this.hasAttribute('markets');
    const today = dateFormat.format(new Date());
    this.innerHTML = `<section class="${markets ? 'parley-feed' : 'surface feed-panel'}" aria-label="${markets ? 'Partidos y mercados' : 'Marcadores deportivos'}">
      ${markets ? '' : '<h2>Marcadores · ESPN</h2>'}
      ${markets ? '<div class="parley-toolbar"></div><div class="parley-mentor" hidden></div><details class="parley-filters"><summary>Filtros</summary>' : ''}
      <form class="form-grid">
        ${live ? '' : `<label>Fecha (Venezuela)<input type="date" name="day" value="${today}" required></label>`}
        <label>Estado<select name="phase"><option value="all">Todos</option><option value="in">En vivo</option>
          <option value="post">Finalizados</option><option value="pre">Programados</option></select></label>
        <label>Deporte<select name="sport"><option value="">Todos</option></select></label>
        ${markets ? '<label class="score-market-filter"><input type="checkbox" name="withOdds"> Solo partidos con cuotas</label>' : ''}
        <button class="button" type="submit">Actualizar</button>
      </form>
      ${markets ? '</details>' : live ? '' : `<div class="action-row score-days" aria-label="Fechas de partidos">
        <button class="chip" type="button" data-day="-1">Ayer</button>
        <button class="chip" type="button" data-day="0">Hoy</button>
      </div>`}
      <p class="subtle" role="status"></p>
      <div class="${markets ? 'parley-list' : 'score-list'}"></div>
      <button class="button score-more feed-more" type="button" hidden>Ver más eventos</button></section>`;
    this.form = this.querySelector('form');
    this.status = this.querySelector('[role="status"]');
    this.list = this.querySelector('.score-list, .parley-list');
    this.more = this.querySelector('.score-more');
    this.limit = 24;
    this.day = today;
    this.dateMode = 'today';
    this.form.elements.phase.value = markets ? 'pre' : live ? 'in' : this.hasAttribute('history') ? 'post' : 'all';
    this.selected = new Map();
    this.collapsed = new Set();
    this.dismissed = new Set();
    this.openMarkets = new Set();
    this.detailTab = 'markets';
    this.list.addEventListener('click', event => {
      const button = event.target.closest('button[data-match]');
      if (!button || !this.data || this.data.stale) return;
      const match = this.data.events.find(item => item.id === button.dataset.match);
      const market = match?.markets.find(item => quoteKey(item) === button.dataset.quote);
      if (!market || match.stale || Date.parse(match.date) <= Date.now()) return;
      this.dispatchEvent(new CustomEvent('parlay-pick', { bubbles: true, detail: {
        ...market, eventId: match.id, day: dateFormat.format(new Date(match.date)), startsAt: match.date,
        event: match.teams.map(team => team.name).join(' vs '),
      } }));
    });
    if (markets) {
      this.toolbar = this.querySelector('.parley-toolbar');
      this.mentor = this.querySelector('.parley-mentor');
      this.sidebar = this.closest('.parley-layout').querySelector('.parley-sidebar');
      this.sportsList = this.sidebar.querySelector('.parley-sports-list');
      this.featured = this.sidebar.querySelector('.parley-featured');
      this.sidebarListener = event => this.onParleyControl(event);
      this.sidebar.addEventListener('click', this.sidebarListener);
      this.querySelector('section').addEventListener('click', event => this.onParleyControl(event));
    }
    this.form.addEventListener('submit', event => {
      event.preventDefault();
      this.refresh();
    });
    this.form.addEventListener('change', event => {
      this.limit = 24;
      if (event.target.name === 'day' && this.form.elements.day.validity.valid) {
        this.dateMode = 'custom';
        this.refresh();
      } else {
        if (event.target.name === 'sport') {
          this.league = null;
          this.renderSidebar();
        }
        this.render();
      }
    });
    this.querySelector('.score-days')?.addEventListener('click', event => {
      const button = event.target.closest('button[data-day]');
      if (!button) return;
      const offset = Number(button.dataset.day);
      this.form.elements.day.value = dateFormat.format(new Date(Date.now() + offset * 86_400_000));
      this.refresh();
    });
    this.more.addEventListener('click', () => {
      this.limit += 24;
      this.render();
    });
    this.onVisibility = () => { if (!document.hidden && this.isToday()) this.refresh(); };
    document.addEventListener('visibilitychange', this.onVisibility);
    this.refresh();
  }

  disconnectedCallback() {
    clearTimeout(this.timer);
    this.request?.abort();
    this.sidebar?.removeEventListener('click', this.sidebarListener);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  isToday() {
    return this.hasAttribute('live') || this.dateMode === 'all' || this.day === dateFormat.format(new Date());
  }

  updateOddsFormat(decimal) {
    this.toggleAttribute('decimal', decimal);
    this.render();
  }

  showPicks(picks) {
    this.selected = new Map(picks.map(pick => [pick.eventId, pick]));
    for (const button of this.list.querySelectorAll('button[data-match]')) {
      const pick = this.selected.get(button.dataset.match);
      button.setAttribute('aria-pressed', String(Boolean(pick && quoteKey(pick) === button.dataset.quote)));
    }
    this.renderMentor();
  }

  renderMentor() {
    if (!this.mentor || this.mentor.hidden) return;
    const picks = [...this.selected.values()];
    const rate = picks.reduce((result, pick) => result * pick.price, 1);
    this.mentor.innerHTML = `<strong>Mentor · Resumen del ticket</strong>
      <p>${picks.length ? `${picks.length} ${picks.length === 1 ? 'selección' : 'selecciones'} · Cuota decimal ${rate.toFixed(2)}`
        : 'Selecciona una cuota para ver el resumen.'}</p>
      ${picks.length ? `<ul>${picks.map(pick => `<li>${h(pick.event)} · ${h(pick.label)}</li>`).join('')}</ul>
        <a class="button" href="#ticket-parlay">Ver ticket</a>` : ''}`;
  }

  onParleyControl(event) {
    const button = event.target.closest('button[data-parley]');
    if (!button) return;
    const { parley: action, value } = button.dataset;
    let focus;
    switch (action) {
      case 'date':
        this.dateMode = value;
        this.form.elements.day.value = dayOffset(value === 'tomorrow' ? 1 : 0);
        this.refresh();
        return;
      case 'sport':
      case 'league': {
        const [sport] = action === 'league' ? JSON.parse(value) : [value];
        this.form.elements.sport.value = sport;
        this.league = action === 'league' ? value : null;
        this.matchId = null;
        this.limit = 24;
        this.renderSidebar();
        break;
      }
      case 'previous':
      case 'next': {
        const offset = action === 'next' ? 1 : -1;
        if (this.matchId) {
          const index = this.visible.findIndex(match => match.id === this.matchId);
          this.matchId = this.visible[index + offset]?.id ?? this.matchId;
          this.openMarkets.clear();
          focus = this.list;
        } else {
          const day = dayOffset(offset, this.day);
          this.dateMode = day === dayOffset(0) ? 'today' : day === dayOffset(1) ? 'tomorrow' : 'custom';
          this.form.elements.day.value = day;
          this.refresh();
          return;
        }
        break;
      }
      case 'mentor':
        this.mentor.hidden = !this.mentor.hidden;
        button.setAttribute('aria-expanded', String(!this.mentor.hidden));
        this.renderMentor();
        return;
      case 'toggle':
        if (this.collapsed.has(value)) this.collapsed.delete(value);
        else this.collapsed.add(value);
        break;
      case 'collapse':
        if (this.matchId) this.openMarkets.clear();
        else this.allCollapsed = !this.allCollapsed;
        this.collapsed.clear();
        break;
      case 'dismiss':
        this.dismissed.add(value);
        break;
      case 'restore':
        this.dismissed.clear();
        break;
      case 'detail':
        this.matchId = value;
        this.detailTab = 'markets';
        this.openMarkets.clear();
        focus = this.list;
        break;
      case 'back':
        this.matchId = null;
        focus = this.list;
        break;
      case 'tab':
        this.detailTab = value;
        break;
      case 'open-markets':
        this.openMarkets = new Set(this.detailColumns.flat().map(([id]) => id));
        break;
      case 'close-markets':
        this.openMarkets.clear();
        break;
      case 'market':
        if (this.openMarkets.has(value)) this.openMarkets.delete(value);
        else this.openMarkets.add(value);
        break;
    }
    this.render();
    if (focus) {
      focus.tabIndex = -1;
      focus.focus();
    }
  }

  control(action, label, attrs = '', value = '') {
    return `<button type="button" class="compact" data-parley="${action}" data-value="${h(value)}" ${attrs}>${label}</button>`;
  }

  odds(event, quotes, quick = false) {
    const sides = { home: 'Cas', away: 'Vis', draw: 'E', under: 'B', over: 'A' };
    const team = { home: event.teams[0]?.name, away: event.teams[1]?.name, draw: 'Empate' };
    return `<div class="parley-odds" style="--outcomes:${quotes.length}">${quotes.map(quote => {
      const line = this.hasAttribute('decimal') ? quote.price.toFixed(2) : signed(quote.line);
      const threshold = quote.threshold === null ? '' : ' ' + (quote.market === 'spread' ? signed(quote.threshold) : quote.threshold);
      const detailLabel = team[quote.side] ? team[quote.side] + (quote.side === 'draw' ? '' : ' (' + sides[quote.side] + ')') + threshold : quote.label;
      const key = quoteKey(quote);
      const pick = this.selected.get(event.id);
      return `<div>${quick && team[quote.side] ? `<span class="parley-outcome-name" title="${h(team[quote.side])}">${h(team[quote.side])}</span>` : ''}
        <button type="button" class="odds" data-match="${h(event.id)}" data-quote="${h(key)}"
          aria-pressed="${Boolean(pick && quoteKey(pick) === key)}" aria-label="${h(detailLabel + ' ' + line)}"
          title="${h(quote.provider)}">${h((quick ? sides[quote.side] + threshold : detailLabel) + ' ' + line)}</button></div>`;
    }).join('')}</div>`;
  }

  renderParley(matches, canPick) {
    this.visible = matches.filter(event => !this.dismissed.has(event.id) && !this.dismissed.has(leagueKey(event)));
    const index = this.visible.findIndex(event => event.id === this.matchId);
    if (index === -1) this.matchId = null;
    const event = this.visible[index];
    this.toolbar.innerHTML = this.control('previous', '‹', `aria-label="${event ? 'Partido' : 'Día'} anterior" ${event && index === 0 ? 'disabled' : ''}`)
      + this.control('next', '›', `aria-label="${event ? 'Partido' : 'Día'} siguiente" ${event && index === this.visible.length - 1 ? 'disabled' : ''}`)
      + this.control('collapse', this.allCollapsed && !event ? '▾' : '▴', `aria-label="${event ? 'Cerrar mercados' : this.allCollapsed ? 'Expandir partidos' : 'Contraer partidos'}"`)
      + this.control('mentor', parleyIcon('user') + ' Mentor', `aria-expanded="${!this.mentor.hidden}"`)
      + (this.dismissed.size ? this.control('restore', 'Restaurar ocultos') : '');
    this.more.hidden = Boolean(event) || this.visible.length <= this.limit;
    if (event) {
      this.list.innerHTML = this.matchDetail(event, canPick(event) ? event.markets : []);
      return;
    }
    const leagues = new Map();
    for (const match of this.visible.slice(0, this.limit)) {
      const key = leagueKey(match);
      if (!leagues.has(key)) leagues.set(key, []);
      leagues.get(key).push(match);
    }
    this.list.innerHTML = [...leagues].map(([key, events]) => {
      const [first] = events;
      const closed = Boolean(this.allCollapsed) !== this.collapsed.has(key);
      return `<section class="parley-league"><header class="parley-league-bar">
        <span class="parley-league-name"><span aria-hidden="true">${sportIcons[first.sport] ?? '🏆'}</span>
          <small>${first.country ? `<span aria-hidden="true">${h(first.country.flag)}</span> ${h(first.country.name)}` : h(first.sport)}</small>
          <span aria-hidden="true">›</span><strong>${h(first.league)}</strong></span>
        <time>${events.every(event => dateFormat.format(new Date(event.date)) === dateFormat.format(new Date(first.date))) ? dateFormat.format(new Date(first.date)) : 'Varias fechas'}</time>
        ${this.control('toggle', closed ? '▾' : '▴', `aria-label="Alternar liga" aria-expanded="${!closed}"`, key)}
        ${this.control('dismiss', '×', 'aria-label="Ocultar liga"', key)}</header>
        <div ${closed ? 'hidden' : ''}>${events.map(match => this.matchRow(match, canPick(match) ? match.markets : [])).join('')}</div></section>`;
    }).join('') || `<p class="subtle">${this.dismissed.size ? 'Restaurar ocultos vuelve a mostrar los eventos que quitaste.' : 'No hay partidos para estos filtros.'}</p>`;
  }

  matchRow(event, quotes) {
    const soccer = event.sport === 'Fútbol';
    const date = new Date(event.date);
    const closed = this.collapsed.has(event.id);
    const groups = soccer ? [['moneyline', '3WAY SIN OT'], ['spread', 'HANDICAP SIN OT ML'], ['total', 'TOTAL SIN OT ML']] : fullGameMarkets;
    const title = event.title ? h(event.title) : event.teams.map((team, index) =>
      `${index ? '<b>VS</b>' : ''}${soccer ? teamIcon(index ? 'away' : 'home') : ''}<strong>${h(team.name)}</strong>`).join('');
    return `<article class="parley-match"><header class="parley-match-bar">
      <div class="parley-match-title">${title}</div><time>${matchDate.format(date)}<br><small>${hourFormat.format(date)} · ${phaseNames[event.phase]}</small></time>
      ${this.control('toggle', closed ? '▾' : '▴', `aria-label="Alternar partido" aria-expanded="${!closed}"`, event.id)}
      ${this.control('dismiss', '×', 'aria-label="Ocultar partido"', event.id)}</header>
      <div class="parley-match-body" ${closed ? 'hidden' : ''}>
        <div class="parley-match-teams"><time>${matchDate.format(date)}<br><small>${hourFormat.format(date)} HLV</small></time>
        ${event.teams.map((team, i) => `<div>${soccer ? teamIcon(i === 0 ? 'home' : 'away') : ''}
          <span><strong>${h(team.name)}</strong>${event.teams.length === 2 ? `<small>${i ? '(VIS)' : '(CAS)'}</small>` : ''}</span><b>${h(team.score ?? '')}</b></div>`).join('')}</div>
        <div class="parley-quick">${groups.map(([id, label]) => {
          const offered = quotes.filter(quote => quote.market === id);
          return `<div><h3>${label}</h3>${offered.length ? this.odds(event, offered, true) : '<span class="subtle">—</span>'}</div>`;
        }).join('')}</div>
        ${this.control('detail', '+', 'aria-label="Ver mercados del partido"', event.id)}
      </div></article>`;
  }

  matchDetail(event, quotes) {
    const soccer = event.sport === 'Fútbol';
    const date = new Date(event.date);
    const props = this.detailTab === 'props';
    this.detailColumns = soccer ? marketColumns : [[fullGameMarkets[0], fullGameMarkets[1]], [fullGameMarkets[2]]];
    return `<article class="parley-detail">
      <header class="parley-detail-banner"><div class="parley-detail-meta">
        ${this.control('back', '‹ Volver')}<time>${matchDate.format(date)} ${hourFormat.format(date)}</time>
        <small>${h(event.sport)}</small><span>${h(event.league)}</span><span>${phaseNames[event.phase]}</span></div>
        <div class="parley-versus">${event.teams.map((team, i) => `${i === 1 ? '<b>VS</b>' : ''}
          <div>${soccer ? teamIcon(i === 0 ? 'home' : 'away') : ''}<strong>${h(team.name)}</strong>
          <small>${event.teams.length === 2 ? i === 0 ? 'CASA' : 'VISITA' : ''} ${h(team.score ?? '')}</small></div>`).join('')}</div>
      </header>
      <div class="parley-detail-controls">
        <div>${this.control('tab', '☷ Mercados', `aria-pressed="${!props}"`, 'markets')}
          ${this.control('tab', '♙ Props', `aria-pressed="${props}"`, 'props')}</div>
        ${props ? '' : `<div>${this.control('open-markets', '⌃ Abrir todo')}${this.control('close-markets', '⌄ Cerrar todo')}</div>`}
      </div>
      ${props ? '<p class="parley-market-empty">La fuente actual no publica cuotas de jugadores para este partido.</p>'
      : `<div class="parley-market-grid">${this.detailColumns.map(column => `<div>${column.map(([id, label]) => {
        const open = this.openMarkets.has(id);
        const offered = quotes.filter(quote => quote.market === id);
        return `<section class="parley-market">
          ${this.control('market', `${label} <span aria-hidden="true">${open ? '▴' : '▾'}</span>`,
            `aria-expanded="${open}" aria-controls="parley-market-${id}"`, id)}
          <div id="parley-market-${id}" class="parley-market-body" ${open ? '' : 'hidden'}>
            ${offered.length ? `${this.odds(event, offered)}<small class="subtle">Cuotas de referencia · ${h(offered[0].provider)} vía ESPN</small>`
            : '<p class="parley-market-empty">Sin cuotas publicadas para este mercado.</p>'}
          </div></section>`;
      }).join('')}</div>`).join('')}</div>`}
    </article>`;
  }

  async refresh() {
    clearTimeout(this.timer);
    this.request?.abort();
    const request = new AbortController();
    this.request = request;
    this.day = this.form.elements.day?.value ?? dateFormat.format(new Date());
    const days = this.dateMode === 'all' ? [this.day, dayOffset(1, this.day)] : [this.day];
    const query = days.join('/');
    for (const button of this.sidebar?.querySelectorAll('[data-parley="date"]') ?? []) {
      button.setAttribute('aria-pressed', String(button.dataset.value === this.dateMode));
    }
    if (this.loadedQuery !== query) {
      if (this.data) {
        this.matchId = null;
        this.collapsed.clear();
        this.dismissed.clear();
        this.allCollapsed = false;
      }
      this.data = null;
      this.limit = 24;
      this.more.hidden = true;
      this.list.replaceChildren();
      this.status.textContent = 'Consultando marcadores…';
    }
    try {
      const feeds = await Promise.allSettled(days.map(date =>
        getJson('/api/sports-scores?' + new URLSearchParams({ date }), request.signal)));
      if (request.signal.aborted) return;
      const results = feeds.flatMap(feed => feed.status === 'fulfilled' ? [feed.value] : []);
      if (!results.length) throw feeds[0].reason;
      this.loadedQuery = query;
      this.data = results.length === 1 && days.length === 1 ? results[0] : {
        updatedAt: results.map(feed => feed.updatedAt).sort().at(-1),
        sports: [...new Set(results.flatMap(feed => feed.sports))],
        unavailable: [...new Set([
          ...feeds.flatMap((feed, index) => feed.status === 'rejected' ? [days[index]] : []),
          ...results.flatMap(feed => feed.unavailable),
        ])],
        events: [...new Map(results.flatMap(feed => feed.events.map(event =>
          [event.id, feed.stale ? { ...event, stale: true } : event]))).values()],
      };
      this.updateSports();
      this.renderSidebar();
      this.render();
    } catch (error) {
      if (!request.signal.aborted) {
        if (this.data) {
          this.data = { ...this.data, stale: true };
          this.render();
        } else {
          this.status.textContent = error.message;
        }
      }
    } finally {
      if (!request.signal.aborted && this.isToday() && !document.hidden) {
        this.timer = setTimeout(() => { if (!document.hidden) this.refresh(); }, 30_000);
      }
    }
  }

  updateSports() {
    const picker = this.form.elements.sport;
    const previous = picker.value;
    const counts = new Map();
    for (const event of this.data.events) counts.set(event.sport, (counts.get(event.sport) ?? 0) + 1);
    const sports = [...new Set([...(this.data.sports ?? []), ...counts.keys()])];
    picker.replaceChildren(new Option('Todos', ''), ...sports.map(sport =>
      new Option(sport + ' (' + (counts.get(sport) ?? 0) + ')', sport)));
    if (sports.includes(previous)) picker.value = previous;
  }

  renderSidebar() {
    if (!this.sidebar || !this.data) return;
    const events = this.data.events;
    const picked = this.form.elements.sport.value;
    const open = new Set([...this.sportsList.querySelectorAll('details[open]')].map(node => node.dataset.sport));
    const leagues = new Map();
    for (const event of events) leagues.set(leagueKey(event), event);
    const entries = [...leagues].sort(([, a], [, b]) => a.league.localeCompare(b.league, 'es'));
    const label = event => (event.country ? event.country.name + ' - ' : '') + event.league;
    const leagueButton = ([key, event], featured = false) => this.control('league',
      `${featured ? `<span aria-hidden="true">${sportIcons[event.sport] ?? '🏆'}</span>` : ''}<span title="${h(label(event))}">${h(label(event))}</span>`,
      `aria-pressed="${this.league === key}"`, key);
    const sports = [...new Set([...Object.keys(sportIcons), ...(this.data.sports ?? []), ...events.map(event => event.sport)])];
    const featured = [
      entries.find(([, event]) => event.sport === 'Baloncesto' && /ncaa/i.test(event.league)),
      entries.find(([, event]) => /bundesliga/i.test(event.league)),
    ].filter(Boolean);
    const active = this.sidebar.querySelector('button:focus');
    this.featured.innerHTML = featured.map(entry => leagueButton(entry, true)).join('');
    this.sportsList.innerHTML = this.control('sport', 'Todos los deportes', `aria-pressed="${!picked}"`)
      + sports.map(sport => {
        const items = entries.filter(([, event]) => event.sport === sport);
        return `<details data-sport="${h(sport)}" ${open.has(sport) || picked === sport ? 'open' : ''}>
          <summary><span aria-hidden="true">${sportIcons[sport] ?? '🏆'}</span><span>${h(sport)}</span></summary>
          <div class="parley-sport-leagues">${items.length
            ? this.control('sport', 'Todas las ligas', `aria-pressed="${picked === sport && !this.league}"`, sport) + items.map(entry => leagueButton(entry)).join('')
            : '<small>Sin eventos para estas fechas</small>'}</div></details>`;
      }).join('');
    if (active?.dataset.parley) {
      [...this.sidebar.querySelectorAll('[data-parley]')].find(button =>
        button.dataset.parley === active.dataset.parley && button.dataset.value === active.dataset.value)?.focus({ preventScroll: true });
    }
  }

  render() {
    if (!this.data) return;
    const { events, updatedAt, unavailable, stale } = this.data;
    const markets = this.hasAttribute('markets');
    const { phase, sport, withOdds } = this.form.elements;
    const now = Date.now();
    const canPick = event => markets && !stale && !event.stale && Boolean(event.markets?.length) && Date.parse(event.date) > now;
    const visible = events.filter(event =>
      (phase.value === 'all' || event.phase === phase.value)
      && (!sport.value || event.sport === sport.value)
      && (!this.league || leagueKey(event) === this.league)
      && (!withOdds?.checked || canPick(event)))
      .sort((a, b) => Number(canPick(b)) - Number(canPick(a))
        || Number(b.phase === 'in') - Number(a.phase === 'in') || a.date.localeCompare(b.date));
    const update = 'Última consulta: ' + hourFormat.format(new Date(updatedAt)) + ' HLV.';
    const withMarkets = visible.filter(canPick).length;
    this.status.textContent = visible.length + ' eventos'
      + (markets ? ' · ' + withMarkets + ' con cuotas disponibles' : '') + '. '
      + update + (this.isToday() ? ' Se consulta cada 30 segundos.' : '')
      + (stale ? ' La fuente está temporalmente indisponible.' : '')
      + (unavailable.length ? ' Sin conexión: ' + unavailable.join(', ') + '.' : '');
    if (markets) {
      const active = this.querySelector('button:focus');
      const focusData = active?.dataset;
      this.renderParley(visible, canPick);
      if (focusData?.parley || focusData?.quote) {
        [...this.querySelectorAll('button[data-parley], button[data-quote]')].find(button =>
          Object.entries(focusData).every(([key, value]) => button.dataset[key] === value))?.focus({ preventScroll: true });
      }
      return;
    }
    this.more.hidden = visible.length <= this.limit;
    this.list.innerHTML = visible.slice(0, this.limit).map(event => {
      const phaseName = phaseNames[event.phase];
      return `<article class="score-card">
        <header><small>${h(event.sport)} · ${h(event.league)} · ${hourFormat.format(new Date(event.date))}</small>
        <span class="score-phase" data-phase="${h(event.phase)}">${phaseName}${event.detail ? ' · ' + h(event.detail) : ''}</span></header>
        ${event.title ? `<strong>${h(event.title)}</strong>` : ''}
        ${event.stale || stale ? '<p class="subtle">Último marcador disponible</p>' : ''}
        ${event.teams.map(team => `<div class="score-team"><span>${h(team.name)}</span><strong>${h(team.score ?? '—')}</strong></div>`).join('')}
        ${event.url ? `<a class="feed-link" href="${h(event.url)}" target="_blank" rel="noopener noreferrer">Ver en ESPN</a>` : ''}
      </article>`;
    }).join('') || '<p>No hay eventos publicados para estos filtros. Prueba otro deporte, fecha o estado.</p>';
  }
}

const providers = {
  'pragmatic-slot': 'pragmatic', 'pragmatic-promos': 'pragmatic', fazi: 'fazi',
  'king-midas-slots': 'king midas', inoutgame: 'inout', endorphina: 'endorphina', 'latin-games': 'latin',
  'slot-grecia': 'grecia',
};

class SlotsCatalog extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<section class="surface feed-panel">
      <form class="form-grid">
        <label>Buscar juego<input type="search" name="query" placeholder="Buscar juego…"></label>
        <label>Proveedor<select name="vendor"><option value="">Todos</option></select></label>
        <button class="button" type="submit">Actualizar catálogo</button>
      </form>
      <p class="subtle" role="status"></p><div class="game-grid"></div>
      <button type="button" class="button feed-more" hidden>Ver más juegos</button>
    </section>`;
    this.form = this.querySelector('form');
    this.status = this.querySelector('[role="status"]');
    this.list = this.querySelector('.game-grid');
    this.more = this.querySelector('.feed-more');
    this.limit = 24;
    this.form.addEventListener('input', () => { this.limit = 24; this.render(); });
    this.form.addEventListener('submit', event => { event.preventDefault(); this.refresh(); });
    this.more.addEventListener('click', () => { this.limit += 24; this.render(); });
    this.refresh();
  }

  disconnectedCallback() { this.request?.abort(); }

  async refresh() {
    this.request?.abort();
    const request = new AbortController();
    this.request = request;
    if (!this.data) this.status.textContent = 'Cargando máquinas…';
    try {
      const data = await getJson('/api/slot-games', request.signal);
      if (request.signal.aborted) return;
      this.data = data;
      const picker = this.form.elements.vendor;
      const previous = picker.value;
      picker.length = 1;
      const scope = providers[this.getAttribute('view')];
      this.games = data.games.filter(game => !scope || normalize(game.provider).includes(scope));
      for (const name of [...new Set(this.games.map(game => game.provider))].sort()) picker.add(new Option(name, name));
      if ([...picker.options].some(option => option.value === previous)) picker.value = previous;
      this.render();
    } catch (error) {
      if (!request.signal.aborted) this.status.textContent = this.data
        ? 'No se pudo actualizar. Se muestra el último catálogo recibido.' : error.message;
    }
  }

  render() {
    if (!this.data) return;
    const { query, vendor } = this.form.elements;
    const filtered = this.games.filter(game => (!vendor.value || game.provider === vendor.value)
      && normalize(game.name).includes(normalize(query.value.trim())));
    this.status.textContent = this.data.source + ' · ' + filtered.length + ' juegos.'
      + (this.data.stale ? ' Se muestra el último catálogo disponible.' : '');
    this.list.innerHTML = filtered.slice(0, this.limit).map(game => `<article class="game-card feed-game">
      ${game.image ? `<img class="feed-game-image" src="${h(game.image)}" alt="" loading="lazy">` : ''}
      <strong>${h(game.name)}<br><small class="subtle">${h(game.provider)}</small></strong>
      ${game.url ? `<a class="button" href="${h(game.url)}" target="_blank" rel="noopener noreferrer">${this.data.source.startsWith('Catálogo público') ? 'Ver ficha oficial' : 'Abrir demo'}</a>` : ''}
    </article>`).join('');
    if (!this.games.length) this.list.innerHTML = '<p>La fuente actual no ofrece juegos de este proveedor. <a class="feed-link" href="/SportBooksApp/listgames?vista=maquinas" data-view="maquinas">Ver todas las máquinas</a></p>';
    else if (!filtered.length) this.list.textContent = 'No se encontraron juegos con esos filtros.';
    this.more.hidden = filtered.length <= this.limit;
  }
}

customElements.define('sports-scoreboard', SportsScoreboard);
customElements.define('slots-catalog', SlotsCatalog);
