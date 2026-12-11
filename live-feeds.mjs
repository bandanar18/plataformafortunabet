import { load } from 'cheerio';

const espn = 'https://site.api.espn.com/apis/site/v2/sports/';
const pragmatic = 'https://www.pragmaticplay.com/en/games/';
const scoreLeagues = [
  ['soccer/all', 'Fútbol', 'Fútbol internacional'],
  ['soccer/ven.1', 'Fútbol', 'Liga FUTVE'],
  ['basketball/nba', 'Baloncesto', 'NBA'],
  ['basketball/wnba', 'Baloncesto', 'WNBA'],
  ['basketball/mens-college-basketball', 'Baloncesto', 'NCAA masculina'],
  ['basketball/womens-college-basketball', 'Baloncesto', 'NCAA femenina'],
  ['basketball/nbl', 'Baloncesto', 'NBL'],
  ['baseball/mlb', 'Béisbol', 'MLB'],
  ['baseball/world-baseball-classic', 'Béisbol', 'Clásico Mundial'],
  ['baseball/venezuelan-winter-league', 'Béisbol', 'LVBP'],
  ['football/nfl', 'Fútbol americano', 'NFL'],
  ['football/college-football', 'Fútbol americano', 'Fútbol americano NCAA'],
  ['football/cfl', 'Fútbol canadiense', 'CFL'],
  ['hockey/nhl', 'Hockey sobre hielo', 'NHL'],
  ['hockey/mens-college-hockey', 'Hockey sobre hielo', 'Hockey NCAA'],
  ['tennis/atp', 'Tenis', 'ATP'],
  ['tennis/wta', 'Tenis', 'WTA'],
  ['mma/all', 'MMA', 'MMA'],
  ['rugby/267979', 'Rugby', 'Premiership'],
  ['rugby/289234', 'Rugby', 'Internacionales'],
  ['volleyball/womens-college-volleyball', 'Voleibol', 'Voleibol NCAA femenino'],
  ['volleyball/mens-college-volleyball', 'Voleibol', 'Voleibol NCAA masculino'],
  ['golf/pga', 'Golf', 'PGA Tour'],
  ['golf/lpga', 'Golf', 'LPGA Tour'],
  ['racing/f1', 'Automovilismo', 'Fórmula 1'],
  ['racing/nascar-premier', 'Automovilismo', 'NASCAR Cup'],
  ['racing/irl', 'Automovilismo', 'IndyCar'],
  ['lacrosse/mens-college-lacrosse', 'Lacrosse', 'Lacrosse NCAA'],
];
const caracas = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' });
const regions = new Intl.DisplayNames('es', { type: 'region' });
const soccerCountries = {
  arg: 'AR', aus: 'AU', aut: 'AT', bel: 'BE', bol: 'BO', bra: 'BR', chi: 'CL', chn: 'CN',
  col: 'CO', crc: 'CR', den: 'DK', ecu: 'EC', esp: 'ES', fra: 'FR', ger: 'DE', gre: 'GR',
  irq: 'IQ', ita: 'IT', jor: 'JO', jpn: 'JP', kor: 'KR', mex: 'MX', ned: 'NL', nor: 'NO',
  par: 'PY', per: 'PE', pol: 'PL', por: 'PT', rou: 'RO', rsa: 'ZA', rus: 'RU', sau: 'SA',
  sui: 'CH', swe: 'SE', tur: 'TR', uru: 'UY', usa: 'US', ven: 'VE',
};
const cached = new Map();
const recentScores = new Map();
const leagueNames = new Map();

function remember(key, ttl, loadData) {
  const entry = cached.get(key) ?? {};
  if (entry.pending) return entry.pending;
  if (entry.data && Date.now() - entry.at < ttl) return Promise.resolve(entry.data);
  entry.pending = loadData().then(data => {
    entry.data = data;
    entry.at = Date.now();
    return data;
  }).catch(error => {
    if (entry.data && Date.now() - entry.at < 24 * 60 * 60_000) return { ...entry.data, stale: true };
    throw error;
  }).finally(() => { entry.pending = null; });
  cached.set(key, entry);
  if (cached.size > 40) cached.delete(cached.keys().next().value);
  return entry.pending;
}

