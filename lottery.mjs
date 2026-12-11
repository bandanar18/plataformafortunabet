import { load } from 'cheerio';

const lotoven = 'https://lotoven.com';
const grandatero = 'https://elgrandatero.com.ve';
const sorteolisto = 'https://sorteolisto.com';
const resultadoAnimalitos = 'https://resultado-animalitos.com/';
const providerUrl = process.env.CORDIALITO_RESULTS_API_URL ? new URL(process.env.CORDIALITO_RESULTS_API_URL) : null;
if (providerUrl && (providerUrl.protocol !== 'https:' || providerUrl.username || providerUrl.password)) {
  throw new Error('CORDIALITO_RESULTS_API_URL debe ser una URL HTTPS sin credenciales.');
}
const lotterly = 'https://api.lotterly.co';
const lotterlyGames = {
  'guacharo-activo': 'Guácharo Activo',
  'el-guacharito-millonario': 'El Guacharito Millonario',
  'selva-plus': 'Selva Plus',
  'loto-chaima': 'Loto Chaima',
};
const sourceNames = ['API de resultados', 'Lotterly', 'El Grandatero', 'LotoVen', 'SorteoListo', 'Resultado Animalitos'];
const sources = {
  animalitos: { lotoven: '/animalitos/', grandatero: '/resultados-de-animalitos', sorteolisto: '/animalitos' },
  'triples-terminales': { lotoven: '/loterias/', grandatero: '/resultados-de-loterias', sorteolisto: '/loterias' },
};
const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' });
const clean = value => value.trim().replace(/\s+/g, ' ');
const slug = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const aliases = new Map([
  ['loto-activo', 'lotto-activo'],
  ['guacharito-millonario', 'el-guacharito-millonario'],
  ['jungla-millionaria', 'jungla-millonaria'],
  ['chance-con-animalitos', 'chance-animal-a'],
  ['loteria-del-chance', 'triple-chance'],
  ['loteria-del-zulia', 'triple-zulia'],
  ['zamorano', 'triple-zamorano'],
  ['centena-triples', 'triple-centena'],
  ['loteria-de-caracas', 'triple-caracas'],
  ['chance-animalitos', 'chance-animal-a'],
  ['granja-millonaria-animalitos', 'granja-millonaria'],
  ['granja-millonaria-granjazo', 'el-granjazo'],
  ['lotoanimalito', 'loto-animalito'],
]);
const verifiedCatalog = {
  animalitos: ['Lotto Activo', 'La Granjita', 'Lotto Activo 2 (Monje Millonario)', 'Guácharo Activo',
    'El Guacharito Millonario', 'Centena Plus', 'Mega Animal 40', 'Cazalotón', 'Centena Animalitos',
    'Ruleta Activa', 'Lotto Rey', 'Selva Plus', 'Chance Animal A', 'Chance B', 'La Ricachona',
    'Jungla Millonaria', 'Loto Chaima', 'Granja Millonaria', 'El Granjazo', 'Bestia Activa',
    'Ruleta Royal', 'Animalito Millonario', 'La Granja Plus', 'Carrusel Millonario', 'Panda Plus',
    'Lotto Gato', 'Gatazo', 'Lotto Max', 'Lotto Pantera', 'Loto Animalito'],
  'triples-terminales': ['Triple Chance', 'Triple Zulia', 'Triple Táchira', 'Triple Caracas', 'Triple Caliente',
    'Triple Zamorano', 'Triple Unelotón', 'Trío Activo', 'La Ruca', 'El Terminalito', 'Terminal Trío',
    'Terminal La Granjita', 'Triple Centena', 'Triple Dorado', 'Triple Fácil', 'La Ricachona', 'Ñapa Gana',
    'Triple Gana', 'Super Gana', 'Triple Pantera', 'El Ruco'],
};
// Juegos del catálogo sin resultados en ninguna fuente pública consultada (revisado el 2026-12-10).
const unpublished = new Set(['animalito-millonario', 'carrusel-millonario', 'cazaloton', 'la-granja-plus', 'lotto-rey', 'triple-uneloton']);
const cache = new Map();
const inFlight = new Map();
const freshFor = 30_000;
const keepFor = 24 * 60 * 60_000;

