export const groups = [
  ['retiros-recargas', 'boton-pago'],
  ['casino-vig', 'pragmatic-casino', 'poker', 'holi-bet', 'bingo-maya'],
  ['quiniela', 'liga-kiniela'],
  ['parlay', 'livebetting', 'props', 'player-pops', 'inplay-sgp'],
  ['hipismo-internacional', 'nacionales-5y6', 'polla-hipica'],
  ['animalitos', 'triples-terminales'],
  ['slot-grecia', 'pragmatic-slot', 'fazi', 'king-midas-slots', 'pragmatic-promos', 'inoutgame', 'endorphina', 'latin-games'],
  ['rancing-dogs', 'rancing-horses'],
  ['aviatrix', 'elbet', 'king-midas-crash'],
  ['marcadores', 'transacciones', 'tickets-parlay'],
  ['stream'],
];

export const originalPaths = {
  'retiros-recargas': '/panelUser/History',
  perfil: '/panelUser/Perfil',
  'detalles-pago': '/panelUser/PaymentDetails',
  mensajes: '/panelUser/Message',
  seguridad: '/panelUser/Security',
  documentos: '/panelUser/Files',
  maquinas: '/SportBooksApp/listgames',
  'slot-grecia': '/SportBooksApp/listgames',
  'pragmatic-slot': '/SportBooksApp/listgames',
  fazi: '/SportBooksApp/listgames',
  'king-midas-slots': '/SportBooksApp/listgames',
  'pragmatic-promos': '/SportBooksApp/listgames',
  inoutgame: '/SportBooksApp/listgames',
  endorphina: '/SportBooksApp/listgames',
  'latin-games': '/SportBooksApp/listgames',
  'rancing-dogs': '/SportBooksApp/listgames',
  elbet: '/SportBooksApp/listgames',
  'king-midas-crash': '/SportBooksApp/listgames',
  marcadores: '/SportBooksApp/ticketsResultsReports',
  transacciones: '/SportBooksApp/userTransactionsReports',
  'tickets-parlay': '/SportBooksApp/ticketsParlayReports',
};

export const appPaths = new Set(['/SportBooksApp/frame', ...Object.values(originalPaths)]);

export function viewLink(id) {
  const path = originalPaths[id] ?? '/SportBooksApp/frame';
  return id === 'parlay' || (originalPaths[id] && path !== '/SportBooksApp/listgames')
    ? path : `${path}?vista=${id}`;
}