async function sourceResponse(url, headers = {}) {
  const response = await fetch(url, { redirect: 'error', headers, signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new Error('Fuente no disponible');
  return response;
}

function secureUrl(value, base) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, base);
    return url.protocol === 'https:' && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function readLeagues(data) {
  return new Map((data.leagues ?? []).flatMap(league => {
    const id = leagueId(league.uid);
    return id && league.name ? [[id, { name: league.name, slug: league.slug }]] : [];
  }));
}

function leagueId(uid) {
  return uid?.match(/(?:^|~)l:(\d+)(?:~|$)/)?.[1];
}

function soccerLeague(id, eventId) {
  const entry = leagueNames.get(id);
  if (entry && entry.expires > Date.now()) return entry.result;
  const url = new URL('soccer/all/summary', espn);
  url.search = new URLSearchParams({ event: eventId, lang: 'es', region: 've' });
  const next = { expires: Date.now() + 5 * 60_000 };
  next.result = (async () => {
    try {
      const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(2500) });
      if (!response.ok) return null;
      const league = (await response.json()).header?.league;
      if (String(league?.id) !== id || !league.name) return null;
      next.expires = Date.now() + 7 * 86_400_000;
      return { name: league.name, slug: league.slug };
    } catch {
      return null;
    }
  })();
  leagueNames.set(id, next);
  if (leagueNames.size > 512) leagueNames.delete(leagueNames.keys().next().value);
  return next.result;
}

async function addSoccerLeagues(events, leagues) {
  const examples = new Map();
  for (const event of events) {
    const id = leagueId(event.uid);
    if (id && event.id && !leagues.has(id)) examples.set(id, event.id);
  }
  await Promise.all([...examples].slice(0, 40).map(async ([id, eventId]) => {
    const league = await soccerLeague(id, eventId);
    if (league) leagues.set(id, league);
  }));
}

function soccerCountry(slug) {
  const code = slug?.split('.')[0];
  const uk = { eng: 'Inglaterra', sco: 'Escocia', wal: 'Gales', nir: 'Irlanda del Norte' };
  const region = Object.hasOwn(soccerCountries, code) ? soccerCountries[code] : null;
  if (region) {
    const flag = String.fromCodePoint(...[...region].map(letter => letter.codePointAt(0) + 127397));
    return { name: regions.of(region), flag };
  }
  return Object.hasOwn(uk, code) ? { name: uk[code], flag: '🇬🇧' } : null;
}

function quoteGroup(market, entries, provider) {
  const quotes = entries.flatMap(([side, label, rawOdds, threshold = null]) => {
    const line = Number(rawOdds);
    if (!Number.isSafeInteger(line) || Math.abs(line) < 100 || Math.abs(line) > 100_000) return [];
    return [{ market, side, label, line, threshold, provider, price: line > 0 ? 1 + line / 100 : 1 + 100 / -line }];
  });
  return quotes.length === entries.length ? quotes : [];
}

