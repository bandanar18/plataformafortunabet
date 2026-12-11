export const horseViews = [
  ['hipismo-apuestas', 'Mis Apuestas'],
  ['hipismo-retrospectos', 'Retrospectos'],
  ['hipismo-reglas', 'Reglas de Apuestas'],
  ['hipismo-internacional', 'Hipismo Internacional'],
  ['nacionales-5y6', 'Marcas y Puestos'],
  ['polla-hipica', 'Polla Hípica'],
  ['polla-especial', 'Polla Hípica Especial'],
  ['hipismo-remates', 'Remates'],
];

const laurel = [
  ['Sphinx', 'Rowland Madeline', 'Delgado Jorge', '4'],
  ['Cecilton', 'Rodriguez Ronaldo', 'Nazario Peter', '23'],
  ['Diamond Boy Blue', 'Sanchez Magglio', 'Eubanks Daniel G', '10'],
  ['Preasuresaprivlege', 'Hernandez Julio A', 'Simoff Andrew L', '6/5'],
  ['His Friesan Fire', 'Briceno Leandro M', 'Salzman Jr John E', '6'],
  ['Camerlengo', 'Batista Jose A', 'Pecoraro Anthony', '9'],
  ['Lovhoudini', 'Rosario Emanuel', 'Bailon Nesvil Hernan', '22'],
  ['Diminuto Burrito', 'Burnham Matilda', 'Murphy Joseph M', '23'],
  ['Bringbackthemagic'],
  ['Jared s Play', 'Mena Raul E', 'Worsley John E', '9/2'],
];
const exampleNames = ['Viento del Sur', 'Paso Dorado', 'Luna Nueva', 'Brío Real', 'Mirador', 'Rey del Valle',
  'Luz de Plata', 'Azul Marino', 'Cumbre Alta', 'Bandera Real', 'Amanecer', 'Rumbo Norte'];

function track(id, name, start, interval, count) {
  return { id, name, start, interval, count };
}

export const internationalTracks = [
  track('laurel', 'Laurel Park', 780, 29, 15),
  track('gulfstream', 'Gulfstream Park', 800, 29, 12),
  track('tampa', 'Tampa Bay Downs', 815, 29, 10),
  track('belmont', 'Belmont at the Big A', 820, 31, 10),
  track('woodbine', 'Woodbine', 845, 28, 10),
];
export const nationalTracks = [track('rinconada', 'La Rinconada', 780, 30, 10), track('valencia', 'Valencia', 810, 30, 9)];
export const horseTracks = [...internationalTracks, ...nationalTracks];
export const horseMarkets = {
  WIN: { positions: 1, unit: 10 },
  PLACE: { positions: 1, unit: 10 },
  SHOW: { positions: 1, unit: 10 },
  EXACTA: { positions: 2, unit: 10 },
  TRIFECTA: { positions: 3, unit: 10 },
  SUPERFECTA: { positions: 4, unit: 10 },
  POLLA: { positions: 6, unit: 10, multiRace: true },
  'POLLA ESPECIAL': { positions: 6, unit: 20, multiRace: true },
};

export function horseRace(trackId, race) {
  const meeting = horseTracks.find(item => item.id === trackId);
  if (!meeting || !Number.isInteger(race) || race < 1 || race > meeting.count) return null;
  const seed = horseTracks.indexOf(meeting) + race;
  const rows = trackId === 'laurel' && race === 1 ? laurel : exampleNames.slice(0, 7 + seed % 4)
    .map((_, index) => [exampleNames[(seed + index) % exampleNames.length], 'J. de prueba', 'Establo de prueba', String(2 + (seed + index * 3) % 17)]);
  return {
    meeting, number: race, time: meeting.start + (race - 1) * meeting.interval,
    runners: rows.map(([name, jockey, trainer, odds], index) => ({ number: index + 1, name, jockey, trainer, odds, scratched: !odds })),
  };
}

export function horseTime(minutes) {
  const hour = Math.floor(minutes / 60);
  return `${String(hour % 12 || 12).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}:00 ${hour >= 12 ? 'PM' : 'AM'}`;
}

export function horseCombinations(positions, multiRace = false) {
  if (multiRace) return positions.reduce((count, column) => count * column.length, 1);
  return orderedCombinations(positions, new Set());
}

function orderedCombinations(positions, used) {
  if (!positions.length) return 1;
  const [first, ...rest] = positions;
  let count = 0;
  for (const number of first) {
    if (used.has(number)) continue;
    used.add(number);
    count += orderedCombinations(rest, used);
    used.delete(number);
  }
  return count;
}
