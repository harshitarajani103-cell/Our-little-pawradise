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
