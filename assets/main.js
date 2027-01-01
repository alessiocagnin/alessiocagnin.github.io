const page = document.documentElement;
const $ = (selector) => document.querySelector(selector);
const texts = JSON.parse($('#texts').textContent);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Changes a text and briefly highlights it, so the change gets noticed.
function setText(element, text) {
  const fresh = document.createElement('span');
  fresh.className = 'fresh';
  fresh.textContent = text;
  element.replaceChildren(fresh);
}

// Easter eggs: each one found lights a window at the bottom of the page. Saved in this browser only.
const eggIds = Object.keys(texts.eggs.list);
const eggStore = 'easter-eggs';
const visitStore = 'visited';
// Some easter eggs take several steps, and count only once they're complete.
const eggSteps = { building: 12, light: 3, chat: 3, film: 3, review: 2, scraper: 3, veil: 3, redacted: 4, alarm: 3, ends: 2, intercom: 5 };
const eggProgress = new Map();
let foundEggs = new Set();
try {
  foundEggs = new Set(JSON.parse(localStorage.getItem(eggStore) ?? '[]').filter((id) => eggIds.includes(id)));
} catch {
  // Storage unavailable: the counter still works until the page is closed.
}
// What you see are the finales below. This text is for screen readers only.
const eggStatus = document.createElement('p');
eggStatus.className = 'egg-status';
eggStatus.setAttribute('role', 'status');
document.body.append(eggStatus);
const eggText = $('[data-egg-text]');
const eggWindows = eggIds.map((id, index) => {
  const pane = document.createElement('button');
  pane.type = 'button';
  pane.addEventListener('click', () => {
    const [name, hint] = texts.eggs.list[id];
    const values = { n: eggProgress.get(id), total: eggSteps[id] };
    const steps = eggProgress.has(id) ? ` (${fillEggText(texts.eggs.steps, values)})` : '';
    setText(eggText, foundEggs.has(id) ? `${name}.` : hint + steps);
  });
  $('[data-egg-windows]').append(pane);
  return { id, index, pane };
});
const frontDoor = document.createElement('span');
frontDoor.className = 'egg-door';
$('[data-egg-windows]').append(frontDoor);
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
// Every easter egg ends in its own way, right where it happens.
let touched;
addEventListener('click', ({ target }) => { touched = target.closest?.('button, a, rect'); }, true);
function move(element, frames, options) {
  if (!element || reducedMotion) return;
  return element.animate(frames, { duration: 900, easing: 'ease-in-out', ...options });
}
// Adds something that lives only as long as its animation.
function prop(parent, className, content, frames, options) {
  if (reducedMotion) return;
  const element = document.createElement('span');
  element.className = className;
  element.setAttribute('aria-hidden', 'true');
  element.innerHTML = content;
  parent.append(element);
  move(element, frames, { fill: 'both', ...options }).onfinish = () => element.remove();
  return element;
}
function throwFrom(source, content, color, frames, options) {
  const box = source.getBoundingClientRect();
  const element = prop(document.body, 'flying', content, frames, options);
  element?.style.setProperty('left', `${box.left + box.width / 2}px`);
  element?.style.setProperty('top', `${box.top + box.height / 2}px`);
  element?.style.setProperty('color', color);
}
const shake = (size) => ({ translate: ['0', `-${size}px`, `${size}px`, `-${size}px`, `${size}px`, '0'] });
const finales = {
  // Stars come off the sun, or the moon.
  scene() {
    const orb = $('[data-orb]');
    move(orb, { scale: [1, 1.18, 0.94, 1] });
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * 2 * Math.PI;
      const [x, y] = [Math.cos(angle) * 170, Math.sin(angle) * 170];
      throwFrom(orb, '✦', i % 2 ? '#ffffff' : '#ffcb47', [
        { translate: '0 0', scale: 0 },
        { translate: `${x * 0.8}px ${y * 0.8}px`, scale: 1.2, opacity: 1, offset: 0.5 },
        { translate: `${x}px ${y}px`, scale: 0, rotate: '120deg', opacity: 0 },
      ], { duration: 1500, easing: 'ease-out' });
    }
  },
  // The neighbour throws a slipper.
  neighbours() {
    throwFrom(touched, '<svg viewBox="0 0 40 20" width="46"><path fill="#ff8c78" d="M2 15q0-4 8-4h20q8 0 8 4t-6 4H8q-6 0-6-4z"/><path fill="#b92b27" d="M17 12q2-10 12-9 7 1 7 9z"/></svg>', '', [
      { translate: '0 0', scale: 0.4, easing: 'ease-out' },
      { translate: '-90px -80px', scale: 1.2, rotate: '-260deg', offset: 0.35, easing: 'ease-in' },
      { translate: '-210px 100vh', scale: 1.5, rotate: '-900deg' },
    ], { duration: 1700, delay: 250 });
  },
  // Everyone stamps their feet.
  building() {
    move($('.building'), { translate: ['0 0', '0 -14px', '0 0'] }, { duration: 260, iterations: 5, delay: 500 });
  },
  // The resident falls asleep.
  chat() {
    for (let i = 0; i < 4; i++) {
      throwFrom($('[data-chat]'), 'z', '#15130a', [
        { translate: '0 0', scale: 0.5, opacity: 0 },
        { translate: '25px -50px', scale: 1, opacity: 1, offset: 0.35 },
        { translate: '15px -100px', scale: 1.4, opacity: 1, offset: 0.7 },
        { translate: '50px -150px', scale: 1.8, opacity: 0 },
      ], { duration: 2200, delay: 700 + i * 450 });
    }
  },
  // The picture closes in a circle, like in old films.
  film() {
    prop($('[data-screen]'), 'iris', '', [{ width: '130%' }, { width: '14%', offset: 0.35 }, { width: '14%', offset: 0.5 }, { width: '0%', offset: 0.6 }, { width: '0%', offset: 0.75 }, { width: '130%' }], { duration: 3000, delay: 1300 });
  },
  // Two shock waves, one per dimension.
  echo() {
    ['#35dcf5', '#ff58bd', '#ffffff'].forEach((color, i) => {
      const ring = prop($('[data-arena]'), 'ring', '', [{ scale: 0, opacity: 1 }, { scale: 1, opacity: 0 }], { duration: 1300, delay: i * 180, easing: 'ease-out' });
      ring?.style.setProperty('border-color', color);
    });
  },
  // The score can't make up its mind.
  review() {
    if (reducedMotion) return;
    const score = $('[data-score]');
    const separator = page.lang === 'it' ? ',' : '.';
    const rolling = setInterval(() => { score.textContent = `${Math.floor(Math.random() * 10)}${separator}${Math.floor(Math.random() * 10)}`; }, 70);
    setTimeout(() => {
      clearInterval(rolling);
      score.textContent = texts.reviews[reviewStep][3];
      move(score, { scale: [1, 1.35, 1] }, { duration: 400 });
    }, 1300);
  },
  // The scraper runs away, then thinks better of it.
  scraper() {
    move($('[data-scraper]'), [
      { translate: '0' }, { translate: '14px', offset: 0.15 },
      { translate: '-100vw', offset: 0.4 }, { translate: '-100vw', offset: 0.65 },
      { translate: '0' },
    ], { duration: 2600, delay: 500 });
  },
  // The sheet flies off. Another one drops in its place.
  veil() {
    move($('.cloth'), [
      { translate: '0 0', opacity: 1 }, { translate: '60px -330px', rotate: '25deg', opacity: 0, offset: 0.35 },
      { translate: '0 -330px', rotate: '0deg', opacity: 0, offset: 0.55 }, { translate: '0 0', opacity: 1, offset: 0.8 },
      { translate: '0 -14px', offset: 0.88 }, { translate: '0 0', opacity: 1 },
    ], { duration: 2300, delay: 500 });
  },
  // The bars come loose, one after the other.
  redacted() {
    document.querySelectorAll('[data-redacted] button').forEach((bar, i) => {
      bar.style.transformOrigin = '0 0';
      move(bar, { rotate: ['0deg', '13deg', '5deg', '10deg', '8deg', '8deg', '0deg'] }, { duration: 1800, delay: 300 + i * 140 });
    });
  },
  // The point runs off towards infinity, one 9 at a time. Then it tries a shortcut, and 100% dodges it.
  odds() {
    if (reducedMotion) return;
    const [plot, dot, number, count] = ['.plot', '[data-curve-dot]', '[data-odds]', '[data-count]'].map($);
    const run = 2000;
    const away = page.clientWidth - plot.getBoundingClientRect().right + 20;
    const tail = document.createElement('span');
    tail.className = 'curve-tail';
    tail.style.cssText = `top: ${dot.style.top}; width: ${away}px`;
    plot.append(tail);
    number.setAttribute('aria-live', 'off');
    number.style.transformOrigin = '50% 100%';

    // The decimals are small, and the whole number shrinks if it gets wider than the chart.
    const separator = page.lang === 'it' ? ',' : '.';
    const small = (text, size) => `<span style="font-size: ${size.toFixed(3)}em">${text}</span>`;
    function showNines(amount) {
      let nines = small(separator, 0.24 * Math.min(1, amount));
      for (let i = 0; i < amount; i++) nines += small('9', 0.24 * Math.min(1, amount - i));
      number.innerHTML = `<span class="nines">99${nines}%</span>`;
      const line = number.firstChild;
      line.style.scale = Math.min(1, plot.clientWidth / line.offsetWidth);
      count.textContent = Math.max(slider.max, Math.ceil(Math.log(10 ** -(amount + 2)) / Math.log(0.99)));
    }
    const progress = (time, from, to) => Math.min(1, Math.max(0, (time - from) / (to - from)));
    let start;
    let frame = requestAnimationFrame(function step(now) {
      start ??= now;
      const time = now - start;
      if (time >= run) {
        number.textContent = '99%';
        count.textContent = slider.max;
        return;
      }
      showNines(10 * (progress(time, 100, 1150) - progress(time, 1300, 1850)));
      frame = requestAnimationFrame(step);
    });

    const there = (from, to) => [{ ...from, easing: 'cubic-bezier(.5, 0, .9, .6)' }, { ...to, offset: 0.4 }, { ...to, offset: 0.64, easing: 'cubic-bezier(.1, .5, .3, 1)' }, from];
    const smooth = (frames) => frames.map((step) => ({ easing: 'ease-in-out', ...step }));
    const jump = { duration: 2100, delay: run, easing: 'linear' };
    const unit = 100 / plot.clientHeight;
    const dodge = (px) => smooth([{ translate: '0 0' }, { translate: '0 0', offset: 0.09 }, { translate: `0 ${-30 * px}px`, offset: 0.2 }, { translate: `0 ${-28 * px}px`, offset: 0.4 }, { translate: `0 ${-64 * px}px`, offset: 0.53 }, { translate: `0 ${-61 * px}px`, offset: 0.7 }, { translate: '0 0', offset: 0.9 }, { translate: '0 0' }]);
    const moves = [
      move(dot, there({ translate: '0 0' }, { translate: `${away}px 0` }), { duration: run, easing: 'linear' }),
      move(tail, there({ scale: '0 1' }, { scale: '1 1' }), { duration: run, easing: 'linear', fill: 'both' }),
      move($('[data-curve-guide]'), [{ opacity: 0 }, { opacity: 0, offset: 0.95 }, { opacity: 1 }], { duration: run + jump.duration, easing: 'linear' }),
      move(dot, smooth([{ translate: '0 0' }, { translate: '0 5px', offset: 0.07 }, { translate: '0 -20px', offset: 0.2 }, { translate: '0 -2px', offset: 0.36 }, { translate: '0 -50px', offset: 0.53 }, { translate: '0 -46px', offset: 0.66 }, { translate: '0 0', offset: 0.85 }, { translate: '0 0' }]), jump),
      move($('.plot .limit'), dodge(unit), jump),
      move($('.plot .y'), dodge(1), jump),
      move($('.calc label'), smooth([{ translate: '0 0' }, { translate: '0 0', offset: 0.43 }, { translate: '0 -32px', offset: 0.53 }, { translate: '0 -29px', offset: 0.7 }, { translate: '0 0', offset: 0.9 }, { translate: '0 0' }]), jump),
      move(number, smooth([{ translate: '0 0', scale: '1 1' }, { translate: '0 0', scale: '1 1', offset: 0.44 }, { translate: '0 -30px', scale: '1.08 .68', offset: 0.54 }, { translate: '0 -27px', scale: '1.05 .76', offset: 0.7 }, { translate: '0 0', scale: '.98 1.06', offset: 0.88 }, { translate: '0 0', scale: '1 1' }]), jump),
    ];
    // Moving the slider in the meantime puts everything back in place.
    stopOdds = () => {
      cancelAnimationFrame(frame);
      moves.forEach((animation) => animation.cancel());
      tail.remove();
      number.removeAttribute('aria-live');
      stopOdds = undefined;
    };
    moves.at(-1).onfinish = () => { stopOdds?.(); };
  },
  // The whole lift rattles.
  alarm() {
    move($('.lift'), { translate: ['0', '-7px 3px', '5px -4px', '-6px -2px', '6px 4px', '0'] }, { duration: 320, iterations: 4 });
    move($('.lift'), { backgroundColor: ['#1d2226', '#a3261b', '#1d2226'] }, { duration: 640, iterations: 2 });
  },
  // The lift judges you, in silence.
  here() {
    const display = $('.lift-display');
    display.textContent = '¬¬';
    setTimeout(() => { display.textContent = floorName(currentFloor); }, 2200);
    move($('.lift'), shake(4), { duration: 1600, delay: 200 });
  },
  // Past the last stop: it leaves through the roof and comes back from below.
  ends() {
    move($('.lift'), [
      { translate: '0 0' }, { translate: '0 14px', offset: 0.12, easing: 'ease-in' },
      { translate: '0 -120vh', offset: 0.42, easing: 'steps(1)' }, { translate: '0 120vh', offset: 0.55, easing: 'ease-out' },
      { translate: '0 -10px', offset: 0.92 }, { translate: '0 0' },
    ], { duration: 2400, delay: 1500 });
  },
  // The neighbours all play together.
  intercom() {
    document.querySelectorAll('.bell').forEach((bell, i) => {
      move(bell, shake(5), { duration: 350, delay: 250 + i * 110, iterations: 2 });
    });
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 45;
      throwFrom($('[data-intercom]'), i % 2 ? '♪' : '♫', i % 3 ? '#b92b27' : '#1d2226', [
        { translate: '0 0', scale: 0.4, opacity: 0 },
        { translate: `${x * 0.6}px -80px`, scale: 1.2, rotate: '-15deg', opacity: 1, offset: 0.4 },
        { translate: `${x}px -190px`, scale: 1, rotate: '20deg', opacity: 0 },
      ], { duration: 1700, delay: 250 + i * 130, easing: 'ease-out' });
    }
  },
  // The light comes back on.
  tab() {
    prop(document.body, 'dark', '', [{ opacity: 0.85 }, { opacity: 0.85, offset: 0.3 }, { opacity: 0.25, offset: 0.4 }, { opacity: 0.7, offset: 0.52 }, { opacity: 0 }], { duration: 1500 });
  },
};
function foundEgg(id, done = 1) {
  const total = eggSteps[id] ?? 1;
  if (foundEggs.has(id) || done <= (eggProgress.get(id) ?? 0)) return;
  if (done < total) {
    eggProgress.set(id, done);
    showEggs();
    // Not over yet: a moment later, what was clicked fidgets as if it had more to say.
    const fidgeting = touched?.closest('[data-redacted] p')?.querySelectorAll('button') ?? [touched];
    if (id !== 'light') for (const element of fidgeting) move(element, shake(3), { duration: 450, delay: 650 });
    return;
  }
  eggProgress.delete(id);
  foundEggs.add(id);
  saveEggs();
  // Nothing for my light: that it stays off is the ending.
  finales[id]?.();
  eggStatus.textContent = fillEggText(texts.eggs.toast, { n: foundEggs.size, total: eggIds.length, name: texts.eggs.list[id][0] });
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

// Dictionary entries: shown while hovering a term, or until the next click.
for (const term of document.querySelectorAll('[data-term]')) {
  const definition = document.getElementById(term.getAttribute('aria-controls'));
  let hovered = false;
  let pinned = false;
  const show = () => {
    definition.hidden = !(hovered || pinned);
    term.setAttribute('aria-expanded', hovered || pinned);
  };
  for (const type of ['pointerenter', 'pointerleave']) {
    term.addEventListener(type, ({ pointerType }) => {
      hovered = type === 'pointerenter' && pointerType === 'mouse';
      show();
    });
  }
  document.addEventListener('click', ({ target }) => {
    pinned = target === term && !pinned;
    show();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hovered = pinned = false;
    else if (event.target === term && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      pinned = !pinned;
    } else return;
    show();
  });
}

// Hero: the scene follows the time in Italy until the visitor changes it.
const clock = $('[data-clock]');
let manualScene = false;

let noticeUntil = 0;
function notice(text) {
  setText(clock, text);
  noticeUntil = Date.now() + 8000;
}

function clockMode({ hour, weekend, holiday }) {
  if (hour < 4) return 'late';
  if (hour < 7) return 'asleep';
  if (hour >= 21) return 'night';
  if (hour >= 19) return 'evening';
  if (holiday) return 'holiday';
  if (weekend) return 'weekend';
  if (hour < 9) return 'breakfast';
  if (hour === 13) return 'lunch';
  return hour < 18 ? 'work' : 'away';
}
function updateScene() {
  if (!manualScene && Date.now() > noticeUntil) {
    const now = italianTime();
    const time = texts.clock[now.hour === 1 ? 'timeOne' : 'time'];
    setScene(now.scene, now.light);
    clock.textContent = `${time.replace('{h}', now.paddedHour).replace('{m}', now.minute)} ${texts.clock[clockMode(now)]}`;
  }
}
function toggleScene() {
  const now = italianTime();
  const next = page.dataset.scene === 'day' ? 'night' : 'day';
  manualScene = next !== now.scene;
  setScene(next, now.light);
  if (manualScene) clock.textContent = texts.clock[next === 'day' ? 'previewDay' : 'previewNight'];
  noticeUntil = 0;
  updateScene();
  setText(clock, clock.textContent);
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
  message.className = `msg new ${side}`;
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
    setText(chatInput, texts.chatEnd);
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
  const alreadyMet = arena.classList.contains('met');
  arena.classList.toggle('met', met);
  if (!met || alreadyMet) return;
  setText($('[data-hint]'), texts.met);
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
  setText($('[data-veil-text]'), texts.veil[Math.min(veilStep++, texts.veil.length - 1)]);
  veil.classList.add('peek');
  foundEgg('veil', veilStep);
  clearTimeout(veilTimer);
  veilTimer = setTimeout(() => veil.classList.remove('peek'), 1600);
});
const poked = new Set();
document.querySelectorAll('[data-redacted] li').forEach((item, index) => {
  // A sentence can have more than one bar: they work as one.
  for (const bar of item.querySelectorAll('button')) {
    bar.addEventListener('click', () => {
      setText(item.querySelector('span'), texts.redacted[index]);
      foundEgg('redacted', poked.add(index).size);
    });
  }
});

