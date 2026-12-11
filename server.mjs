import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { brandLogo, brandName } from './brand.js';
import { lotteryGames } from './platform/lottery-games.js';
import { catalog } from './views/catalog.mjs';
import { appPaths } from './platform/routes.js';
import { lotteryResults, searchLotteryResults } from './lottery.mjs';
import { scoreboard, slotCatalog } from './live-feeds.mjs';
import { moveWallet, registerGuacharoTicket, registerHorseTicket, registerTicket, ticketAccount, ticketSession, updateTicket, TicketError } from './tickets.mjs';
import { guacharoGames } from './platform/guacharo-game.js';
import { changePlayerSession, requestPlayer } from './players.mjs';

const publicFiles = new Map([
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/brand.js', ['brand.js', 'text/javascript; charset=utf-8']],
  ['/reference.css', ['reference.css', 'text/css; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  [brandLogo, [brandLogo.slice(1), 'image/svg+xml']],
  ['/assets/icon.svg', ['assets/icon.svg', 'image/svg+xml']],
  ['/assets/playbook.svg', ['assets/playbook.svg', 'image/svg+xml']],
  ['/platform/platform.js', ['platform/platform.js', 'text/javascript; charset=utf-8']],
  ['/platform/platform.css', ['platform/platform.css', 'text/css; charset=utf-8']],
  ['/platform/menu.js', ['platform/menu.js', 'text/javascript; charset=utf-8']],
  ['/platform/routes.js', ['platform/routes.js', 'text/javascript; charset=utf-8']],
  ['/platform/screens.js', ['platform/screens.js', 'text/javascript; charset=utf-8']],
  ['/platform/content.js', ['platform/content.js', 'text/javascript; charset=utf-8']],
  ['/platform/lottery-results.js', ['platform/lottery-results.js', 'text/javascript; charset=utf-8']],
  ['/platform/lottery-lobby.js', ['platform/lottery-lobby.js', 'text/javascript; charset=utf-8']],
  ['/platform/lottery-lobby.css', ['platform/lottery-lobby.css', 'text/css; charset=utf-8']],
  ['/platform/lottery-games.js', ['platform/lottery-games.js', 'text/javascript; charset=utf-8']],
  ['/platform/guacharo-game.js', ['platform/guacharo-game.js', 'text/javascript; charset=utf-8']],
  ['/platform/guacharo.js', ['platform/guacharo.js', 'text/javascript; charset=utf-8']],
  ['/platform/guacharo.css', ['platform/guacharo.css', 'text/css; charset=utf-8']],
  ...[...guacharoGames.values()].flatMap(game => [...game.animals.map(([number]) => number), 'logo'].map(name => {
    const file = `assets/${game.folder}/${name}.png`;
    return ['/' + file, [file, 'image/png']];
  })),
  ['/assets/guacharito/pleno.png', ['assets/guacharito/pleno.png', 'image/png']],
  ['/assets/tripleta/pleno.png', ['assets/tripleta/pleno.png', 'image/png']],
  ...['pleno', 'footer'].map(name => {
    const file = `assets/panda/${name}.png`;
    return ['/' + file, [file, 'image/png']];
  }),
  ['/assets/loteria/guacharo-banner.jpg', ['assets/loteria/guacharo-banner.jpg', 'image/jpeg']],
  ...[...lotteryGames.map(game => game.id), 'p360x'].map(id => {
    const file = `assets/loteria/${id}.png`;
    return ['/' + file, [file, 'image/png']];
  }),
  ['/platform/live-feeds.js', ['platform/live-feeds.js', 'text/javascript; charset=utf-8']],
  ['/platform/simulator.js', ['platform/simulator.js', 'text/javascript; charset=utf-8']],
  ['/platform/horse-program.js', ['platform/horse-program.js', 'text/javascript; charset=utf-8']],
  ['/platform/hipismo.js', ['platform/hipismo.js', 'text/javascript; charset=utf-8']],
  ['/platform/kiniela.js', ['platform/kiniela.js', 'text/javascript; charset=utf-8']],
  ['/platform/kiniela.css', ['platform/kiniela.css', 'text/css; charset=utf-8']],
  ...['liga-kiniela', 'kiniela-aston-villa', 'kiniela-dortmund', 'kiniela-inter', 'kiniela-liverpool'].map(name => {
    const file = `assets/${name}.png`;
    return ['/' + file, [file, 'image/png']];
  }),
  ['/platform/user-panel.js', ['platform/user-panel.js', 'text/javascript; charset=utf-8']],
]);

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const shell = await read('index.html');
const header = await read('views/header.html');
const footer = await read('views/footer.html');
const access = await read('views/acceso.html');
const tabViews = new Set(['promociones', 'reglas-general', 'reglas-deporte', 'reglas-casino', 'reglas-en-vivo', 'reglas-loteria']);

function page(html, title) {
  const blocks = { TITULO: title, CABECERA: header, CONTENIDO: html, PIE: footer, ACCESO: access };
  return shell.replace(/<!-- (TITULO|CABECERA|CONTENIDO|PIE|ACCESO) -->/g, (_, block) => blocks[block]);
}

async function readJsonRequest(request) {
  const origin = request.headers.origin;
  if (origin && origin !== 'http://' + request.headers.host) throw new TicketError('Origen de solicitud no autorizado.', 403);
  if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] ?? '')) throw new TicketError('Se requiere JSON.', 415);
  let raw = '';
  let bytes = 0;
  request.setEncoding('utf8');
  for await (const chunk of request) {
    bytes += Buffer.byteLength(chunk);
    if (bytes <= 16_384) raw += chunk;
  }
  if (bytes > 16_384) throw new TicketError('Solicitud demasiado grande.', 413);
  try { return JSON.parse(raw); }
  catch { throw new TicketError('JSON inválido.'); }
}