function time(value) {
  const match = value.match(/(?:^|\s)(\d{1,2}):([0-5]\d)\s*(AM|PM)?\b/i);
  if (!match) return null;
  const [, hour, minutes, period] = match;
  if (Number(hour) > (period ? 12 : 23)) return null;
  const hours = period ? Number(hour) % 12 + (period.toUpperCase() === 'PM' ? 12 : 0) : Number(hour);
  return String(hours).padStart(2, '0') + ':' + minutes;
}

function addResult(rows, hour, result) {
  if (hour && /^(?=.*\d)[\p{L}\p{M}\d\s.:/·-]{1,100}$/u.test(result)) rows.push({ hour, result });
}

function parseGrandatero(html, category, date, url) {
  const $ = load(html);
  if ($('input[name="fecha"]').val() !== date) throw new Error('Fecha distinta a la solicitada');
  const animal = category === 'animalitos';
  const cards = $(animal ? '.eg-anml-lot[data-loteria-nombre]' : '.eg-loto-card[data-loteria-nombre]');
  if (!cards.length && !/resultados (?:de animalitos|de loter[ií]as)/i.test($('h1').text())) throw new Error('Página inesperada');
  return cards.map((_, card) => {
    const entry = $(card);
    const rows = [];
    entry.find(animal ? '.eg-anml-card' : '.eg-sorteo-row').each((_, el) => {
      const draw = $(el);
      const hour = time(draw.find(animal ? '.eg-anml-hour' : '.eg-time').first().text());
      if (animal) {
        addResult(rows, hour, clean(draw.find('.eg-anml-num').text()));
        return;
      }
      const numbers = draw.find('.eg-num-box').map((_, box) => {
        const value = clean($(box).find('.eg-num-val').text());
        const label = clean($(box).find('.eg-pos-label').text());
        return /^\d{1,3}$/.test(value) || (/^signo$/i.test(label) && /^[\p{L}]{2,12}$/u.test(value))
          ? (label ? label + ': ' : '') + value : null;
      }).get();
      if (numbers.some(value => /\d/.test(value))) addResult(rows, hour, numbers.join(' · '));
    });
    return { name: clean(entry.attr('data-loteria-nombre')), rows, url };
  }).get();
}

function lotovenPath(value, category) {
  const path = value?.trim() ?? '';
  const expected = category === 'animalitos' ? /^\/animalito\// : /^\/(?:loteria|terminal)\//;
  return expected.test(path) && /^\/[a-z]+\/[a-z0-9()-]+\/$/i.test(path) && !/lottoactivord/i.test(path) ? path : null;
}

function parseLotovenDraws($, block, category) {
  const rows = [];
  if (category === 'animalitos') {
    block.find('.horario').each((_, el) => {
      const hour = $(el);
      addResult(rows, time(hour.text()), clean(hour.siblings('.info').first().text()));
    });
  } else {
    block.find('table[id="resultados"]').each((_, el) => {
      const lines = $(el).find('tbody tr');
      lines.first().find('th').each((column, cell) => {
        const hour = time($(cell).text());
        const values = lines.slice(1).map((index, line) => {
          const result = clean($(line).find('td').eq(column).text());
          if (!/^\d{1,3}(?:\s+\p{L}{2,12})?$/u.test(result)) return null;
          return lines.length === 4 ? ['A: ', 'B: ', 'C: '][index] + result : result;
        }).get();
        addResult(rows, hour, values.join(' · '));
      });
    });
    const byHour = new Map();
    block.find('ul.plan-invest-limit li:has(.lot2):has(.lot3)').each((_, el) => {
      const row = $(el);
      const hour = time(row.find('.lot2').text());
      const result = clean(row.find('.lot3').text());
      if (!hour || !/^\d{1,3}(?:\s+\p{L}{2,12})?$/u.test(result)) return;
      const label = clean(row.parent().children('li').first().text());
      const values = byHour.get(hour) ?? [];
      values.push(/^(?:triple|terminal)\s+[a-z0-9]+$/i.test(label) ? label + ': ' + result : result);
      byHour.set(hour, values);
    });
    for (const [hour, values] of byHour) addResult(rows, hour, values.join(' · '));
  }
  return rows;
}

