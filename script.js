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

// ================= STAGE 3: OUR MUSIC ROOM =================
const SONGS_KEY = 'pawradise-songs';
let showOnlyFavs = false;
let editingId = null;
let selectedId = null;

// Only real Spotify / YouTube https links are accepted.
// Returns { url, embed, type } or null.
function readLink(text) {
  let url;
  try { url = new URL(text.trim()); } catch (error) { return null; }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  const host = url.hostname.replace(/^(www|m)\./, '');
  const parts = url.pathname.split('/').filter(Boolean);
  const link = { url: url.href, embed: '', type: '' };

  if (host === 'open.spotify.com') {
    if (/^intl-/.test(parts[0])) parts.shift();
    const [kind, id] = parts;
    if (!/^(track|album|playlist|artist|episode|show)$/.test(kind) || !/^[A-Za-z0-9]+$/.test(id || '')) return null;
    link.embed = 'https://open.spotify.com/embed/' + kind + '/' + id;
    link.type = 'spotify';
  } else if (host === 'spotify.link') {
    if (!parts.length) return null;          // short link: opens, but no embed
  } else if (['youtube.com', 'music.youtube.com', 'youtu.be'].includes(host)) {
    let id = '';
    if (host === 'youtu.be') id = parts[0];
    else if (parts[0] === 'watch') id = url.searchParams.get('v');
    else if (['shorts', 'embed', 'live'].includes(parts[0])) id = parts[1];
    if (/^[A-Za-z0-9_-]{11}$/.test(id || '')) {
      link.embed = 'https://www.youtube-nocookie.com/embed/' + id;
      link.type = 'youtube';
    } else if (!(parts[0] === 'playlist' && url.searchParams.get('list'))) {
      return null;
    }
  } else {
    return null;
  }
  return link;
}

// ---------- Saving and loading (swap these for Firebase later) ----------
function loadSongs() {
  try {
    const saved = JSON.parse(localStorage.getItem(SONGS_KEY));
    return saved.filter(song =>
      song && typeof song.id === 'string' && typeof song.title === 'string' &&
      typeof song.url === 'string' && readLink(song.url));
  } catch (error) { return []; }
}
function saveSongs(message) {
  try {
    localStorage.setItem(SONGS_KEY, JSON.stringify(songs));
    $('musicStatus').textContent = message;
  } catch (error) {
    $('musicStatus').textContent = 'This browser would not save. The change will be lost on refresh.';
  }
}
let songs = loadSongs();

// ---------- Showing the cards ----------
// textContent (never innerHTML) keeps typed text from running as code
function make(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function renderSongs() {
  const list = $('songList');
  list.textContent = '';
  const visible = songs.filter(song => !showOnlyFavs || song.favorite);
  visible.forEach(song => {
    const card = make('li', '', 'song' + (song.id === selectedId ? ' selected' : ''));
    card.append(make('h3', '🎵 ' + song.title),
                make('p', song.artist || 'Unknown artist', 'artist'));
    if (song.note) card.append(make('p', song.note, 'dedication'));

    const button = (label, action, spoken) => {
      const b = make('button', label);
      b.type = 'button';
      b.setAttribute('aria-label', spoken + ' ' + song.title);
      b.addEventListener('click', action);
      card.append(b);
      return b;
    };
    button('▶ Select', () => selectSong(song), 'Select');
    button(song.favorite ? '♥ Favorite' : '♡ Favorite', () => {
      song.favorite = !song.favorite;
      saveSongs(song.favorite ? 'Added to favorites ♥' : 'Removed from favorites');
      renderSongs();
    }, 'Favorite').setAttribute('aria-pressed', String(!!song.favorite));
    button('✎ Edit', () => editSong(song), 'Edit');
    button('🗑 Delete', () => deleteSong(song), 'Delete');
    list.append(card);
  });
  $('emptyText').textContent = visible.length ? ''
    : showOnlyFavs ? 'No favorites yet. Tap ♡ on a song you love.'
                   : 'No songs yet. Add the first one above. ♡';
  $('showAll').setAttribute('aria-pressed', String(!showOnlyFavs));
  $('showFavs').setAttribute('aria-pressed', String(showOnlyFavs));
}

// ---------- Selecting a song (nothing autoplays) ----------
function stopPlayer() {
  selectedId = null;
  $('embed').textContent = '';              // removing the player stops the sound
  $('player').hidden = true;
  $('musicScene').classList.remove('playing');
}
function selectSong(song) {
  stopPlayer();
  selectedId = song.id;
  const link = readLink(song.url);
  $('playerTitle').textContent = song.title + (song.artist ? ' · ' + song.artist : '');
  $('playerLink').href = link.url;
  if (link.embed) {
    const frame = document.createElement('iframe');
    frame.src = link.embed;
    frame.title = 'Player for ' + song.title;
    frame.className = link.type;
    if (link.type === 'spotify') frame.height = 152;
    frame.allow = 'encrypted-media; fullscreen; picture-in-picture';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    $('embed').append(frame);
  }
  $('player').hidden = false;
  $('musicScene').classList.add('playing');
  renderSongs();
  $('musicScene').scrollIntoView({ block: 'start' });
}

// ---------- Add, edit, delete ----------
function resetForm() {
  editingId = null;
  $('songForm').reset();
  $('songError').textContent = '';
  $('formHeading').textContent = 'Add a song';
  $('saveSong').textContent = 'Save song';
  $('cancelEdit').hidden = true;
}
function editSong(song) {
  resetForm();
  editingId = song.id;
  $('songTitle').value = song.title;
  $('songArtist').value = song.artist || '';
  $('songUrl').value = song.url;
  $('songNote').value = song.note || '';
  $('formHeading').textContent = 'Edit song';
  $('saveSong').textContent = 'Save changes';
  $('cancelEdit').hidden = false;
  $('songTitle').focus();
}
function deleteSong(song) {
  if (!confirm('Delete "' + song.title + '" from our collection?')) return;
  songs = songs.filter(item => item.id !== song.id);
  if (song.id === selectedId) stopPlayer();
  if (song.id === editingId) resetForm();
  saveSongs('Song deleted.');
  renderSongs();
}

$('songForm').addEventListener('submit', event => {
  event.preventDefault();
  const title = $('songTitle').value.trim();
  const link = readLink($('songUrl').value);
  if (!title) return void ($('songError').textContent = 'Please add a song title.');
  if (!link) return void ($('songError').textContent =
    'Please paste a full Spotify or YouTube link that starts with https://');

  const details = { title, url: link.url,
                    artist: $('songArtist').value.trim(),
                    note: $('songNote').value.trim() };
  const existing = songs.find(song => song.id === editingId);
  if (existing) {
    Object.assign(existing, details);
    if (existing.id === selectedId) stopPlayer();
  } else {
    songs.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2),
                    favorite: false, ...details });
  }
  showOnlyFavs = false;                    // so the saved song is visible
  resetForm();
  saveSongs('Saved to our collection ♡');
  renderSongs();
});

