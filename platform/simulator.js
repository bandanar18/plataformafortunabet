export const simulatorPicks = [
  { eventId: 'mvp:1', event: 'Atlético Demo vs Deportivo Muestra', label: 'Local', line: 120, price: 2.2 },
  { eventId: 'mvp:2', event: 'Unión Demo vs Sporting Muestra', label: 'Local', line: -125, price: 1.8 },
].map(pick => ({ ...pick, market: 'moneyline', side: 'home', threshold: null, day: '2000-01-01' }));
