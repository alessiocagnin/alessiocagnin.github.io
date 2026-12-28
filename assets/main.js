const page = document.documentElement;
const $ = (selector) => document.querySelector(selector);
const texts = JSON.parse($('#texts').textContent);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Easter eggs: each one found lights a window at the bottom of the page. Saved in this browser only.
const eggIds = Object.keys(texts.eggs.list);
const eggStore = 'easter-eggs';
const visitStore = 'visited';
// Some easter eggs take several steps, and count only once they're complete.
const eggSteps = { building: 12, light: 3, chat: 3, film: 3, review: 2, scraper: 3, veil: 3, redacted: 4, alarm: 3, intercom: 5 };
const eggProgress = new Map();
let foundEggs = new Set();
try {
  foundEggs = new Set(JSON.parse(localStorage.getItem(eggStore) ?? '[]').filter((id) => eggIds.includes(id)));
} catch {
  // Storage unavailable: the counter still works until the page is closed.
}
const eggToast = document.createElement('div');
eggToast.className = 'egg-toast';
eggToast.setAttribute('role', 'status');
eggToast.innerHTML = '<span></span><span class="egg-bar" aria-hidden="true"></span>';
document.body.append(eggToast);
const eggText = $('[data-egg-text]');
const eggWindows = eggIds.map((id, index) => {
  const pane = document.createElement('button');
  pane.type = 'button';
  pane.addEventListener('click', () => {
    const [name, hint] = texts.eggs.list[id];
    const values = { n: eggProgress.get(id), total: eggSteps[id] };
    const steps = eggProgress.has(id) ? ` (${fillEggText(texts.eggs.steps, values)})` : '';
    eggText.textContent = foundEggs.has(id) ? `${name}.` : hint + steps;
  });
  $('[data-egg-windows]').append(pane);
  return { id, index, pane };
});
const fillEggText = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
function showEggs() {
  const values = { n: foundEggs.size, total: eggIds.length };
  $('[data-egg-count]').textContent = fillEggText(texts.eggs.count, values);
  eggText.textContent = foundEggs.size === eggIds.length ? texts.eggs.done : texts.eggs.intro;
  $('[data-egg-reset]').hidden = foundEggs.size === 0;
  for (const { id, index, pane } of eggWindows) {
    const found = foundEggs.has(id);
    pane.classList.toggle('on', found);
    pane.classList.toggle('partial', !found && eggProgress.has(id));
    pane.setAttribute('aria-label', found ? texts.eggs.list[id][0] : fillEggText(texts.eggs.closed, { i: index + 1 }));
  }
}
function saveEggs() {
  try {
    localStorage.setItem(eggStore, JSON.stringify([...foundEggs]));
  } catch {
    // See above.
  }
  showEggs();
}
let eggTimer;
function showToast(text, done, total) {
  eggToast.firstElementChild.textContent = text;
  const bar = eggToast.lastElementChild;
  bar.hidden = total === 1;
  bar.replaceChildren(...Array.from({ length: total }, (_, index) => {
    const step = document.createElement('i');
    if (index < done) step.className = 'done';
    return step;
  }));
  eggToast.classList.add('open');
  clearTimeout(eggTimer);
  eggTimer = setTimeout(() => eggToast.classList.remove('open'), 4000);
}
function foundEgg(id, done = 1) {
  const total = eggSteps[id] ?? 1;
  if (foundEggs.has(id) || done < 1) return;
  if (done < total) {
    eggProgress.set(id, done);
    showEggs();
    showToast(`${texts.eggs.more} (${fillEggText(texts.eggs.steps, { n: done, total })})`, done, total);
    return;
  }
  eggProgress.delete(id);
  foundEggs.add(id);
  saveEggs();
  showToast(fillEggText(texts.eggs.toast, { n: foundEggs.size, total: eggIds.length, name: texts.eggs.list[id][0] }), total, total);
}
// Starting over also puts everything on the page back in place.
$('[data-egg-reset]').addEventListener('click', () => {
  try {
    localStorage.removeItem(eggStore);
    localStorage.removeItem(visitStore);
  } catch {
    // See above.
  }
  location.reload();
});
$('[data-eggs]').hidden = false;
showEggs();
// Closing the page and coming back counts as coming back. Reloading or changing language doesn't.
try {
  if (localStorage.getItem(visitStore) && !sessionStorage.getItem(visitStore)) foundEgg('tab');
  localStorage.setItem(visitStore, '1');
  sessionStorage.setItem(visitStore, '1');
} catch {
  // See above.
}

// Hero: the scene follows the time in Italy until the visitor changes it.
const clock = $('[data-clock]');
let manualScene = false;

