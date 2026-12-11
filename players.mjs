import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { TicketError, guestTicketId, transaction } from './tickets.mjs';

const derive = promisify(scrypt);
const sessionAge = 30 * 24 * 60 * 60;
const hashToken = token => createHash('sha256').update(token).digest('hex');
const cookieToken = request => request.headers.cookie?.match(/(?:^|;\s*)cordialito_player=([a-f0-9]{64})(?:;|$)/)?.[1];

function sessionCookie(token, age) {
  return 'cordialito_player=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age;
}

function credentials(body) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body.password;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new TicketError('Ingresa un correo válido y una contraseña de 8 a 128 caracteres.');
  }
  return { email, password };
}

export async function changePlayerSession(request, response, body) {
  const action = body?.action;
  const previous = cookieToken(request);
  if (action === 'logout') {
    if (previous) {
      await transaction(store => {
        const sessions = store._sessions;
        const token = hashToken(previous);
        if (!sessions?.[token]) return {};
        delete sessions[token];
        return { changed: true };
      });
    }
    response.setHeader('Set-Cookie', sessionCookie('', 0));
    return { player: null };
  }
  if (action === 'password') {
    const player = await requestPlayer(request);
    if (!player) throw new TicketError('Inicia sesión para actualizar la contraseña.', 401);
    const { password } = credentials({ email: player.email, password: body.password });
    if (typeof body.currentPassword !== 'string' || body.currentPassword.length > 128) {
      throw new TicketError('Ingresa la contraseña actual.');
    }
    const old = await transaction(store => ({ payload: store._players[player.email] }));
    const candidate = await derive(body.currentPassword, old.salt, 64);
    if (!timingSafeEqual(candidate, Buffer.from(old.digest, 'hex'))) throw new TicketError('La contraseña actual es incorrecta.', 403);
    const salt = randomBytes(16).toString('hex');
    const digest = (await derive(password, salt, 64)).toString('hex');
    await transaction(store => {
      const account = store._players[player.email];
      const session = store._sessions[hashToken(previous)];
      if (session?.email !== player.email || session.expiresAt <= Date.now() || account.digest !== old.digest) {
        throw new TicketError('La cuenta cambió. Inicia sesión de nuevo.', 409);
      }
      Object.assign(account, { salt, digest });
      for (const [key, item] of Object.entries(store._sessions)) {
        if (item.email === player.email && key !== hashToken(previous)) delete store._sessions[key];
      }
      return { changed: true };
    });
    return { player: player.name };
  }
  if (!['register', 'login'].includes(action)) throw new TicketError('Acción de cuenta inválida.');
  const { email, password } = credentials(body);
  const token = randomBytes(32).toString('hex');
  let account;
  if (action === 'register') {
    const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
    if (!name || name.length > 60 || body.adult !== true || body.accepted !== true) {
      throw new TicketError('Ingresa tu nombre y confirma la mayoría de edad y las condiciones.');
    }
    const salt = randomBytes(16).toString('hex');
    const digest = (await derive(password, salt, 64)).toString('hex');
    account = { id: randomUUID(), email, name, salt, digest };
  } else {
    account = await transaction(store => ({ payload: store._players?.[email] }));
    const candidate = await derive(password, account?.salt ?? 'invalid-user-salt', 64);
    if (!account || !timingSafeEqual(candidate, Buffer.from(account.digest, 'hex'))) {
      throw new TicketError('Correo o contraseña incorrectos.', 401);
    }
  }
  await transaction(store => {
    const players = store._players ??= {};
    const sessions = store._sessions ??= {};
    if (action === 'register') {
      if (players[email]) throw new TicketError('El correo ya tiene una cuenta.', 409);
      players[email] = account;
      const guest = guestTicketId(request);
      if (!previous && guest && store[guest]) {
        store[account.id] = store[guest];
        delete store[guest];
      }
    } else if (players[email]?.digest !== account.digest) {
      throw new TicketError('La contraseña cambió. Intenta iniciar sesión otra vez.', 401);
    }
    if (previous) delete sessions[hashToken(previous)];
    const now = Date.now();
    for (const [key, session] of Object.entries(sessions)) if (session.expiresAt <= now) delete sessions[key];
    sessions[hashToken(token)] = { email, expiresAt: now + sessionAge * 1000 };
    return { changed: true };
  });
  response.setHeader('Set-Cookie', sessionCookie(token, sessionAge));
  return { player: account.name };
}

export async function requestPlayer(request) {
  const token = cookieToken(request);
  if (!token) return null;
  return transaction(store => {
    const session = store._sessions?.[hashToken(token)];
    const player = session?.expiresAt > Date.now() ? store._players?.[session.email] : null;
    return { payload: player ? { id: player.id, name: player.name, email: player.email } : null };
  });
}
