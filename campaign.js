import { ROLE_COPY } from './role-copy.js';
import { DIFFICULTIES, DAYS, newChase, coord, strike, hint, ability, campaignResult } from './campaign-core.js';

import { createChaseEffects } from './chase-effects.js';

const effects = createChaseEffects(document.querySelector('.chase-stage'));
const $ = id => document.getElementById(id);
const form = $('start');
const soundButton = $('sound');
const recordKey = 'white-whale-campaign-records';
const bearings = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const itinerary = document.querySelectorAll('.voyage li');
let game, soundContext, soundSource;
let completed = [];

function showRules() {
  const { size, attempts, hits } = DIFFICULTIES[form.elements.level.value];
  $('rules').innerHTML = `${size} × ${size} chart <b>·</b> ${attempts} chances <b>·</b> ${hits} hits to win`;
}

function readRecords() {
  try {
    return JSON.parse(localStorage.getItem(recordKey)) || {};
  } catch {
    return {};
  }
}

function showRecords() {
  const records = readRecords();
  $('records').replaceChildren();
  for (const [side, { name }] of Object.entries(ROLE_COPY)) {
    for (const level of Object.keys(DIFFICULTIES)) {
      const best = records[side + ':' + level];
      if (!best) continue;
      const entry = document.createElement('p');
      const heading = document.createElement('strong');
      heading.textContent = name + ' · ' + level;
      entry.append(heading, `${best.wins}/3 days won · ${best.attempts} attempts`);
      $('records').append(entry);
    }
  }
  if (!$('records').childElementCount) {
    $('records').textContent = 'Finish your first three-day campaign to enter a record.';
  }
}

function updateWeather() {
  const wins = completed.filter(d => d.status === 'won').length;
  $('weather').textContent = DAYS[game.day].weather + ' · ' + wins + (wins === 1 ? ' day won' : ' days won');
}