const port = Number(process.env.PORT || 4173);
createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://localhost');
    const pathname = url.pathname.replace(/\/+$/, '') || '/';
    if (pathname === '/api/demo-tickets' || pathname === '/api/player-session') {
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      response.setHeader('Cache-Control', 'no-store');
      try {
        if (pathname === '/api/player-session') {
          if (request.method !== 'POST') throw new TicketError('Método no admitido.', 405);
          const body = await readJsonRequest(request);
          response.end(JSON.stringify(await changePlayerSession(request, response, body)));
          return;
        }
        if (!['GET', 'POST'].includes(request.method)) throw new TicketError('Método no admitido.', 405);
        const body = request.method === 'POST' ? await readJsonRequest(request) : null;
        const player = await requestPlayer(request);
        if (body?.account === 'player' && !player) throw new TicketError('La sesión expiró. Inicia sesión para registrar esta jugada.', 401);
        if (body?.account === 'guest' && player) throw new TicketError('La cuenta cambió. Actualiza el ticket y confirma la jugada.', 409);
        if (body?.account === 'player' && body.accountId !== player.id) {
          throw new TicketError('La cuenta cambió. Recarga la página antes de confirmar la jugada.', 409);
        }
        const action = body?.action ?? 'register';
        if (!['register', 'simulate', 'claim', 'horse-register', 'wallet-move', 'guacharo-register'].includes(action)) throw new TicketError('Acción de cuenta inválida.');
        if ((action === 'simulate' || body?.mode === 'simulation') && !player) {
          throw new TicketError('Inicia sesión para usar el simulador.', 401);
        }
        const id = player?.id ?? ticketSession(request, response);
        const data = request.method === 'GET' ? await ticketAccount(id)
          : action === 'register' ? await registerTicket(id, body)
          : action === 'horse-register' ? await registerHorseTicket(id, body)
          : action === 'wallet-move' ? await moveWallet(id, body)
          : action === 'guacharo-register' ? await registerGuacharoTicket(id, body) : await updateTicket(id, action, body.ticketId);
        response.end(JSON.stringify({ ...data, player: player?.name ?? null, accountId: player?.id ?? null,
          email: player?.email ?? null }));
      } catch (error) {
        if (!(error instanceof TicketError)) throw error;
        response.writeHead(error.status).end(JSON.stringify({ error: error.message }));
      }
      return;
    }
    if (['/api/sports-scores', '/api/slot-games'].includes(pathname) && request.method === 'GET') {
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      response.setHeader('Cache-Control', 'no-store');
      try {
        const data = pathname === '/api/sports-scores'
          ? await scoreboard(url.searchParams.get('date')) : await slotCatalog();
        response.end(JSON.stringify(data));
      } catch (error) {
        if (error instanceof RangeError) response.writeHead(400).end(JSON.stringify({ error: error.message }));
        else response.writeHead(502).end(JSON.stringify({ error: 'La fuente de datos no respondió. Intenta de nuevo.' }));
      }
      return;
    }
    if (['/api/lottery-results', '/api/lottery-search'].includes(pathname) && request.method === 'GET') {
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      response.setHeader('Cache-Control', 'no-store');
      try {
        const category = url.searchParams.get('category');
        const date = url.searchParams.get('date');
        const data = pathname === '/api/lottery-search'
          ? await searchLotteryResults(category, url.searchParams.get('q'), date)
          : await lotteryResults(category, date);
        response.end(JSON.stringify(data));
      } catch (error) {
        if (error instanceof RangeError) response.writeHead(400).end(JSON.stringify({ error: error.message }));
        else if (pathname === '/api/lottery-search') response.writeHead(502).end(JSON.stringify({ error: 'La API de búsqueda no está disponible.' }));
        else throw error;
      }
      return;
    }
    const asset = publicFiles.get(pathname);
    if (asset) {
      const [file, type] = asset;
      response.writeHead(200, { 'Content-Type': type });
      response.end(await readFile(new URL(file, import.meta.url)));
      return;
    }
    if (pathname === '/Reglas') {
      response.writeHead(302, { Location: '/Reglas/General' }).end();
      return;
    }
    if (pathname === '/SportBooksApp' || pathname === '/SportBooksPrematch') {
      response.writeHead(302, { Location: '/SportBooksApp/frame' }).end();
      return;
    }
    if (appPaths.has(pathname)) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(await read('platform/index.html'));
      return;
    }
    const tab = pathname.match(/^\/tabs\/([a-z-]+)\/(\d{1,2})$/);
    if (tab && tabViews.has(tab[1])) {
      const fragment = await read(`views/tabs/${tab[1]}/${tab[2]}.html`).catch(error => {
        if (error.code !== 'ENOENT') throw error;
        return null;
      });
      response.writeHead(fragment ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' }).end(fragment);
      return;
    }
    const view = catalog.get(pathname);
    const html = view ? await read(`views/${view[0]}.html`) : '<section class="missing"><h1>Página no encontrada</h1><a href="/">Volver al inicio</a></section>';
    response.writeHead(view ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(page(html, (view?.[1] ?? 'Página no encontrada') + ' | ' + brandName));
  } catch (error) {
    console.error(error);
    if (!response.headersSent) response.writeHead(500);
    response.end();
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`${brandName} disponible en http://127.0.0.1:${port}/`);
});