function parseLotoven(html, category, date) {
  const $ = load(html);
  if ($('input[name="fecha"]').val() !== date) throw new Error('Fecha distinta a la solicitada');
  const games = new Map();
  $('a[href]').each((_, el) => {
    const anchor = $(el);
    const path = lotovenPath(anchor.attr('href'), category);
    if (!path) return;
    const name = clean(anchor.text() || anchor.attr('title') || '');
    if (!name || games.has(path)) return;
    const id = path.split('/')[2];
    const block = $('[id]').filter((_, node) => $(node).attr('id') === id).first();
    games.set(path, { name, rows: parseLotovenDraws($, block, category), url: lotoven + path + 'resultados/' });
  });
  if (!games.size) throw new Error('Catálogo de LotoVen no disponible');
  return [...games.values()];
}

function parseSorteoListo(html, category, date, url) {
  const $ = load(html);
  if ($('#slDate').val() !== date) throw new Error('Fecha distinta a la solicitada');
  if (category === 'animalitos') {
    return $('.ani-block').map((_, block) => {
      const entry = $(block);
      const rows = [];
      entry.find('.ani-card').each((_, el) => {
        const card = $(el);
        addResult(rows, time(card.find('.ani-hr').text()), clean(card.find('.ani-num').text() + ' ' + card.find('.ani-name').text()));
      });
      return { name: clean(entry.find('.ani-bar-title').text()), rows, url };
    }).get();
  }
  return $('.lot-group').map((_, group) => {
    const entry = $(group);
    const rows = [];
    entry.find('.draw-chip').each((_, el) => {
      const chip = $(el);
      const values = chip.find('.ball').map((_, ball) => {
        const label = clean($(ball).find('small').text());
        const value = clean($(ball).clone().children('small').remove().end().text());
        return label ? label + ': ' + value : value;
      }).get();
      addResult(rows, time(chip.find('.draw-hr').text()), values.join(' · '));
    });
    return { name: clean(entry.find('.lot-title').text()), rows, url };
  }).get();
}

const raTriples = /^(?:TRIO ACTIVO|TRIPLE CENTENA|TRIPLE PANTERA|LA RUCA|EL RUCO)$/i;
const numberWords = /^[A-ZÁÉÍÓÚÜÑ\s]+$/u;

