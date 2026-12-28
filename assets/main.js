const lang = document.documentElement.lang;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Hero: what I'm probably doing right now, based on the time in Italy.
const clock = document.querySelector('[data-clock]');
function updateClock() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Rome',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
      .formatToParts(new Date())
      .map(({ type, value }) => [type, value]),
  );
  const hour = Number(parts.hour);
  const weekend = parts.weekday === 'Sat' || parts.weekday === 'Sun';
  let mode = 'rest';
  if (hour >= 21 || hour < 4) mode = 'night';
  else if (!weekend && hour >= 9 && hour < 18) mode = 'work';
  clock.textContent = clock.dataset[mode].replace('{time}', `${parts.hour}:${parts.minute}`);
}
updateClock();
setInterval(updateClock, 15_000);

// Hero: click the other windows to wake up the neighbours.
const building = document.querySelector('[data-building]');
const lights = building.querySelector('[data-lights]');
for (let row = 0; row < 6; row++) {
  for (let column = 0; column < 5; column++) {
    if (row === 1 && column === 3) continue;
    const pane = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    const attributes = { x: 63 + column * 88, y: 104 + row * 104, width: 42, height: 64, opacity: 0 };
    for (const [name, value] of Object.entries(attributes)) pane.setAttribute(name, value);
    pane.style.cursor = 'pointer';
    pane.addEventListener('click', () => {
      pane.setAttribute('opacity', pane.getAttribute('opacity') === '0' ? 1 : 0);
    });
    lights.append(pane);
  }
}

// Duality: the echo mirrors the other dot on both axes.
const arena = document.querySelector('[data-arena]');
const you = arena.querySelector('.you');
const echo = arena.querySelector('.echo');
let lastPointer = -Infinity;
function moveDots(x, y) {
  const { width, height } = arena.getBoundingClientRect();
  you.style.transform = `translate(${x}px, ${y}px)`;
  echo.style.transform = `translate(${width - x}px, ${height - y}px)`;
}
arena.addEventListener('pointermove', (event) => {
  const box = arena.getBoundingClientRect();
  lastPointer = performance.now();
  moveDots(event.clientX - box.left, event.clientY - box.top);
});
if (!reducedMotion) {
  let frame;
  const drift = (now) => {
    if (now - lastPointer > 2500) {
      const { width, height } = arena.getBoundingClientRect();
      moveDots(width * (0.25 + 0.17 * Math.sin(now / 1900)), height * (0.5 + 0.34 * Math.cos(now / 1300)));
    }
    frame = requestAnimationFrame(drift);
  };
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(drift);
  }).observe(arena);
}

// Odds: probability that at least one of n ideas works, at 1% each.
const slider = document.querySelector('#ideas');
const odds = document.querySelector('[data-odds]');
const count = document.querySelector('[data-count]');
function updateOdds() {
  const ideas = Number(slider.value);
  odds.textContent = `${Math.min(99, Math.round((1 - 0.99 ** ideas) * 100))}%`;
  count.textContent = ideas.toLocaleString(lang);
}
slider.addEventListener('input', updateOdds);
updateOdds();
