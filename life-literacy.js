const proceeds = document.querySelector('#proceeds');
const total = document.querySelector('#total');
const shares = document.querySelectorAll('#ledger [data-divisor]');
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function showShares() {
  const value = proceeds.valueAsNumber;
  total.value = '$' + value.toLocaleString('en-US');
  proceeds.setAttribute('aria-valuetext', total.value);
  for (const share of shares) {
    share.value = dollars.format(value / Number(share.dataset.divisor));
  }
}

proceeds.disabled = false;
proceeds.addEventListener('input', showShares);
showShares();

// Illustrative intervals in seconds. No recording or microphone is used.
const patterns = [[0, .45, .90, 1.05, 1.20], [0, .30, .60, .90, 1.20]];
const buttons = document.querySelectorAll('.pattern button');
let audio;
let playing;
let timers = [];

function stopExample() {
  for (const timer of timers) clearTimeout(timer);
  timers = [];
  if (playing) {
    playing.disconnect();
    playing = null;
  }
  document.querySelectorAll('.playing, .beats .active').forEach(el => el.classList.remove('playing', 'active'));
}

function showVisualHint() {
  document.querySelector('#demo-note').textContent = 'Sound is unavailable. Follow the spacing between the five dots in each row.';
}

function playExample(button, times) {
  stopExample();
  button.classList.add('playing');
  const marks = button.parentElement.querySelectorAll('.beats i');
  times.forEach((offset, index) => {
    timers.push(setTimeout(() => marks[index].classList.add('active'), (offset + .03) * 1000));
  });
  timers.push(setTimeout(stopExample, (times.at(-1) + .4) * 1000));

  // The visual rhythm also works on devices without an audio output.
  if (!window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    audio.resume().catch(showVisualHint);
    playing = audio.createGain();
    playing.connect(audio.destination);
    const start = audio.currentTime + .03;
    for (const offset of times) {
      const t = start + offset;
      const click = audio.createOscillator();
      const envelope = audio.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(1400, t);
      click.frequency.exponentialRampToValueAtTime(400, t + .018);
      envelope.gain.setValueAtTime(.17, t);
      envelope.gain.exponentialRampToValueAtTime(.0001, t + .025);
      click.connect(envelope).connect(playing);
      click.start(t);
      click.stop(t + .03);
    }
  } catch {
    showVisualHint();
  }
}

if (!window.AudioContext) showVisualHint();
buttons.forEach((button, index) => {
  button.disabled = false;
  button.addEventListener('click', () => playExample(button, patterns[index]));
});
window.addEventListener('pagehide', stopExample);