let noticeUntil = 0;
function notice(text) {
  clock.textContent = text;
  noticeUntil = Date.now() + 8000;
}

function clockMode({ hour, weekend }) {
  if (hour < 4) return 'late';
  if (hour < 7) return 'asleep';
  if (hour >= 21) return 'night';
  if (hour >= 19) return 'evening';
  if (weekend) return 'weekend';
  if (hour < 9) return 'breakfast';
  if (hour === 13) return 'lunch';
  return hour < 18 ? 'work' : 'away';
}
function updateScene() {
  if (!manualScene && Date.now() > noticeUntil) {
    const now = italianTime();
    const time = texts.clock[now.hour === 1 ? 'timeOne' : 'time'];
    page.dataset.scene = now.scene;
    clock.textContent = `${time.replace('{h}', now.paddedHour).replace('{m}', now.minute)} ${texts.clock[clockMode(now)]}`;
  }
}
function toggleScene() {
  const next = page.dataset.scene === 'day' ? 'night' : 'day';
  manualScene = next !== italianTime().scene;
  page.dataset.scene = next;
  if (manualScene) clock.textContent = texts.clock[next === 'day' ? 'previewDay' : 'previewNight'];
  noticeUntil = 0;
  updateScene();
  foundEgg('scene');
}
$('[data-orb]').addEventListener('click', toggleScene);

// Hero: at night, click the windows to wake up the neighbours. After a dozen, the noise wakes everyone.
const lights = $('[data-lights]');
for (let row = 0; row < 28; row++) {
  for (let column = 0; column < 5; column++) {
    if (row === 1 && column === 3) continue;
    const pane = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    const attributes = { x: 63 + column * 88, y: 104 + row * 104, width: 42, height: 64 };
    for (const [name, value] of Object.entries(attributes)) pane.setAttribute(name, value);
    lights.append(pane);
  }
}
let everyoneUp = false;
lights.addEventListener('click', ({ target }) => {
  if (target === lights) return;
  target.classList.toggle('on');
  if (everyoneUp || !target.classList.contains('on')) return;
  const awake = lights.querySelectorAll('.on').length;
  if (awake === 1 || !foundEggs.has('neighbours')) foundEgg('neighbours');
  else foundEgg('building', awake);
  if (awake === 5) notice(texts.neighbours.some);
  if (awake < eggSteps.building) return;
  everyoneUp = true;
  foundEgg('building', awake);
  notice(texts.neighbours.all);
  [...lights.children].forEach((pane, index) => {
    setTimeout(() => pane.classList.add('on'), reducedMotion ? 0 : 150 + index * 45 + Math.random() * 250);
  });
});

// Hero: switch off my light too. Twice I get up to turn it back on, then I give up.
const myWindow = $('[data-my-window]');
let myLightStep = 0;
myWindow.addEventListener('click', () => {
  if (myWindow.classList.contains('off')) return;
  myWindow.classList.add('off');
  notice(texts.myLight.off[myLightStep++]);
  foundEgg('light', myLightStep);
  if (myLightStep === texts.myLight.off.length) return;
  setTimeout(() => myWindow.classList.add('up'), 1500);
  setTimeout(() => {
    myWindow.classList.remove('off');
    if (page.dataset.scene === 'night') notice(texts.myLight.on);
  }, 2500);
  setTimeout(() => myWindow.classList.remove('up'), 3200);
});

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
  foundEgg('chat', chatStep);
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
  foundEgg('film', subStep);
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
  if (!met) return;
  $('[data-hint]').textContent = texts.met;
  foundEgg('echo');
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
  foundEgg('review', reviewStep);
});

// Workbench: peek under the sheet, or poke the redacted projects.
const veil = $('[data-veil]');
let veilStep = 0;
let veilTimer;
veil.addEventListener('click', () => {
  $('[data-veil-text]').textContent = texts.veil[Math.min(veilStep++, texts.veil.length - 1)];
  veil.classList.add('peek');
  foundEgg('veil', veilStep);
  clearTimeout(veilTimer);
  veilTimer = setTimeout(() => veil.classList.remove('peek'), 1600);
});
const poked = new Set();
document.querySelectorAll('[data-redacted] li').forEach((item, index) => {
  item.querySelector('button').addEventListener('click', () => {
    item.querySelector('span').textContent = texts.redacted[index];
    foundEgg('redacted', poked.add(index).size);
  });
});

let scraperStep = 0;
$('[data-scraper]').addEventListener('click', () => {
  $('[data-scraper-text]').textContent = texts.scraper[scraperStep++ % texts.scraper.length];
  foundEgg('scraper', scraperStep);
});