$('cancelEdit').addEventListener('click', resetForm);
$('showAll').addEventListener('click', () => { showOnlyFavs = false; renderSongs(); });
$('showFavs').addEventListener('click', () => { showOnlyFavs = true; renderSongs(); });
// Leaving the room stops the music
document.querySelector('#music .back').addEventListener('click', () => { stopPlayer(); renderSongs(); });
renderSongs();

// ================= STAGE 4: CAT TIC-TAC-TOE =================
const SCORES_KEY = 'pawradise-scores';
const ICONS = { cat: '🐱', paw: '🐾' };
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],   // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8],   // columns
  [0, 4, 8], [2, 4, 6]               // diagonals
];

// The winning line of three cells, or null
const winningLine = board =>
  LINES.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]) || null;

function loadScores() {
  const scores = { cat: 0, paw: 0, tie: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(SCORES_KEY)) || {};
    Object.keys(scores).forEach(key => {
      if (Number.isInteger(saved[key]) && saved[key] >= 0) scores[key] = saved[key];
    });
  } catch (error) { /* nothing saved, or storage is blocked */ }
  return scores;
}
function saveScores() {
  try { localStorage.setItem(SCORES_KEY, JSON.stringify(scores)); }
  catch (error) { $('hint').textContent = 'This browser would not save the scores.'; }
}

let scores = loadScores();
let board, player, over;
let starter = 'cat';

const cells = Array.from({ length: 9 }, (_, index) => {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = 'cell';
  cell.addEventListener('click', () => play(index));
  $('board').append(cell);
  return cell;
});

function showScores() {
  ['cat', 'paw', 'tie'].forEach(key => { $(key + 'Score').textContent = scores[key]; });
}
function showTurn() {
  $('catCard').classList.toggle('active', !over && player === 'cat');
  $('pawCard').classList.toggle('active', !over && player === 'paw');
}
function labelCell(index) {
  const owner = board[index] ? ICONS[board[index]] : 'empty';
  cells[index].setAttribute('aria-label',
    'Row ' + (Math.floor(index / 3) + 1) + ', column ' + (index % 3 + 1) + ': ' + owner);
  cells[index].setAttribute('aria-disabled', String(over || !!board[index]));
}

function newRound() {
  board = Array(9).fill('');
  player = starter;
  over = false;
  cells.forEach((cell, index) => {
    cell.textContent = '';
    cell.classList.remove('win');
    labelCell(index);
  });
  $('party').textContent = '';
  $('hint').textContent = '';
  $('turn').textContent = ICONS[player] + "'s turn";
  showTurn();
}

function play(index) {
  if (over) return void ($('hint').textContent = 'This round is over. Tap Restart Round to play again.');
  if (board[index]) return void ($('hint').textContent = 'That spot is taken. Pick an empty one. 🐾');
  $('hint').textContent = '';
  board[index] = player;
  const icon = document.createElement('span');
  icon.textContent = ICONS[player];
  cells[index].append(icon);

  const line = winningLine(board);
  if (line) {
    over = true;
    line.forEach(i => cells[i].classList.add('win'));
    scores[player]++;
    $('turn').textContent = player === 'cat' ? 'Meow! You won! 🐱' : 'Paw-some victory! 🐾';
    celebrate();
  } else if (board.every(Boolean)) {
    over = true;
    scores.tie++;
    $('turn').textContent = "It's a tie! You're both adorable. ♡";
  } else {
    player = player === 'cat' ? 'paw' : 'cat';
    $('turn').textContent = ICONS[player] + "'s turn";
  }

  if (over) {
    starter = starter === 'cat' ? 'paw' : 'cat';   // take turns going first
    saveScores();
    showScores();
  }
  board.forEach((_, i) => labelCell(i));
  showTurn();
}

// Floating hearts and stars (skipped if motion is turned off)
function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 18; i++) {
    const piece = document.createElement('span');
    piece.textContent = i % 2 ? '★' : '♥';
    piece.style.left = Math.random() * 92 + '%';
    piece.style.fontSize = 16 + Math.random() * 18 + 'px';
    piece.style.animationDelay = Math.random() * 0.8 + 's';
    $('party').append(piece);
  }
}

$('restart').addEventListener('click', newRound);
$('resetScores').addEventListener('click', () => {
  if (!confirm('Reset all scores to zero?')) return;
  scores = { cat: 0, paw: 0, tie: 0 };
  saveScores();
  showScores();
});
showScores();
newRound();
