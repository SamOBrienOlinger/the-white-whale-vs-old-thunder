import { ROLE_COPY } from './role-copy.js';

export const DIFFICULTIES = Object.freeze({
  novice: { size: 7, attempts: 7, hits: 2 },
  classic: { size: 7, attempts: 5, hits: 2 },
  expert: { size: 7, attempts: 4, hits: 3 },
  legendary: { size: 9, attempts: 4, hits: 3 }
});
export const DAYS = [
  { title: 'Day one · The open sea', weather: 'Clear skies' },
  { title: 'Day two · The gathering storm', weather: 'Rising wind' },
  { title: 'Day three · The final chase', weather: 'Heavy seas' }
];
export function newChase(level, role, day, random = Math.random) {
  const rules = DIFFICULTIES[level];
  if (!rules || !['moby','ahab'].includes(role) || !DAYS[day]) throw Error('Invalid chase');
  const horizontal = random() < .5, fixed = Math.floor(random()*rules.size),
    start = Math.floor(random()*(rules.size-4));
  const target = Array.from({length:5}, (_, i) => horizontal ? fixed*rules.size+start+i : (start+i)*rules.size+fixed);
  return { level, role, day, rules, target, attempts: [], hits: [], clues: [], abilityUsed: false, status: 'playing' };
}
export function coord(i,size) { return String.fromCharCode(65+Math.floor(i/size))+(i%size+1); }
export function hint(game,i) {
  const n=game.rules.size, r=Math.floor(i/n), c=i%n;
  const nearest=game.target.map(x=>({dr:Math.floor(x/n)-r,dc:x%n-c})).sort((a,b)=>Math.abs(a.dr)+Math.abs(a.dc)-Math.abs(b.dr)-Math.abs(b.dc))[0];
  const distance=Math.abs(nearest.dr)+Math.abs(nearest.dc);
  const direction=[nearest.dr<0?'north':nearest.dr>0?'south':'',nearest.dc<0?'west':nearest.dc>0?'east':''].filter(Boolean).join('-') || 'here';
  return {direction,distance,proximity:distance<=1?'very close':distance<=3?'nearby':'distant'};
}
export function strike(game,i) {
  if(game.status!=='playing'||!Number.isInteger(i)||i<0||i>=game.rules.size**2||game.attempts.includes(i)) return false;
  const hit=game.target.includes(i); game.attempts.push(i);
  if(hit) game.hits.push(i);
  const copy = ROLE_COPY[game.role];
  let text = copy.hitDetail;
  if (!hit) {
    const { proximity, direction } = hint(game, i);
    text = copy.missDetail + ' ' + copy.targetTitle + ' is ' + proximity + ' · ' + direction + '.';
  }
  game.clues.push({ i, hit, text });
  if(game.hits.length>=game.rules.hits)game.status='won';
  else if(game.attempts.length>=game.rules.attempts)game.status='lost';
  return true;
}
export function ability(game) {
  if(game.status!=='playing'||game.abilityUsed)return null;
  game.abilityUsed=true;
  const n=game.rules.size;
  if(game.role==='moby'){
    const rows=[...new Set(game.target.map(i=>Math.floor(i/n)))];
    return 'Echo-location: the Pequod occupies '+(rows.length===1?'one row.':'several rows.');
  }
  const centreRow=Math.floor(game.target[2]/n);
  const region=centreRow<Math.floor(n/3)?'northern':centreRow>=Math.ceil(n*2/3)?'southern':'central';
  return 'Lookout: the centre of the whale lies in the '+region+' band of the chart.';
}
export function campaignResult(days) { return { wins:days.filter(d=>d.status==='won').length, strikes:days.reduce((a,d)=>a+d.hits.length,0), attempts:days.reduce((a,d)=>a+d.attempts.length,0) }; }
