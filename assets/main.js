const page = document.documentElement;
const $ = (selector) => document.querySelector(selector);
const texts = JSON.parse($('#texts').textContent);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Hero: the scene follows the time in Italy until the visitor changes it.
const clock = $('[data-clock]');
const sceneToggle = $('[data-toggle-scene]');
let manualScene = false;

function clockMode({ hour, weekend, scene }) {
  if (scene === 'day') return !weekend && hour >= 9 && hour < 18 ? 'work' : 'away';
  if (hour >= 4 && hour < 7) return 'asleep';
  return hour >= 19 && hour < 21 ? 'evening' : 'night';
}
function updateScene() {
  if (!manualScene) {
    const now = italianTime();
    page.dataset.scene = now.scene;
    clock.textContent = texts.clock[clockMode(now)].replace('{time}', now.label);
  }
  sceneToggle.textContent = texts.toggle[page.dataset.scene];
}
function toggleScene() {
  const next = page.dataset.scene === 'day' ? 'night' : 'day';
  manualScene = next !== italianTime().scene;
  page.dataset.scene = next;
  if (manualScene) clock.textContent = texts.clock[next === 'day' ? 'previewDay' : 'previewNight'];
  updateScene();
  resetSnooze();
}
sceneToggle.hidden = false;
sceneToggle.addEventListener('click', toggleScene);
$('[data-orb]').addEventListener('click', toggleScene);

// Hero: click the other windows to wake up the neighbours.
const lights = $('[data-lights]');
for (let row = 0; row < 6; row++) {
  for (let column = 0; column < 5; column++) {
    if (row === 1 && column === 3) continue;
    const pane = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    const attributes = { x: 63 + column * 88, y: 104 + row * 104, width: 42, height: 64 };
    for (const [name, value] of Object.entries(attributes)) pane.setAttribute(name, value);
    pane.addEventListener('click', () => pane.classList.toggle('on'));
    lights.append(pane);
  }
}

// CondoMind: the resident has more questions.
const messages = $('[data-messages]');
const chatInput = $('[data-chat]');
let chatStep = 0;
function addMessage(text, side) {
  const message = document.createElement('p');
  message.className = `msg ${side}`;
  message.textContent = text;
  messages.append(message);
  while (messages.children.length > 4) messages.firstElementChild.remove();
}
chatInput.addEventListener('click', () => {
  const [question, answer] = texts.chat[chatStep++];
  addMessage(question, 'in');
  addMessage(answer, 'out');
  if (chatStep === texts.chat.length) {
    chatInput.textContent = texts.chatEnd;
    chatInput.disabled = true;
  }
});

// SubDuet: next line of the film, in another language.
let subStep = 0;
$('[data-screen]').addEventListener('click', () => {
  subStep = (subStep + 1) % texts.subs.length;
  const [lang, first, second] = texts.subs[subStep];
  $('[data-sub-a]').lang = lang;
  $('[data-sub-a]').textContent = first;
  $('[data-sub-b]').textContent = second;
});

// Duality: the echo mirrors the other dot on both axes. They can only meet in the middle.
const arena = $('[data-arena]');
const you = arena.querySelector('.you');
const echo = arena.querySelector('.echo');
let lastPointer = -Infinity;
function moveDots(x, y) {
  const { width, height } = arena.getBoundingClientRect();
  you.style.transform = `translate(${x}px, ${y}px)`;
  echo.style.transform = `translate(${width - x}px, ${height - y}px)`;
  return Math.hypot(width - 2 * x, height - 2 * y);
}
function followPointer(event) {
  const box = arena.getBoundingClientRect();
  lastPointer = performance.now();
  const met = moveDots(event.clientX - box.left, event.clientY - box.top) < 44;
  arena.classList.toggle('met', met);
  if (met) $('[data-hint]').textContent = texts.met;
}
arena.addEventListener('pointermove', followPointer);
arena.addEventListener('pointerdown', followPointer);
if (!reducedMotion) {
  let frame;
  const drift = (now) => {
    if (now - lastPointer > 2500) {
      const { width, height } = arena.getBoundingClientRect();
      arena.classList.remove('met');
      moveDots(width * (0.25 + 0.17 * Math.sin(now / 1900)), height * (0.5 + 0.34 * Math.cos(now / 1300)));
    }
    frame = requestAnimationFrame(drift);
  };
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(drift);
  }).observe(arena);
}

// WeCoach: next colleague.
let reviewStep = 0;
$('[data-review]').addEventListener('click', () => {
  reviewStep = (reviewStep + 1) % texts.reviews.length;
  const [quote, strength, improve, score] = texts.reviews[reviewStep];
  $('[data-quote]').textContent = quote;
  $('[data-strength]').textContent = strength;
  $('[data-improve]').textContent = improve;
  $('[data-score]').textContent = score;
});

// Workbench: peek under the sheet, or poke the redacted projects.
const veil = $('[data-veil]');
let veilStep = 0;
let veilTimer;
veil.addEventListener('click', () => {
  $('[data-veil-text]').textContent = texts.veil[Math.min(veilStep++, texts.veil.length - 1)];
  veil.classList.add('peek');
  clearTimeout(veilTimer);
  veilTimer = setTimeout(() => veil.classList.remove('peek'), 1600);
});
document.querySelectorAll('[data-redacted] li').forEach((item, index) => {
  item.querySelector('button').addEventListener('click', () => {
    item.querySelector('span').textContent = texts.redacted[index];
  });
});

// Odds: probability that at least one of n ideas works, at 1% each.
const slider = $('#ideas');
function updateOdds() {
  const ideas = Number(slider.value);
  $('[data-odds]').textContent = `${Math.min(99, Math.round((1 - 0.99 ** ideas) * 100))}%`;
  $('[data-count]').textContent = ideas;
  $('[data-odds-note]').textContent = slider.value === slider.max ? texts.oddsEnd : '';
}
slider.addEventListener('input', updateOdds);
updateOdds();

// About: long jump.
const athlete = $('[data-athlete]');
const jumpButton = $('[data-jump]');
let jumpStep = 0;
jumpButton.addEventListener('click', async () => {
  jumpButton.disabled = true;
  $('[data-jump-result]').textContent = '';
  if (!reducedMotion) {
    athlete.animate(
      [
        { transform: 'translate(0, 0)', easing: 'ease-in' },
        { transform: 'translate(185px, 0)', offset: 0.45, easing: 'ease-out' },
        { transform: 'translate(300px, -85px)', offset: 0.68, easing: 'ease-in' },
        { transform: 'translate(410px, 8px)', offset: 0.88 },
        { transform: 'translate(410px, 8px)' },
      ],
      { duration: 1700 },
    );
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  $('[data-jump-result]').textContent = texts.jumps[jumpStep++ % texts.jumps.length];
  jumpButton.disabled = false;
});

// Closing: snooze the sun (or the moon).
const bigOrb = $('[data-snooze]');
const snoozeText = $('[data-snooze-text]');
const snoozeLabel = snoozeText.textContent;
let snoozeStep = 0;
function resetSnooze() {
  snoozeStep = 0;
  bigOrb.style.setProperty('--sink', 0);
  snoozeText.textContent = snoozeLabel;
}
bigOrb.addEventListener('click', () => {
  if (snoozeStep === 3) return resetSnooze();
  snoozeText.textContent = texts.snooze[page.dataset.scene][snoozeStep++];
  bigOrb.style.setProperty('--sink', snoozeStep % 3);
});

updateScene();
setInterval(updateScene, 15_000);