function startDay(day) {
  const { side, level } = form.elements;
  game = newChase(level.value, side.value, day);
  $('setup').hidden = true;
  $('play').hidden = false;
  effects.start(game.role, day);
  $('result').hidden = true;
  $('power').hidden = false;
  $('next').hidden = false;
  $('day').textContent = DAYS[day].title;
  updateWeather();
  $('needle').classList.remove('pointing');
  const role = ROLE_COPY[game.role];
  $('station').textContent = role.heading;
  $('log-title').textContent = role.logTitle;
  $('sailing-as').textContent = role.name + ' · ' + game.level;
  itinerary.forEach((entry, index) => {
    if (day === index) entry.setAttribute('aria-current', 'step');
    else entry.removeAttribute('aria-current');
  });
  $('ability').textContent = game.role === 'moby' ? 'Use echo-location' : 'Call the lookout';
  $('ability-note').textContent = 'One special clue per day.';
  $('status').textContent = 'Pick a square to ' + role.action + '.';
  $('log').parentElement.open = false;
  render();
  chartFrame.scrollLeft = 0;
  updateChartHint();
  $('day').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

const chartFrame = $('chart').parentElement;
const chartHint = $('chart-hint');
function updateChartHint() {
  chartHint.hidden = chartFrame.scrollWidth <= chartFrame.clientWidth + 1;
}
new ResizeObserver(updateChartHint).observe(chartFrame);

function render({ focusIndex, revealTarget = false, keyboard = false } = {}) {
  const { rules, hits, attempts, target, status, clues } = game;
  const copy = ROLE_COPY[game.role];
  const remaining = rules.attempts - attempts.length;
  $('stats').textContent = `${hits.length}/${rules.hits} strikes · ${remaining} ${remaining === 1 ? 'chance' : 'chances'} left`;
  $('ability').disabled = game.abilityUsed || status !== 'playing';
  const grid = $('chart');
  grid.style.setProperty('--size', rules.size);
  grid.replaceChildren();
  for (let i = 0; i < rules.size ** 2; i++) {
    const btn = document.createElement('button');
    const hit = hits.includes(i);
    const tried = attempts.includes(i);
    const revealed = revealTarget && target.includes(i);
    btn.textContent = coord(i, rules.size);
    btn.disabled = tried || status !== 'playing';
    if (hit) btn.dataset.hit = '';
    else if (tried) btn.dataset.miss = '';
    if (revealed) btn.dataset.target = '';
    if (tried) btn.setAttribute('aria-description', hit ? copy.hitDetail : copy.missDetail);
    btn.setAttribute('aria-label', btn.textContent + (hit ? ', hit' : tried ? ', miss' : revealed ? ', target' : ''));
    grid.append(btn);
  }

  $('log').replaceChildren(...clues.map(clue => {
    const li = document.createElement('li');
    li.textContent = coord(clue.i, rules.size) + ' — ' + clue.text;
    return li;
  }));
  if (!clues.length) {
    const empty = document.createElement('li');
    empty.textContent = game.role === 'moby' ? 'No charges yet.' : 'No harpoons cast yet.';
    $('log').append(empty);
  }
  if (focusIndex !== undefined && status === 'playing') {
    const buttons = [...grid.children];
    const next = buttons.slice(focusIndex + 1).find(b => !b.disabled) || buttons.find(b => !b.disabled);
    // Keep an edge tap in view on a horizontally scrolled Legendary chart.
    next?.focus({ preventScroll: !keyboard });
  }
}

function finishDay() {
  render({ revealTarget: true });
  completed.push(game);
  updateWeather();
  $('power').hidden = true;
  $('result').hidden = false;
  $('result-title').textContent = game.status === 'won' ? 'Chase won' : 'Chase lost';
  $('result-copy').textContent = ROLE_COPY[game.role].targetTitle + ' occupied ' + game.target.map(i => coord(i, game.rules.size)).join(', ') + '.';
  if (game.day === DAYS.length - 1) {
    const { wins } = campaignResult(completed);
    const whaleWins = (game.role === 'moby') === (wins >= 2);
    $('result-copy').textContent += ' ' + (whaleWins ? 'Moby Dick' : 'Captain Ahab') + ' wins the campaign.';
  }
  $('next').textContent = game.day === DAYS.length - 1 ? 'Finish campaign' : 'Continue to day ' + (game.day + 2);
  $('result-title').focus();
}

function finishCampaign() {
  const result = campaignResult(completed);
  const records = readRecords();
  const key = game.role + ':' + game.level;
  const best = records[key];
  if (!best || result.wins > best.wins || (result.wins === best.wins && result.attempts < best.attempts)) {
    records[key] = result;
    try {
      localStorage.setItem(recordKey, JSON.stringify(records));
    } catch { /* The campaign can still be played without local storage. */ }
  }
  $('result-title').textContent = result.wins >= 2 ? 'Campaign won' : 'Campaign complete';
  $('result-copy').textContent = `${result.wins} of 3 days won · ${result.strikes} strikes · ${result.attempts} attempts.`;
  $('next').hidden = true;
  $('result-title').focus();
}

form.addEventListener('change', showRules);
form.addEventListener('submit', event => {
  event.preventDefault();
  completed = [];
  startDay(0);
});
$('help').addEventListener('click', () => $('guide').showModal());
$('show-records').addEventListener('click', () => $('logbook').showModal());
$('chart').addEventListener('click', event => {
  const i = [...event.currentTarget.children].indexOf(event.target);
  if (!strike(game, i)) return;
  const clue = game.clues.at(-1);
  const coordinate = coord(i, game.rules.size);
  $('status').textContent = coordinate + ' · ' + (clue.hit ? 'Hit' : 'Miss') + ' — ' + clue.text;
  $('needle').classList.toggle('pointing', !clue.hit);
  if (!clue.hit) {
    const direction = hint(game, i).direction;
    $('needle').style.transform = 'rotate(' + bearings.indexOf(direction) * 45 + 'deg)';
  }
  render({ focusIndex: i, keyboard: event.detail === 0 });
  const finished = game.status !== 'playing';
  effects.play($('chart').children[i], {
    coordinate,
    hit: clue.hit,
    status: game.status,
    day: game.day,
    damage: game.hits.length / game.rules.hits,
    campaignWon: finished && campaignResult([...completed, game]).wins >= 2
  }, finished ? finishDay : null);
});
$('chart').addEventListener('keydown', event => {
  const buttons = [...$('chart').children];
  const i = buttons.indexOf(document.activeElement);
  if (i < 0) return;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -game.rules.size, ArrowDown: game.rules.size }[event.key];
  if (!step) return;
  event.preventDefault();
  for (let j = i + step; j >= 0 && j < buttons.length; j += step) {
    if (!buttons[j].disabled) {
      buttons[j].focus();
      break;
    }
  }
});
$('ability').addEventListener('click', () => {
  const clue = ability(game);
  if (!clue) return;
  $('ability-note').textContent = clue;
  $('ability').disabled = true;
});
$('next').addEventListener('click', () => {
  if (game.day < DAYS.length - 1) startDay(game.day + 1);
  else finishCampaign();
});
$('restart').addEventListener('click', () => {
  effects.stop();
  $('play').hidden = true;
  $('setup').hidden = false;
  showRecords();
  form.querySelector('[name="side"]:checked').focus({ preventScroll: true });
  window.scrollTo(0, 0);
});

// The looping wind is generated only when the player switches it on.
soundButton.addEventListener('click', async () => {
  soundButton.disabled = true;
  try {
    if (soundContext) {
      await soundContext.close();
      soundContext = soundSource = null;
      soundButton.setAttribute('aria-pressed', 'false');
      soundButton.title = 'Play sea ambience';
      return;
    }
    soundContext = new (window.AudioContext || window.webkitAudioContext)();
    const length = soundContext.sampleRate * 3;
    const buffer = soundContext.createBuffer(1, length, soundContext.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      last = (last + .02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3;
    }
    soundSource = soundContext.createBufferSource();
    soundSource.buffer = buffer;
    soundSource.loop = true;
    const filter = soundContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;
    const gain = soundContext.createGain();
    gain.gain.value = .18;
    soundSource.connect(filter).connect(gain).connect(soundContext.destination);
    await soundContext.resume();
    soundSource.start();
    soundButton.setAttribute('aria-pressed', 'true');
    soundButton.title = 'Stop sea ambience';
  } catch {
    if (soundContext) await soundContext.close().catch(() => {});
    soundContext = soundSource = null;
    soundButton.title = soundButton.textContent = 'Ambience unavailable';
    soundButton.setAttribute('aria-label', soundButton.title);
    soundButton.setAttribute('aria-pressed', 'false');
  } finally {
    soundButton.disabled = false;
  }
});

const previewRole = new URLSearchParams(location.search).get('role');
if (Object.hasOwn(ROLE_COPY, previewRole)) form.elements.side.value = previewRole;
showRules();
showRecords();
