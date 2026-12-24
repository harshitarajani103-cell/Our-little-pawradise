// ---------- Moving between screens ----------
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(screen => {
    screen.hidden = screen.id !== id;
  });
  window.scrollTo(0, 0);
  // Move keyboard focus to the new room's heading
  const heading = document.querySelector('#' + id + ' h2');
  if (heading) heading.focus({ preventScroll: true });
}

// Anything with data-target="..." opens that screen
document.querySelectorAll('[data-target]').forEach(item => {
  item.addEventListener('click', () => showScreen(item.dataset.target));
  // SVG objects need Enter/Space added by hand (real buttons already work)
  if (item.tagName.toLowerCase() === 'g') {
    item.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        showScreen(item.dataset.target);
      }
    });
  }
});

// ---------- Stars and fairy lights ----------
function addCircle(parent, x, y, r, className) {
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('cx', x);
  circle.setAttribute('cy', y);
  circle.setAttribute('r', r);
  circle.setAttribute('class', className);
  circle.style.animationDelay = (-Math.random() * 4) + 's';
  document.getElementById(parent).appendChild(circle);
}

for (let i = 0; i < 35; i++) {
  addCircle('stars', 265 + Math.random() * 270, 85 + Math.random() * 210,
            0.8 + Math.random() * 1.4, 'star');
}

[[40,42],[95,50],[150,42],[250,18],[300,11],[350,18],[450,38],[500,45],
 [550,38],[650,18],[700,11],[755,17]]
  .forEach(([x, y]) => addCircle('lights', x, y + 3, 5, 'bulb'));

// ---------- The kitten tilts its head now and then ----------
const head = document.querySelector('.head');
setInterval(() => {
  head.classList.add('tilt');
  setTimeout(() => head.classList.remove('tilt'), 1800);
}, 7000);

// ================= STAGE 2: OUR VIRTUAL KITTEN =================
const SAVE_KEY = 'pawradise-kitten';
const $ = id => document.getElementById(id);
const clamp = n => Math.min(100, Math.max(0, n));   // keeps stats 0-100
const pick = list => list[Math.floor(Math.random() * list.length)];

// Letters (any language), numbers, spaces, ' and -
const validName = name =>
  typeof name === 'string' && name.length <= 16 &&
  /^\p{L}[\p{L}\p{M}\p{N} '\-]*$/u.test(name);

// ---------- Saving and loading (swap these for Firebase later) ----------
function loadKitten() {
  const kitten = { name: '', happiness: 70, hunger: 30, energy: 80,
                   asleep: false, updated: Date.now() };
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY)) || {};
    if (validName(saved.name)) kitten.name = saved.name;
    ['happiness', 'hunger', 'energy'].forEach(key => {
      if (Number.isFinite(saved[key])) kitten[key] = clamp(saved[key]);
    });
    if (Number.isFinite(saved.updated)) kitten.updated = saved.updated;
    kitten.asleep = saved.asleep === true;
  } catch (error) { /* no saved data, or storage is blocked */ }
  return kitten;
}
function saveKitten() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(kitten)); }
  catch (error) { /* the game still works, it just is not saved */ }
}

let kitten = loadKitten();
let reactionTimer;

// Stats drift slowly with real time (at most 12 hours' worth, so no guilt)
function passTime() {
  const now = Date.now();
  const hours = Math.min(12, Math.max(0, (now - kitten.updated) / 3600000));
  kitten.hunger = clamp(kitten.hunger + hours * 4);
  kitten.happiness = clamp(kitten.happiness - hours * 3);
  kitten.energy = clamp(kitten.energy + hours * (kitten.asleep ? 25 : -3));
  kitten.updated = now;
}

// ---------- Showing things on screen ----------
function render() {
  $('kittenName').textContent = kitten.name || 'Our Kitten';
  ['happiness', 'hunger', 'energy'].forEach(key => {
    const value = Math.round(kitten[key]);
    $(key).value = value;
    $(key + 'Text').textContent = value;
  });
  $('sleepButton').textContent = kitten.asleep ? '☀️ Wake' : '🌙 Sleep';
}
function animate(action) {
  clearTimeout(reactionTimer);
  const pet = $('pet');
  pet.setAttribute('class', '');
  pet.getBoundingClientRect();            // restarts the animation
  pet.setAttribute('class', action);
  if (action !== 'sleep') {
    reactionTimer = setTimeout(
      () => pet.setAttribute('class', kitten.asleep ? 'sleep' : ''), 2800);
  }
}
const say = text => { $('speech').textContent = text; };

// ---------- The four buttons ----------
const actions = {
  feed() {
    if (kitten.asleep) return say('Shh... I\'m dreaming of snacks. Wake me first. 💤');
    if (kitten.hunger < 10) return say('My tummy is full! Maybe later. 🐾');
    kitten.hunger = clamp(kitten.hunger - 25);
    kitten.happiness = clamp(kitten.happiness + 5);
    animate('feed');
    say(pick(['Nom nom nom! Thank you! 🍲', 'Yummy! You remembered my favourite. 🐟']));
  },
  pet() {
    kitten.happiness = clamp(kitten.happiness + 10);
    if (kitten.asleep) return say('Purr... zzz... that feels nice. 💗');
    animate('pet');
    say(pick(['Purr... I love you both!', 'Meow! I missed you two. 🐾', 'Right behind the ears... purrfect. ♡']));
  },
  play() {
    if (kitten.asleep) return say('Five more minutes... wake me to play. 💤');
    if (kitten.energy < 15) return say('Too sleepy to chase yarn... nap time? 🥱');
    if (kitten.hunger > 85) return say('My tummy is rumbling. Snack first? 🍲');
    kitten.happiness = clamp(kitten.happiness + 15);
    kitten.energy = clamp(kitten.energy - 15);
    kitten.hunger = clamp(kitten.hunger + 10);
    animate('play');
    say(pick(['Can we play a little?', 'Got the yarn! Did you see that? 🧶']));
  },
  sleep() {
    kitten.asleep = !kitten.asleep;
    animate(kitten.asleep ? 'sleep' : '');
    say(kitten.asleep ? 'Goodnight, my favorite humans. 🌙'
                      : '*big stretch* Good morning, humans! ☀️');
  }
};

document.querySelectorAll('[data-action]').forEach(button => {
  button.addEventListener('click', () => {
    passTime();
    actions[button.dataset.action]();
    saveKitten();
    render();
  });
});

// ---------- Naming ----------
$('nameForm').addEventListener('submit', event => {
  event.preventDefault();
  const name = $('nameInput').value.trim().replace(/\s+/g, ' ');
  if (!validName(name)) {
    $('nameError').textContent =
      'Use 1–16 characters, starting with a letter (numbers, spaces, - and \' are fine).';
    return;
  }
  $('nameError').textContent = '';
  $('nameInput').value = '';
  kitten.name = name;
  saveKitten();
  render();
  say(name + '? I love my new name! 💗');
});

// Start up, then refresh the numbers every minute
passTime();
render();
if (kitten.asleep) {
  animate('sleep');
  say('Zzz... 🌙');
}
setInterval(() => { passTime(); saveKitten(); render(); }, 60000);