function points(raw) {
  const value = String(raw ?? '').replace(/^[ou]/i, '');
  if (!/^[-+]?\d+(?:\.\d+)?$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(2 * number) && Math.abs(number) <= 1000 ? number || 0 : null;
}

const fullGameSports = ['Baloncesto', 'Fútbol americano', 'Hockey sobre hielo'];

function matchMarkets(competition, sport, phase) {
  if (phase !== 'pre') return [];
  const markets = {};
  for (const offer of competition.odds ?? []) {
    if (!offer) continue;
    const provider = offer.provider?.name ?? 'ESPN';
    if (!markets.moneyline?.length) {
      const moneyline = offer.moneyline;
      const entries = [
        ['home', 'Local', moneyline?.home?.close?.odds ?? offer.homeTeamOdds?.moneyLine],
        ['away', 'Visitante', moneyline?.away?.close?.odds ?? offer.awayTeamOdds?.moneyLine],
      ];
      if (sport === 'Fútbol') entries.splice(1, 0, ['draw', 'Empate', moneyline?.draw?.close?.odds ?? offer.drawOdds?.moneyLine]);
      markets.moneyline = quoteGroup('moneyline', entries, provider);
    }
    if (sport !== 'Fútbol' && !fullGameSports.includes(sport)) continue;
    const home = offer.pointSpread?.home?.close;
    const away = offer.pointSpread?.away?.close;
    const handicap = points(home?.line);
    if (!markets.spread?.length && handicap !== null && points(away?.line) === -handicap) {
      const signed = number => number > 0 ? '+' + number : String(number);
      markets.spread = quoteGroup('spread', [
        ['home', 'Hándicap local ' + signed(handicap), home.odds, handicap],
        ['away', 'Hándicap visitante ' + signed(-handicap), away.odds, -handicap || 0],
      ], provider);
    }
    const over = offer.total?.over?.close;
    const under = offer.total?.under?.close;
    const total = points(over?.line);
    if (!markets.total?.length && total !== null && total > 0 && points(under?.line) === total) {
      markets.total = quoteGroup('total', [
        ['under', 'Menos de ' + total, under.odds, total],
        ['over', 'Más de ' + total, over.odds, total],
      ], provider);
    }
  }
  return ['moneyline', 'spread', 'total'].flatMap(market => markets[market] ?? []);
}

function scoreMatch(event, match, sport, defaultLeague, leagues, day) {
  if (!match) return null;
  const status = match?.status ?? event?.status;
  const phase = status?.type?.state;
  const started = match?.date ?? event?.date;
  const date = new Date(started);
  if (!['pre', 'in', 'post'].includes(phase) || !Number.isFinite(date.getTime()) || caracas.format(date) !== day) return null;
  const competitors = match.competitors ?? [];
  const home = competitors.find(c => c?.homeAway === 'home');
  const away = competitors.find(c => c?.homeAway === 'away');
  const headToHead = Boolean(home && away);
  const participants = headToHead ? [home, away] : competitors.slice(0, 5);
  const teams = participants.flatMap(team => {
    const name = team?.team?.displayName ?? team?.athlete?.displayName ?? team?.athlete?.fullName;
    if (!name) return [];
    const sets = sport === 'Tenis' ? (team.linescores ?? []).map(set => set.value).filter(Number.isFinite).join('–') : '';
    const raw = team.score?.value ?? team.score;
    const score = /^[-+]?\d+(?:\.\d+)?$/.test(String(raw)) ? String(raw) : sets || (team.winner ? 'Ganador' : null);
    return [{ name, score: phase === 'pre' ? null : score }];
  });
  if (teams.length < 2) return null;
  const leagueKey = leagueId(event.uid);
  const league = leagues.get(leagueKey);
  const detail = event.links?.find(link => link.rel?.includes('summary'));
  const url = secureUrl(detail?.href);
  const finalType = status.type.name ?? '';
  const supportedFinal = sport === 'Fútbol' ? finalType === 'STATUS_FULL_TIME'
    : fullGameSports.includes(sport) && /^STATUS_FINAL(?:$|_)/.test(finalType);
  const scores = teams.map(team => team.score);
  const finalScore = headToHead && phase === 'post' && status.type.completed === true && supportedFinal && scores.every(score => /^\d+$/.test(score ?? ''))
    ? scores.map(Number) : null;
  const winner = finalScore
    ? Number(scores[0]) === Number(scores[1]) ? (sport === 'Fútbol' ? 'draw' : null)
      : Number(scores[0]) > Number(scores[1]) ? 'home' : 'away'
    : null;
  return {
    id: sport + ':' + (match.id ?? event.id), sport, league: league?.name ?? defaultLeague,
    leagueId: leagueKey ?? null, country: sport === 'Fútbol' ? soccerCountry(league?.slug) : null,
    date: date.toISOString(), phase,
    title: !headToHead && teams.length > 2 ? event.name : null,
    detail: phase === 'in' ? status.displayClock : null, teams,
    markets: headToHead && !/POSTPON|SUSPEND|CANCEL|DELAY/i.test(status.type.name ?? '') ? matchMarkets(match, sport, phase) : [],
    winner, finalScore,
    url: url && /(^|\.)espn\.com$/.test(url.hostname) ? url.href : null,
  };
}

export async function scoreboard(day) {
  const today = caracas.format(new Date());
  const date = day ?? today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
    throw new RangeError('Selecciona una fecha válida.');
  }
  return remember('scores:' + date, 25_000, async () => {
    const feeds = await Promise.allSettled(scoreLeagues.map(async ([path, sport, league]) => {
      const url = new URL(path + '/scoreboard', espn);
      url.search = new URLSearchParams({ dates: date.replaceAll('-', ''), limit: '250' });
      const data = await (await sourceResponse(url, { Accept: 'application/json' })).json();
      if (!Array.isArray(data.events)) throw new Error('Formato de marcadores inesperado');
      const leagues = readLeagues(data);
      if (path === 'soccer/all') await addSoccerLeagues(data.events, leagues);
      return data.events.flatMap(event => {
        const matches = event.groupings?.flatMap(group => group.competitions ?? []) ?? event.competitions ?? [];
        return matches.map(match => scoreMatch(event, match, sport, league, leagues, date)).filter(Boolean);
      });
    }));
    if (feeds.every(feed => feed.status === 'rejected')) throw new Error('Marcadores no disponibles');
    const previous = recentScores.get(date);
    const now = Date.now();
    const snapshots = feeds.map((feed, index) => feed.status === 'fulfilled'
      ? { events: feed.value, at: now } : previous?.[index]);
    recentScores.delete(date);
    recentScores.set(date, snapshots);
    if (recentScores.size > 8) recentScores.delete(recentScores.keys().next().value);
    const events = new Map(feeds.flatMap(feed => feed.status === 'fulfilled'
      ? feed.value.map(event => [event.id, event]) : []));
    for (const [index, feed] of feeds.entries()) {
      const snapshot = snapshots[index];
      if (feed.status === 'fulfilled' || !snapshot || now - snapshot.at > 20 * 60_000) continue;
      for (const event of snapshot.events) {
        if (!events.has(event.id)) events.set(event.id, { ...event, stale: true, markets: [] });
      }
    }
    return {
      date, updatedAt: new Date().toISOString(),
      events: [...events.values()],
      sports: [...new Set(scoreLeagues.map(([, sport]) => sport))].sort((a, b) => a.localeCompare(b, 'es')),
      unavailable: feeds.flatMap((feed, i) => feed.status === 'rejected' ? [scoreLeagues[i][2]] : []),
    };
  });
}

