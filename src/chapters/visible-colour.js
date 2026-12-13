const VISIBLE_STOPS = Object.freeze([
  [400, [0x82, 0x00, 0xff]],
  [440, [0x00, 0x00, 0xff]],
  [490, [0x00, 0xff, 0xff]],
  [510, [0x00, 0xff, 0x00]],
  [580, [0xff, 0xff, 0x00]],
  [645, [0xff, 0x00, 0x00]],
  [700, [0xff, 0x00, 0x00]],
  [750, [0x80, 0x00, 0x00]],
]);

function hexChannel(value) {
  return Math.round(value).toString(16).padStart(2, '0');
}

export function interpolateStops(nm) {
  let index = 0;
  while (index < VISIBLE_STOPS.length - 2 && nm > VISIBLE_STOPS[index + 1][0]) index += 1;
  const [from, low] = VISIBLE_STOPS[index];
  const [to, high] = VISIBLE_STOPS[index + 1];
  const t = (nm - from) / (to - from);
  return `#${low.map((c, i) => hexChannel(c + (high[i] - c) * t)).join('')}`;
}

export function visibleColour(nm, visible) {
  if (nm < visible[0] || nm > visible[1]) return null;
  return interpolateStops(nm);
}
