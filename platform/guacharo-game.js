const names = ['Carnero','Toro','Ciempiés','Alacrán','León','Rana','Perico','Ratón','Águila','Tigre',
  'Gato','Caballo','Mono','Paloma','Zorro','Oso','Pavo','Burro','Chivo','Cochino',
  'Gallo','Camello','Cebra','Iguana','Gallina','Vaca','Perro','Zamuro','Elefante','Caimán',
  'Lapa','Ardilla','Pescado','Venado','Jirafa','Culebra','Tortuga','Búfalo','Lechuza','Avispa',
  'Canguro','Tucán','Mariposa','Chigüire','Garza','Puma','Pavo Real','Puercoespín','Pereza','Canario',
  'Pelícano','Pulpo','Caracol','Grillo','Oso Hormiguero','Tiburón','Pato','Hormiga','Pantera','Camaleón',
  'Panda','Cachicamo','Cangrejo','Gavilán','Araña','Lobo','Avestruz','Jaguar','Conejo','Bisonte',
  'Guacamaya','Gorila','Hipopótamo','Turpial','Guácharo'];

export const guacharoAnimals = [['0', 'Delfín'], ['00', 'Ballena'],
  ...names.map((name, index) => [String(index + 1).padStart(2, '0'), name])];
export const guacharoHours = Array.from({ length: 12 }, (_, index) => String(index + 8).padStart(2, '0') + ':00');
const extraNames = ['Rinoceronte','Pingüino','Antílope','Calamar','Murciélago','Cuervo','Cucaracha','Búho','Camarón','Hámster','Buey','Cabra',
  'Erizo de Mar','Anguila','Hurón','Morrocoy','Cisne','Gaviota','Paujil','Escarabajo','Caballito de Mar','Loro','Cocodrilo','Guacharito'];
const millionaireAnimals = [...guacharoAnimals, ...extraNames.map((name, index) => [String(index + 76), name])];
const millionaireHours = guacharoHours.map(hour => hour.slice(0, 2) + ':30');

export const guacharoGames = new Map([
  ['guacharo-activo', { name: 'Guácharo Activo', folder: 'guacharo', animals: guacharoAnimals, hours: guacharoHours,
    rules: 'Apuesta a un animal específico, paga 60 x 1 y Aciertos con el Guácharo paga 120 x 1' }],
  ['el-guacharito-millonario', { name: 'El Guacharito Millonario', folder: 'guacharito', animals: millionaireAnimals,
    hours: millionaireHours, rules: 'Apuesta a un número específico, paga 70x1 y 150x1 con el Guacharito' }],
  ['loto-chaima', { name: 'Loto Chaima', folder: 'chaima', animals: guacharoAnimals.slice(0, 57), hours: guacharoHours,
    rules: 'Apuesta a un animal específico, paga 40 x 1' }],
  ['panda-plus', { name: 'Panda Plus', folder: 'panda', hours: millionaireHours.slice(1),
    animals: guacharoAnimals.map(([code, name]) => [code, ({ 30: 'Cocodrilo', 71: 'Guacamayo', 75: 'Búho' })[code] ?? name]),
    rules: 'Apuesta a un número específico, paga 60x1 y 120x1 con el Panda #61' }],
  ['tripleta-la-granjita', { name: 'Tripleta La Granjita', folder: 'tripleta',
    animals: guacharoAnimals.slice(0, 38), hours: [], pickCount: 3,
    rules: 'Gana acertando 3 animales en los siguientes 11 sorteos, paga 50 x 1' }],
]);
const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' });

export function guacharoOpen(game, date, hour, now = Date.now()) {
  const today = dateFormat.format(now);
  return date === today && game.hours.includes(hour) && Date.parse(date + 'T' + hour + ':00-04:00') > now;
}

export function guacharoDay() {
  return dateFormat.format(new Date());
}

export function lotteryPlayCount(game, animals, hours) {
  return game.pickCount ? Number(animals === game.pickCount) : animals * hours;
}