async function slotsProvider(url) {
  const token = process.env.CORDIALITO_SLOTS_API_TOKEN;
  const data = await (await sourceResponse(url, {
    Accept: 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}),
  })).json();
  if (!Array.isArray(data?.games)) throw new Error('Formato de catálogo inesperado');
  const games = data.games.flatMap(game => {
    if (typeof game?.name !== 'string' || !game.name.trim() || typeof game.provider !== 'string' || !game.provider.trim()) return [];
    return [{
      name: game.name.trim(), provider: game.provider.trim(),
      image: secureUrl(game.image)?.href ?? null,
      url: secureUrl(game.demoUrl)?.href ?? null,
    }];
  });
  if (data.games.length && !games.length) throw new Error('El catálogo no contiene fichas válidas');
  return games;
}

async function pragmaticCatalog() {
  const origin = new URL(pragmatic).origin;
  const pages = await Promise.allSettled(Array.from({ length: 6 }, async (_, index) => {
    const url = new URL(pragmatic);
    url.search = new URLSearchParams({
      ajax: '1', cats: 'undefined', lang: 'es', cur: 'USD', studio: 'all',
      device: 'undefined', search: '', page: String(index + 1),
    });
    return (await sourceResponse(url)).text();
  }));
  const games = new Map();
  for (const page of pages) {
    if (page.status !== 'fulfilled') continue;
    const $ = load(page.value);
    $('.game a[href]').each((_, link) => {
      const url = secureUrl($(link).attr('href'), pragmatic);
      if (url?.origin !== origin || !/^\/en\/games\/[a-z0-9-]+\/$/i.test(url.pathname)) return;
      const img = $(link).find('img[alt]').first();
      const name = img.attr('alt')?.trim();
      if (!name) return;
      url.searchParams.set('gamelang', 'es');
      const media = secureUrl(img.attr('data-src') || img.attr('src'), pragmatic);
      games.set(url.pathname, { name, provider: 'Pragmatic Play', image: media?.href ?? null, url: url.href });
    });
  }
  if (!games.size) throw new Error('Catálogo público no disponible');
  return [...games.values()];
}

export async function slotCatalog() {
  return remember('slots', 5 * 60_000, async () => {
    const configured = process.env.CORDIALITO_SLOTS_API_URL;
    if (configured) {
      const url = secureUrl(configured);
      if (!url) throw new Error('Configura una URL HTTPS para la API de máquinas.');
      return { source: 'API de máquinas', games: await slotsProvider(url), updatedAt: new Date().toISOString() };
    }
    return { source: 'Catálogo público de Pragmatic Play', games: await pragmaticCatalog(), updatedAt: new Date().toISOString() };
  });
}
