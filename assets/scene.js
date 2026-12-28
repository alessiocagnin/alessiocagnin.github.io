// Loaded before the page is drawn, so it opens directly with the right sky.
function italianTime() {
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
  return {
    hour,
    label: `${parts.hour}:${parts.minute}`,
    weekend: parts.weekday === 'Sat' || parts.weekday === 'Sun',
    scene: hour >= 7 && hour < 19 ? 'day' : 'night',
  };
}
document.documentElement.dataset.scene = italianTime().scene;
