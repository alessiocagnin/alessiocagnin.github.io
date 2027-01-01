// Loaded before the page is drawn, so it opens directly with the right sky.
// Public holidays in Italy, as month-day. Easter Monday moves, so it's worked out.
const holidays = ['1-1', '1-6', '4-25', '5-1', '6-2', '8-15', '10-4', '11-1', '12-8', '12-25', '12-26'];
function easterMonday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const days = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451);
  const monday = new Date(Date.UTC(year, 2, 23 + days));
  return `${monday.getUTCMonth() + 1}-${monday.getUTCDate()}`;
}
// Early and late in the day the light changes, but it still counts as day.
function lightAt(hour) {
  if (hour === 7 || hour === 8) return 'dawn';
  return hour === 18 || hour === 19 ? 'sunset' : 'full';
}
function setScene(scene, light) {
  document.documentElement.dataset.scene = scene;
  document.documentElement.dataset.light = scene === 'day' ? light : '';
}
function italianTime() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Rome',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
      .formatToParts(new Date())
      .map(({ type, value }) => [type, value]),
  );
  const hour = Number(parts.hour);
  const date = `${Number(parts.month)}-${Number(parts.day)}`;
  return {
    hour,
    minute: parts.minute,
    paddedHour: parts.hour,
    weekend: parts.weekday === 'Sat' || parts.weekday === 'Sun',
    holiday: holidays.includes(date) || date === easterMonday(Number(parts.year)),
    scene: hour >= 7 && hour < 20 ? 'day' : 'night',
    light: lightAt(hour),
  };
}
const { scene, light } = italianTime();
setScene(scene, light);