function parseResultadoAnimalitos(html, category, date) {
  const payload = html.replace(/\\"/g, '"');
  const pattern = /\{"id":"[^"]{1,120}","groupDrawId":\d+,"groupDrawName":"([^"]{1,60})"[^{}]*?"standardDate":"(\d{4}-\d{2}-\d{2})"[^{}]*?"formattedHour":"([^"]{1,12})","number":"(\d{1,4})","animal":"([^"]{0,40})"[^{}]*?"status":"(\w+)"/g;
  const games = new Map();
  for (const [, name, day, hour, number, animal, status] of payload.matchAll(pattern)) {
    if (day !== date || status !== 'drawn' || /tripleta/i.test(name)) continue;
    if (raTriples.test(name) !== (category === 'triples-terminales')) continue;
    const label = !animal || numberWords.test(animal) ? number : number + ' ' + animal.charAt(0).toUpperCase() + animal.slice(1);
    if (!games.has(name)) games.set(name, { name, rows: [], url: resultadoAnimalitos });
    const rows = games.get(name).rows;
    const at = time(hour);
    if (!rows.some(row => row.hour === at)) addResult(rows, at, label);
  }
  return [...games.values()];
}

const raCache = { at: 0, body: null, pending: null };
function resultadoAnimalitosPage() {
  if (raCache.body && Date.now() - raCache.at < freshFor) return Promise.resolve(raCache.body);
  raCache.pending ??= html(resultadoAnimalitos)
    .then(body => Object.assign(raCache, { at: Date.now(), body }).body)
    .finally(() => { raCache.pending = null; });
  return raCache.pending;
}

function merge(category, batches) {
  const games = new Map();
  for (const name of verifiedCatalog[category]) games.set(slug(name), { id: slug(name), name, rows: new Map(), links: new Set() });
  for (const batch of batches) {
    for (const { name, rows, url, sourceName } of batch) {
      const normalized = slug(name);
      const id = aliases.get(normalized) ?? normalized;
      if (!id || /internacional|dominican|(?:^|-)rd(?:-|$)/.test(id)) continue;
      if (!games.has(id)) games.set(id, { id, name, rows: new Map(), links: new Set() });
      const game = games.get(id);
      if (url) game.links.add(url);
      for (const row of rows) {
        if (!game.rows.has(row.hour)) game.rows.set(row.hour, { ...row, url, sourceName });
      }
    }
  }
  return [...games.values()].map(game => ({
    ...game, links: [...game.links], unpublished: unpublished.has(game.id), rows: [...game.rows.values()].sort((a, b) => a.hour.localeCompare(b.hour)),
  })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

async function html(url, options) {
  const response = await fetch(url, { ...options, headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(12_000), redirect: 'error' });
  if (!response.ok) throw new Error('Fuente no disponible');
  return response.text();
}

async function configuredFeed(category, date) {
  const url = new URL(providerUrl);
  url.searchParams.set('category', category);
  url.searchParams.set('date', date);
  const token = process.env.CORDIALITO_RESULTS_API_TOKEN;
  const response = await fetch(url, {
    headers: { Accept: 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    signal: AbortSignal.timeout(8_000), redirect: 'error',
  });
  if (!response.ok) throw new Error('API no disponible');
  const data = await response.json();
  if (data?.date !== date || data.category !== category || !Array.isArray(data.games)) throw new Error('Respuesta de API inesperada');
  return data.games.flatMap(game => {
    if (typeof game?.name !== 'string' || !clean(game.name) || game.name.length > 100 || !Array.isArray(game.draws)) return [];
    const rows = [];
    for (const draw of game.draws) {
      if (typeof draw?.hour !== 'string' || typeof draw.result !== 'string') continue;
      addResult(rows, time(draw.hour), clean(draw.result));
    }
    let publicUrl;
    try { publicUrl = new URL(game.sourceUrl); } catch { /* El enlace de publicación es opcional. */ }
    const visibleUrl = publicUrl?.protocol === 'https:' && !publicUrl.username && !publicUrl.password ? publicUrl.href : null;
    return [{ name: clean(game.name), rows, url: visibleUrl, sourceName: 'API de resultados' }];
  });
}

async function lotterlyResults(date) {
  const results = await Promise.allSettled(Object.entries(lotterlyGames).map(async ([id, name]) => {
    const url = new URL('/v1/results/' + id + '/', lotterly);
    url.search = new URLSearchParams({ exact_date: date, extended: 'true' });
    const data = JSON.parse(await html(url));
    if (!Array.isArray(data)) throw new Error('Respuesta de Lotterly inesperada');
    const rows = [];
    for (const draw of data) {
      if (draw?.status !== 'PUBLISHED' || draw.date !== date || draw.product?.slug !== id || typeof draw.time !== 'string') continue;
      const result = draw.results?.find(item => item?.product_game_type?.slug === id)?.result;
      if (typeof result === 'string' && /^\d{1,3}$/.test(result)) addResult(rows, time(draw.time), result);
    }
    return { name, rows, url: url.href, sourceName: 'Lotterly · API' };
  }));
  const games = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
  if (!games.length) throw new Error('API Lotterly no disponible');
  return games;
}

export async function searchLotteryResults(category, rawTerm, date) {
  const term = rawTerm?.trim() ?? '';
  validateQuery(category, date, localDate.format(new Date()));
  if (!/^(?:\d{1,4}|[\p{L}\p{M}][\p{L}\p{M}\s-]{1,39})$/u.test(term)) {
    throw new RangeError('Ingresa un número o el nombre de un animal.');
  }
  const url = new URL('/api.php', sorteolisto);
  url.search = new URLSearchParams({ action: 'buscar', q: term });
  const data = JSON.parse(await html(url));
  const entries = data?.resultados?.[category === 'animalitos' ? 'animalitos' : 'loterias'];
  if (data?.ok !== true || !Array.isArray(entries)) throw new Error('API de búsqueda no disponible');
  return entries.flatMap(entry => {
    if (entry?.fecha !== date || typeof entry.loteria !== 'string' || typeof entry.hora !== 'string') return [];
    const result = category === 'animalitos'
      ? [entry.numero, entry.animal].filter(x => typeof x === 'string').join(' ')
      : (Array.isArray(entry.datos) ? entry.datos.map(x => [x?.k, x?.v].filter(v => typeof v === 'string').join(': ')).join(' · ') : '');
    const rows = [];
    addResult(rows, time(entry.hora), clean(result));
    return rows.map(row => ({ name: entry.loteria, ...row, url: sorteolisto + sources[category].sorteolisto + '?fecha=' + date }));
  });
}

async function refresh(category, date, key, previous) {
  const endpoints = sources[category];
  const grandUrl = grandatero + endpoints.grandatero + '/' + date;
  const results = await Promise.allSettled([
    providerUrl ? configuredFeed(category, date) : null,
    category === 'animalitos' ? lotterlyResults(date) : null,
    html(grandUrl).then(body => parseGrandatero(body, category, date, grandUrl)),
    html(lotoven + endpoints.lotoven + date + '/')
      .then(body => parseLotoven(body, category, date)),
    html(sorteolisto + endpoints.sorteolisto + '?fecha=' + date)
      .then(body => parseSorteoListo(body, category, date, sorteolisto + endpoints.sorteolisto + '?fecha=' + date)),
    resultadoAnimalitosPage().then(body => parseResultadoAnimalitos(body, category, date)),
  ]);
  const newest = results.map((result, index) => result.status === 'fulfilled'
    ? (result.value === null ? null : { at: Date.now(), data: result.value })
    : (previous?.[index] && Date.now() - previous[index].at < keepFor ? previous[index] : null));
  const entry = { newest, refreshedAt: Date.now(), warnings: results.flatMap((result, index) => result.status === 'rejected'
    ? [sourceNames[index]] : []) };
  cache.delete(key);
  cache.set(key, entry);
  if (cache.size > 64) cache.delete(cache.keys().next().value);
  return entry;
}

function validateQuery(category, date, today) {
  if (!Object.hasOwn(sources, category) || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)
      || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date || date > today) {
    throw new RangeError('Selecciona una categoría y una fecha válida hasta hoy.');
  }
}

export async function lotteryResults(category, requestedDate) {
  const today = localDate.format(new Date());
  const date = requestedDate ?? today;
  validateQuery(category, date, today);
  const key = category + ':' + date;
  let entry = cache.get(key);
  if (!entry || Date.now() - entry.refreshedAt >= freshFor) {
    if (!inFlight.has(key)) {
      inFlight.set(key, refresh(category, date, key, entry?.newest).finally(() => inFlight.delete(key)));
    }
    entry = await inFlight.get(key);
  }
  const { newest, warnings } = entry;
  return {
    date, today, warnings,
    available: newest.some(Boolean),
    checkedAt: newest.some(Boolean) ? new Date(Math.max(...newest.filter(Boolean).map(entry => entry.at))).toISOString() : null,
    refreshIntervalMs: freshFor,
    providerConnected: newest.slice(0, 2).some((entry, index) => entry && !warnings.includes(sourceNames[index])),
    games: merge(category, newest.filter((entry, index) => entry && !warnings.includes(sourceNames[index])).map(entry => entry.data)
      .concat(newest.filter((entry, index) => entry && warnings.includes(sourceNames[index])).map(entry => entry.data))),
  };
}