let scraperStep = 0;
$('[data-scraper]').addEventListener('click', () => {
  setText($('[data-scraper-text]'), texts.scraper[scraperStep++ % texts.scraper.length]);
  foundEgg('scraper', scraperStep);
});

// Odds: probability that at least one of n ideas works, at 1% each. The slider is the x axis of the chart.
const slider = $('#ideas');
const oddsOf = (ideas) => (1 - 0.99 ** ideas) * 100;
function curveUpTo(ideas) {
  let path = 'M0 ' + (100 - oddsOf(1));
  for (let n = 2; n <= ideas; n++) path += `L${n - 1} ${(100 - oddsOf(n)).toFixed(2)}`;
  return path;
}
$('[data-curve-line]').setAttribute('d', curveUpTo(Number(slider.max)));
let stopOdds;
function updateOdds() {
  stopOdds?.();
  const ideas = Number(slider.value);
  $('[data-odds]').textContent = `${Math.min(99, Math.round(oddsOf(ideas)))}%`;
  $('[data-count]').textContent = ideas;
  const fill = (ideas - slider.min) / (slider.max - slider.min);
  $('[data-curve-guide]').setAttribute('d', `M0 ${100 - oddsOf(ideas)}H${ideas - 1}V100`);
  $('[data-curve-dot]').style.left = `${fill * 100}%`;
  $('[data-curve-dot]').style.top = `${100 - oddsOf(ideas)}%`;
  const note = slider.value === slider.max ? texts.oddsEnd : '';
  if ($('[data-odds-note]').textContent !== note) setText($('[data-odds-note]'), note);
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
    bell.classList.add('rung');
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
  sayTimer = setTimeout(() => say.classList.remove('open'), 3500);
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
const endsReached = new Set();
function ride(step) {
  const target = (Date.now() < ridingUntil ? destination : currentFloor) + step;
  if (!floors[target]) {
    liftSays(step < 0 ? texts.lift.top : texts.lift.bottom);
    foundEgg('ends', endsReached.add(step).size);
    return;
  }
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

// Last update: GitHub Pages dates the page at every publication, so it follows the last commit.
const published = new Date(document.lastModified);
if (!Number.isNaN(published.getTime())) {
  const time = $('[data-updated] time');
  time.dateTime = published.toISOString();
  time.textContent = new Intl.DateTimeFormat(page.lang === 'it' ? 'it-IT' : 'en-GB', { dateStyle: 'long', timeZone: 'Europe/Rome' }).format(published);
  $('[data-updated]').hidden = false;
}

// The tab misses you.
const pageTitle = document.title;
const icon = $('link[rel="icon"]');
const pageIcon = icon.href;
const awayIcon = pageIcon.replace('favicon.svg', 'favicon-away.svg');
new Image().src = awayIcon;
document.addEventListener('visibilitychange', () => {
  document.title = document.hidden ? texts.awayTitle : pageTitle;
  icon.href = document.hidden ? awayIcon : pageIcon;
  if (!document.hidden) foundEgg('tab');
});

updateScene();
setInterval(updateScene, 15_000);
