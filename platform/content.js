export const streamSource = 'https://c001.e6.mediastreamia.com/d5993090-02c0-4315-80bb-42963fe2195f';

export const banners = [
  ['Cash Out', 'field'],
  ['Mentor IA', 'https://imagedelivery.net/nryTb-R0OMynkGTJ9JP7Sg/1885c942-d6b9-4000-5f8c-f89048dcd900/public'],
  ['Player Pops', 'https://imagedelivery.net/nryTb-R0OMynkGTJ9JP7Sg/3160bdde-b2a9-460b-477f-ada03a2a3600/public'],
];

export const sports = [
  ['⚽', 'Fútbol'], ['🏀', 'Baloncesto'], ['🏒', 'Hockey sobre hielo'],
  ['🎾', 'Tenis'], ['🥊', 'Boxeo'], ['🏉', 'Rugby'], ['🏈', 'Fútbol americano'],
  ['🏓', 'Tenis de mesa'], ['🏐', 'Voleibol'],
];

// Equipos, horarios, cuotas y resultados ficticios.
export const events = [
  ['Fútbol', 'INGLATERRA › Premier League', 'Northbridge', 'Eastford', '13:30', 1.74, 3.50, 4.25, 'Hoy'],
  ['Fútbol', 'ESPAÑA › Primera División', 'Deportivo Sierra', 'Real Costa', '15:00', 2.08, 3.30, 3.70, 'Hoy'],
  ['Fútbol', 'ITALIA › Serie A', 'Riviera FC', 'Atlético Verona', '16:45', 1.91, 3.65, 4.00, 'Mañana'],
  ['Baloncesto', 'ESTADOS UNIDOS › NBA', 'Lake City', 'Metro Stars', '20:00', 1.58, 0, 2.40, 'Hoy'],
  ['Baloncesto', 'ESTADOS UNIDOS › NCAA', 'Central College', 'Western College', '21:30', 1.79, 0, 2.10, 'Mañana'],
  ['Hockey sobre hielo', 'ESTADOS UNIDOS › NHL', 'North Wolves', 'Harbor Ice', '19:30', 2.10, 3.90, 2.65, 'Hoy'],
  ['Tenis', 'INTERNACIONAL › Abierto', 'A. Torres', 'B. Castillo', '12:00', 1.66, 0, 2.25, 'Hoy'],
  ['Boxeo', 'INTERNACIONAL › Peso ligero', 'J. León', 'D. Marín', '22:00', 1.55, 5.50, 2.80, 'Mañana'],
  ['Rugby', 'INTERNACIONAL › Copa', 'North Rugby', 'South Rugby', '13:00', 1.72, 0, 2.30, 'Hoy'],
  ['Fútbol americano', 'ESTADOS UNIDOS › NFL', 'Coastal Sharks', 'West Bears', '21:15', 1.72, 0, 2.15, 'Mañana'],
  ['Tenis de mesa', 'EUROPA › Liga Pro', 'A. Moreno', 'L. Vidal', '11:45', 1.94, 0, 1.86, 'Hoy'],
  ['Voleibol', 'INTERNACIONAL › Primera División', 'Blue Waves', 'Orange Club', '19:00', 1.72, 0, 2.20, 'Hoy'],
];

export const leagues = [
  'Estados Unidos - NBA', 'Estados Unidos - NHL', 'Estados Unidos - NFL', 'Estados Unidos - NCAA',
];

export const vendors = ['Amatic', 'Aristocrat', 'Bomba', 'EGT', 'EG EGT Table', 'Merkur', 'NetEnt',
  'Novomatic', 'NO Novomatic Table', 'Pragmatic', 'Racing', 'Wazdan'];

export const games = [
  ['Estrellas del Este', 'Amatic'], ['Órbita Dorada', 'Aristocrat'],
  ['Isla Fortuna', 'Bomba'], ['Gran Cordillera', 'EGT'],
  ['Mesa Esmeralda', 'EG EGT Table'], ['Camino del Sol', 'Merkur'],
  ['Luces del Puerto', 'NetEnt'], ['Piedras de Ámbar', 'Novomatic'],
  ['Mesa Nocturna', 'NO Novomatic Table'], ['Costa de Oro', 'Pragmatic'],
  ['Circuito del Norte', 'Racing'], ['Islas Gemelas', 'Wazdan'],
  ['Bosque de Titanio', 'Amatic'], ['Oasis Carmesí', 'Pragmatic'],
  ['Horizonte Azul', 'Racing'], ['Cuenta regresiva', 'EGT'],
  ['Puente de Plata', 'Novomatic'], ['Faro del Este', 'NetEnt'],
];

export const providerNotes = {
  'casino-vig': 'Mesas en vivo del proveedor.',
  'pragmatic-casino': 'Lobby y mesas en vivo del proveedor.',
  poker: 'Lobby y mesas de póker.',
  'holi-bet': 'Vestíbulo del proveedor Holi BET.',
  'bingo-maya': 'Sala de bingo del proveedor.',
  quiniela: 'Calendario y pronósticos de la quiniela.',
  'liga-kiniela': 'Partidos y pronósticos de la liga.',
  props: 'Mercados por jugador y estadística.',
  'player-pops': 'Catálogo de mercados por jugador.',
  'inplay-sgp': 'Combinaciones del mismo partido en directo.',
  'rancing-horses': 'Carreras de caballos virtuales.',
  aviatrix: 'Sala del proveedor Aviatrix.',
};

export const reports = {
  transacciones: {
    title: 'User Transactions', date: false, filters: [],
    columns: ['Fecha', 'Referencia', 'Descripción', 'Crédito', 'Débito', 'Saldo'],
    rows: [],
  },
  'tickets-parlay': {
    title: 'Parlay Reports', date: true, filters: [],
    columns: ['Ticket', 'Fecha', 'Monto', 'Ganancia', 'Estado'],
    rows: [],
  },
};