// Odds: probability that at least one of n ideas works, at 1% each.
const slider = $('#ideas');
function updateOdds() {
  const ideas = Number(slider.value);
  $('[data-odds]').textContent = `${Math.min(99, Math.round((1 - 0.99 ** ideas) * 100))}%`;
  $('[data-count]').textContent = ideas;
  $('[data-odds-note]').textContent = slider.value === slider.max ? texts.oddsEnd : '';
}
slider.addEventListener('input', () => {
  updateOdds();
  if (slider.value === slider.max) foundEgg('odds');
});
updateOdds();

// Intercom: the neighbours answer.
const bellsRung = new Set();
document.querySelectorAll('[data-bell]').forEach((bell, index) => {
  bell.addEventListener('click', () => {
    $('[data-intercom]').textContent = texts.bells[index];
    foundEgg('intercom', bellsRung.add(index).size);
  });
});

// Lift: one button per section, plus up, down and alarm.
const floors = [...document.querySelectorAll('[data-floor]')];
const lift = document.createElement('nav');
lift.className = 'lift';
lift.setAttribute('aria-label', texts.lift.label);
lift.innerHTML = `
  <p class="lift-say" aria-live="polite"></p>
  <span class="lift-display" aria-hidden="true"></span>
  <button type="button" class="lift-up"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2l5 8H1z"/></svg></button>
  <ol></ol>
  <button type="button" class="lift-down"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10L1 2h10z"/></svg></button>
  <button type="button" class="lift-alarm"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1a3.5 3.5 0 0 0-3.500 3.500V7.500L1.500 9h9L9.500 7.500V4.500A3.500 3.500 0 0 0 6 1zM4.800 9.800h2.400a1.200 1.200 0 0 1-2.400 0z"/></svg></button>`;
const say = lift.querySelector('.lift-say');
let sayTimer;
function liftSays(message) {
  say.textContent = message;
  say.classList.add('open');
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => say.classList.remove('open'), 4000);
}
function alreadyHere() {
  liftSays(texts.lift.here);
  foundEgg('here');
}
// On phones the single floors are hidden, so the display plays the current one.
lift.querySelector('.lift-display').addEventListener('click', alreadyHere);
const floorName = (index) => (index === floors.length - 1 ? texts.lift.ground : String(floors.length - 1 - index));
let currentFloor = 0;
floors.forEach((section, index) => {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = `#${section.id}`;
  link.textContent = floorName(index);
  link.dataset.label = section.dataset.floor;
  link.setAttribute('aria-label', section.dataset.floor);
  link.addEventListener('click', () => {
    if (index === currentFloor) alreadyHere();
  });
  item.append(link);
  lift.querySelector('ol').append(item);
});
const floorLinks = [...lift.querySelectorAll('ol a')];
function setFloor(index) {
  floorLinks[currentFloor].removeAttribute('aria-current');
  currentFloor = index;
  floorLinks[index].setAttribute('aria-current', 'true');
  lift.querySelector('.lift-display').textContent = floorName(index);
}
// Quick presses add up: each one starts from the floor the lift is already heading to.
let destination = 0;
let ridingUntil = 0;
function ride(step) {
  const target = (Date.now() < ridingUntil ? destination : currentFloor) + step;
  if (!floors[target]) return liftSays(step < 0 ? texts.lift.top : texts.lift.bottom);
  destination = target;
  ridingUntil = Date.now() + 900;
  floors[target].scrollIntoView();
}
for (const [name, action] of [['up', () => ride(-1)], ['down', () => ride(1)]]) {
  const button = lift.querySelector(`.lift-${name}`);
  button.setAttribute('aria-label', texts.lift[name]);
  button.addEventListener('click', action);
}
let alarmStep = 0;
const alarm = lift.querySelector('.lift-alarm');
alarm.setAttribute('aria-label', texts.lift.alarm);
alarm.addEventListener('click', () => {
  liftSays(texts.lift.alarms[alarmStep++ % texts.lift.alarms.length]);
  foundEgg('alarm', alarmStep);
});
document.body.append(lift);
function updateFloor() {
  const middle = innerHeight / 2;
  const index = floors.findLastIndex((section) => section.getBoundingClientRect().top <= middle);
  setFloor(Math.max(0, index));
}
updateFloor();
addEventListener('scroll', updateFloor, { passive: true });
addEventListener('resize', updateFloor);

// The tab misses you.
const pageTitle = document.title;
document.addEventListener('visibilitychange', () => {
  document.title = document.hidden ? texts.awayTitle : pageTitle;
  if (!document.hidden) foundEgg('tab');
});

updateScene();
setInterval(updateScene, 15_000);
