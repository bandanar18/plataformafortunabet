import { randomInt, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { scoreboard } from './live-feeds.mjs';
import { simulatorPicks } from './platform/simulator.js';
import { horseCombinations, horseMarkets, horseRace, nationalTracks } from './platform/horse-program.js';
import { guacharoDay, guacharoGames, guacharoOpen, lotteryPlayCount } from './platform/guacharo-game.js';

const directory = new URL('./.run/', import.meta.url);
const storage = new URL('tickets-demo.json', directory);
const caracas = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' });
const displayDate = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Caracas' });
const initialBalance = 100_000;
let pending = Promise.resolve();

export class TicketError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

async function readStore() {
  try { return JSON.parse(await readFile(storage, 'utf8')); }
  catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

export function transaction(callback) {
  const task = pending.then(async () => {
    const store = await readStore();
    const { payload, changed } = callback(store);
    if (changed) {
      await mkdir(directory, { recursive: true });
      const temp = new URL('tickets-demo.tmp', directory);
      await writeFile(temp, JSON.stringify(store));
      await rename(temp, storage);
    }
    return payload;
  });
  pending = task.catch(() => {});
  return task;
}

function accountView(account) {
  return { balance: account.balance / 100, tickets: account.tickets.map(({ requestId, ...ticket }) => ticket),
    horseTickets: (account.horseTickets ?? []).map(({ requestId, ...ticket }) => ticket),
    lotteryTickets: (account.lotteryTickets ?? []).map(({ requestId, ...ticket }) => ticket),
    walletMoves: (account.walletMoves ?? []).map(({ requestId, ...move }) => move) };
}

export function registerGuacharoTicket(id, body) {
  const { requestId, date, hours, animals, gameId = 'guacharo-activo' } = body;
  const game = guacharoGames.get(gameId);
  if (!game || typeof requestId !== 'string' || !/^[0-9a-f-]{36}$/i.test(requestId)
    || !Array.isArray(hours) || new Set(hours).size !== hours.length
    || hours.some(hour => !game.hours.includes(hour))
    || !Array.isArray(animals) || !animals.length || new Set(animals).size !== animals.length
    || animals.some(number => !game.animals.some(([code]) => code === number))) {
    throw new TicketError('Selecciona animales y horarios válidos.');
  }
  const plays = lotteryPlayCount(game, animals.length, hours.length);
  if (!plays) throw new TicketError(game.pickCount ? 'Selecciona exactamente tres animales.' : 'Selecciona animales y horarios válidos.');
  const stake = stakeInCents(body.stake);
  const total = stake * plays;
  return transaction(store => {
    const account = store[id];
    if (!account) throw new TicketError('Actualiza el saldo antes de registrar el ticket.', 409);
    const tickets = account.lotteryTickets ??= [];
    const previous = tickets.find(ticket => ticket.requestId === requestId && (ticket.gameId ?? 'guacharo-activo') === gameId);
    if (previous) return { payload: { ...accountView(account), ticketId: previous.id } };
    if (date !== guacharoDay() || hours.some(hour => !guacharoOpen(game, date, hour))) {
      throw new TicketError('La fecha cambió o uno de los horarios seleccionados ya cerró.', 409);
    }
    if (total > account.balance) throw new TicketError('Saldo de prueba insuficiente.', 409);
    const ticket = { id: 'GUA-' + (tickets.length + 1), requestId, createdAt: new Date().toISOString(),
      gameId, date, hours, animals, stake: stake / 100, amount: total / 100, balanceBefore: account.balance / 100 };
    account.balance -= total;
    tickets.unshift(ticket);
    return { payload: { ...accountView(account), ticketId: ticket.id }, changed: true };
  });
}

export function moveWallet(id, body) {
  const { direction, method, requestId } = body;
  if (!['deposit', 'withdraw'].includes(direction) || !['Pago Móvil', 'Transferencia bancaria'].includes(method)
      || typeof requestId !== 'string' || !/^[0-9a-f-]{36}$/i.test(requestId)) throw new TicketError('Movimiento inválido.');
  const amount = stakeInCents(body.amount) * (direction === 'deposit' ? 1 : -1);
  return transaction(store => {
    const account = store[id];
    if (!account) throw new TicketError('Actualiza el saldo antes de continuar.', 409);
    const moves = account.walletMoves ??= [];
    if (moves.some(move => move.requestId === requestId)) return { payload: accountView(account) };
    const nextBalance = account.balance + amount;
    if (nextBalance < 0) throw new TicketError('Saldo de prueba insuficiente.', 409);
    if (!Number.isSafeInteger(nextBalance)) throw new TicketError('El saldo supera el límite admitido.', 409);
    const move = { id: 'MOV-' + (moves.length + 1), requestId, createdAt: new Date().toISOString(),
      balanceBefore: account.balance / 100, amount: amount / 100, direction, method };
    account.balance = nextBalance;
    moves.unshift(move);
    return { payload: accountView(account), changed: true };
  });
}

export function registerHorseTicket(id, body) {
  const { track, race, market, positions, units, requestId } = body;
  const card = horseRace(track, race);
  const rule = Object.hasOwn(horseMarkets, market) && horseMarkets[market];
  if (!card || !rule || !Array.isArray(positions) || positions.length !== rule.positions
      || (rule.multiRace && (race !== 1 || !nationalTracks.some(item => item.id === track)))
      || !Number.isInteger(units) || units < 1 || units > 100
      || typeof requestId !== 'string' || !/^[0-9a-f-]{36}$/i.test(requestId)) throw new TicketError('Ticket hípico inválido.');
  const runners = positions.map((_, index) => new Map((rule.multiRace ? horseRace(track, index + 1) : card)
    .runners.filter(runner => !runner.scratched).map(runner => [runner.number, runner.name])));
  if (positions.some((column, index) => !Array.isArray(column) || column.length > runners[index].size
    || new Set(column).size !== column.length || column.some(number => !runners[index].has(number)))) {
    throw new TicketError('Revisa los ejemplares seleccionados.');
  }
  const combinations = horseCombinations(positions, rule.multiRace);
  if (!combinations) throw new TicketError('Selecciona ejemplares distintos para los puestos del ticket.');
  const cents = units * combinations * rule.unit * 100;
  return transaction(store => {
    const account = store[id];
    if (!account) throw new TicketError('Actualiza el saldo antes de registrar el ticket.', 409);
    const tickets = account.horseTickets ??= [];
    const previous = tickets.find(ticket => ticket.requestId === requestId);
    if (previous) return { payload: { ...accountView(account), ticketId: previous.id } };
    if (cents > account.balance) throw new TicketError('Saldo de prueba insuficiente.', 409);
    const ticket = { id: 'HIP-' + (tickets.length + 1), requestId, createdAt: new Date().toISOString(),
      track: card.meeting.name, race, market, units, combinations, amount: cents / 100, balanceBefore: account.balance / 100,
      positions: positions.map((column, index) => column.map(number => ({ number, name: runners[index].get(number) }))) };
    account.balance -= cents;
    tickets.unshift(ticket);
    return { payload: { ...accountView(account), ticketId: ticket.id }, changed: true };
  });
}

function stakeInCents(raw) {
  if (typeof raw !== 'string' || !/^\d{1,9}(?:\.\d{1,2})?$/.test(raw)) throw new TicketError('Ingresa un monto válido con hasta dos decimales.');
  const [units, cents = ''] = raw.split('.');
  const amount = Number(units) * 100 + Number(cents.padEnd(2, '0'));
  if (amount < 1) throw new TicketError('El monto debe ser superior a cero.');
  return amount;
}

function grossReturn(stake, selections) {
  let numerator = BigInt(stake), denominator = 1n;
  for (const pick of selections) {
    const line = BigInt(pick.line);
    numerator *= line > 0n ? 100n + line : 100n - line;
    denominator *= line > 0n ? 100n : -line;
  }
  const result = (2n * numerator + denominator) / (2n * denominator);
  if (result > BigInt(Number.MAX_SAFE_INTEGER)) throw new TicketError('El retorno calculado excede el rango admitido.');
  return Number(result);
}

const marketSides = new Map([
  ['moneyline', ['home', 'draw', 'away']],
  ['spread', ['home', 'away']],
  ['total', ['over', 'under']],
]);

function validPick(pick) {
  if (typeof pick?.eventId !== 'string' || pick.eventId.length > 100 || !Number.isSafeInteger(pick.line)
      || typeof pick.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(pick.day)) return false;
  const market = pick.market ?? 'moneyline';
  if (!marketSides.get(market)?.includes(pick.side)) return false;
  return market === 'moneyline' ? pick.threshold == null
    : typeof pick.threshold === 'number' && Number.isSafeInteger(pick.threshold * 2);
}

function gradePick(pick, event) {
  if (!event?.finalScore) return 'pending';
  if (!pick.market || pick.market === 'moneyline') {
    return event.winner ? (event.winner === pick.side ? 'win' : 'loss') : 'pending';
  }
  const [home, away] = event.finalScore;
  const margin = pick.market === 'spread'
    ? (pick.side === 'home' ? home - away : away - home) + pick.threshold
    : (home + away - pick.threshold) * (pick.side === 'over' ? 1 : -1);
  return margin === 0 ? 'push' : margin > 0 ? 'win' : 'loss';
}

function resolveTicket(account, ticket, outcomes) {
  if (outcomes.includes('loss')) {
    ticket.status = 'Perdido';
    return true;
  }
  if (outcomes.includes('pending')) return false;
  const stake = Math.round(ticket.stake * 100);
  const winners = ticket.selections.filter((_, index) => outcomes[index] === 'win');
  const payout = grossReturn(stake, winners);
  if ((!winners.length || !ticket.claimRequired) && !Number.isSafeInteger(account.balance + payout)) return false;
  ticket.status = winners.length ? 'Ganado' : 'Anulado';
  ticket.amount = payout / 100;
  if (!winners.length || !ticket.claimRequired) creditTicket(account, ticket, payout);
  return true;
}

function creditTicket(account, ticket, payout) {
  ticket.payoutBalanceBefore = account.balance / 100;
  ticket.paidAt = new Date().toISOString();
  account.balance += payout;
}

export function updateTicket(id, action, ticketId) {
  if (!['simulate', 'claim'].includes(action)) throw new TicketError('Acción de ticket inválida.');
  if (typeof ticketId !== 'string' || !/^PD-\d+$/.test(ticketId)) throw new TicketError('Ticket inválido.');
  return transaction(store => {
    const account = store[id];
    const ticket = account?.tickets.find(item => item.id === ticketId);
    if (!ticket) throw new TicketError('Ticket no encontrado.', 404);
    if (action === 'simulate') {
      if (ticket.mode !== 'simulation') throw new TicketError('Este ticket se liquida con marcadores oficiales.', 409);
      if (ticket.simulatedAt) return { payload: accountView(account) };
      if (ticket.status !== 'Pendiente') throw new TicketError('El ticket ya fue resuelto.', 409);
      const outcomes = ticket.selections.map(pick => randomInt(1_000_000) < Math.round(1_000_000 / pick.price) ? 'win' : 'loss');
      resolveTicket(account, ticket, outcomes);
      ticket.simulatedAt = new Date().toISOString();
      ticket.selections.forEach((pick, index) => { pick.simulationResult = outcomes[index]; });
    } else {
      if (ticket.status !== 'Ganado' || !ticket.claimRequired) throw new TicketError('El ticket no tiene un premio por cobrar.', 409);
      if (ticket.paidAt) return { payload: accountView(account) };
      const payout = Math.round(ticket.amount * 100);
      if (!Number.isSafeInteger(account.balance + payout)) throw new TicketError('El saldo supera el límite admitido.', 409);
      creditTicket(account, ticket, payout);
    }
    return { payload: accountView(account), changed: true };
  });
}

export async function ticketAccount(id) {
  const snapshot = await transaction(store => {
    if (store[id]) return { payload: accountView(store[id]) };
    const account = store[id] = { balance: initialBalance, tickets: [] };
    return { payload: accountView(account), changed: true };
  });
  const days = [...new Set(snapshot.tickets.filter(ticket => ticket.status === 'Pendiente' && ticket.mode !== 'simulation').flatMap(ticket =>
    ticket.selections.filter(pick => Date.parse(pick.startsAt) <= Date.now()).map(pick => pick.day)))].slice(0, 8);
  if (!days.length) return snapshot;
  const feeds = await Promise.allSettled(days.map(day => scoreboard(day)));
  const finals = new Map(feeds.flatMap(feed => feed.status === 'fulfilled' && !feed.value.stale
    ? feed.value.events.filter(event => event.finalScore && !event.stale).map(event => [event.id, event]) : []));
  if (!finals.size) return snapshot;
  return transaction(store => {
    const account = store[id];
    if (!account) return { payload: snapshot };
    let changed = false;
    for (const ticket of account.tickets) {
      if (ticket.status !== 'Pendiente' || ticket.mode === 'simulation') continue;
      const outcomes = ticket.selections.map(pick => gradePick(pick, finals.get(pick.eventId)));
      if (resolveTicket(account, ticket, outcomes)) changed = true;
    }
    return { payload: accountView(account), changed };
  });
}

export async function registerTicket(id, body) {
  const { requestId, kind, picks, mode = 'scoreboard' } = body ?? {};
  if (!['scoreboard', 'simulation'].includes(mode)) throw new TicketError('Modo de juego inválido.');
  if (typeof requestId !== 'string' || !/^[0-9a-f-]{36}$/i.test(requestId)) throw new TicketError('Identificador de solicitud inválido.');
  if (!Array.isArray(picks) || !['Directa', 'Parlay'].includes(kind) ||
      (kind === 'Directa' ? picks.length !== 1 : picks.length < 2 || picks.length > 10)) {
    throw new TicketError('Selecciona un partido para la directa o de 2 a 10 partidos distintos para Parlay.');
  }
  const stake = stakeInCents(body.stake);
  if (picks.some(pick => !validPick(pick))) {
    throw new TicketError('Una selección no es válida.');
  }
  if (new Set(picks.map(pick => pick.eventId)).size !== picks.length) throw new TicketError('Solo se admite una selección por partido.');
  const existing = await transaction(store => {
    const account = store[id];
    if (!account) throw new TicketError('Abre el ticket para iniciar tu sesión de prueba.', 401);
    const duplicate = account.tickets.find(ticket => ticket.requestId === requestId);
    return { payload: duplicate ? { ...accountView(account), ticketId: duplicate.id } : null };
  });
  if (existing) return existing;

  const isExample = pick => simulatorPicks.some(sample => sample.eventId === pick.eventId);
  if (mode !== 'simulation' && picks.some(isExample)) throw new TicketError('Las jugadas de ejemplo requieren el simulador.', 409);
  const days = [...new Set(picks.filter(pick => !isExample(pick)).map(pick => pick.day))];
  const feeds = await Promise.all(days.map(async day => {
    try { return await scoreboard(day); }
    catch { throw new TicketError('No se pudieron verificar las cuotas. Intenta de nuevo.', 503); }
  }));
  const events = new Map(feeds.flatMap(feed => feed.stale ? [] : feed.events.map(event => [event.id, event])));
  const selections = picks.map(pick => {
    const sample = simulatorPicks.find(item => item.eventId === pick.eventId);
    if (sample) {
      if (sample.line !== pick.line || sample.side !== pick.side || sample.day !== pick.day
          || sample.market !== (pick.market ?? 'moneyline')) throw new TicketError('Selección de ejemplo inválida.');
      return sample;
    }
    const event = events.get(pick.eventId);
    const quote = event?.markets?.find(quote => quote.market === (pick.market ?? 'moneyline') && quote.side === pick.side);
    if (!event || event.phase !== 'pre' || event.stale || Date.parse(event.date) <= Date.now() || !quote || caracas.format(new Date(event.date)) !== pick.day) {
      throw new TicketError('Un partido comenzó o su mercado ya no está disponible. Revisa las selecciones.', 409);
    }
    if (quote.line !== pick.line || quote.threshold !== (pick.threshold ?? null)) {
      throw new TicketError('Una cuota o línea cambió. Actualiza los partidos y vuelve a seleccionarla.', 409);
    }
    return { eventId: event.id, day: pick.day, market: quote.market, threshold: quote.threshold,
      side: quote.side, line: quote.line, price: quote.price, label: quote.label,
      event: event.teams.map(team => team.name).join(' vs '), startsAt: event.date };
  });
  return transaction(store => {
    const account = store[id];
    if (!account) throw new TicketError('La cuenta cambió. Recarga la página antes de confirmar la jugada.', 409);
    const duplicate = account.tickets.find(ticket => ticket.requestId === requestId);
    if (duplicate) return { payload: { ...accountView(account), ticketId: duplicate.id } };
    if (selections.some(pick => Date.parse(pick.startsAt) <= Date.now())) throw new TicketError('Un partido ya comenzó.', 409);
    if (stake > account.balance) throw new TicketError('Saldo de prueba insuficiente.', 409);
    const amount = grossReturn(stake, selections);
    const ticket = {
      id: 'PD-' + (account.tickets.length + 1), requestId, date: displayDate.format(new Date()),
      createdAt: new Date().toISOString(), balanceBefore: account.balance / 100,
      status: 'Pendiente', mode, claimRequired: true, kind, stake: stake / 100, amount: amount / 100, selections,
    };
    account.balance -= stake;
    account.tickets.unshift(ticket);
    return { payload: { ...accountView(account), ticketId: ticket.id }, changed: true };
  });
}

export function ticketSession(request, response) {
  const cookie = guestTicketId(request);
  if (cookie) return cookie;
  const id = randomUUID();
  response.setHeader('Set-Cookie', 'cordialito_tickets=' + id + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000');
  return id;
}

export function guestTicketId(request) {
  return request.headers.cookie?.match(/(?:^|;\s*)cordialito_tickets=([0-9a-f-]{36})(?:;|$)/i)?.[1];
}
