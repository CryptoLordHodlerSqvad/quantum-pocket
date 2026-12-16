import { slotBox, partPaths, callout, dimension, svgNode } from './schematic-draw.js';
import { formatList } from '../i18n/format.js';

export function numberedParts(schematic, bench, places) {
  const list = [];
  for (const slot of places) {
    const id = bench[slot];
    if (!id) continue;
    for (const part of schematic.instruments[id].parts) {
      list.push({ slot, id, part, n: list.length + 1 });
    }
  }
  return list;
}

function slotState(bench, lit, slot) {
  if (lit.includes(slot)) return 'lit';
  return bench[slot] ? 'mounted' : 'empty';
}

function cmLabel(t, dim) {
  return t('bench.schematicCm', { params: { value: dim.cm } });
}

function mountedNodes(doc, t, schematic, bench, places) {
  const nodes = [];
  for (const slot of places) {
    const id = bench[slot];
    if (!id) continue;
    const { parts, dimensions } = schematic.instruments[id];
    for (const part of parts) nodes.push(...partPaths(doc, part, 'schematic-part'));
    for (const dim of dimensions) nodes.push(dimension(doc, dim, cmLabel(t, dim)));
  }
  return nodes;
}

function printedLabels(t, schematic, bench, places) {
  return places
    .filter((slot) => bench[slot])
    .flatMap((slot) => schematic.instruments[bench[slot]].dimensions.map((dim) => cmLabel(t, dim)));
}

function lengthsText(doc, t, labels) {
  if (labels.length === 0) return '';
  const lang = doc.documentElement?.lang || 'en';
  return t('bench.schematicLengths', { params: { lengths: formatList(lang, labels) } });
}

function ghostNodes(doc, schematic, picked, lit) {
  if (!picked || lit.length === 0) return [];
  const paths = schematic.instruments[picked].parts.flatMap((part) => part.paths);
  return paths.map((d) => svgNode(doc, 'path', { d, class: 'schematic-ghost' }));
}

function legendItems(doc, t, numbered) {
  return numbered.map(({ part, n }) => {
    const item = doc.createElement('li');
    item.value = n;
    item.textContent = t(part.key);
    return item;
  });
}

function taps(element, rects) {
  if (!element.isConnected) return {};
  return Object.fromEntries(
    Object.entries(rects).map(([slot, rect]) => {
      const { x, y, width, height } = rect.getBoundingClientRect();
      return [slot, { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) }];
    }),
  );
}

export function createSchematic({ doc, t, schematic, places, onSlot, depth = null }) {
  const element = doc.createElement('div');
  element.className = 'bench-schematic';
  const svg = svgNode(doc, 'svg', {
    class: 'schematic-svg',
    viewBox: schematic.viewBox.join(' '),
    preserveAspectRatio: 'xMidYMid meet',
    role: 'img',
    'aria-label': t(schematic.label),
    'aria-describedby': 'schematic-lengths',
  });
  const legend = doc.createElement('ol');
  legend.className = 'schematic-legend';
  const scale = doc.createElement('p');
  scale.className = 'schematic-scale';
  scale.textContent = t(schematic.scale);
  const source = doc.createElement('p');
  source.className = 'schematic-source';
  source.textContent = t('bench.schematicSource', { params: { source: schematic.source } });
  const lengths = doc.createElement('p');
  lengths.id = 'schematic-lengths';
  lengths.className = 'visually-hidden';

  const currentDepth = () => (typeof depth === 'function' ? depth() : depth);
  const sourceNodes = () => (currentDepth() === 'enthusiast' || currentDepth() === 'researcher' ? [source] : []);
  element.append(svg, legend, scale, ...sourceNodes(), lengths);

  let last = { bench: {}, picked: null, lit: [] };
  let rects = {};

  function slotNodes(bench, lit) {
    rects = {};
    return places.map((slot) => {
      const box = slotBox(doc, slot, schematic.slots[slot], slotState(bench, lit, slot));
      box.addEventListener('click', () => onSlot(slot));
      rects[slot] = box;
      return box;
    });
  }

  function draw({ bench, picked, lit }) {
    last = { bench, picked, lit };
    const numbered = numberedParts(schematic, bench, places);
    const calloutNodes = numbered.map(({ part, n }) => callout(doc, part.callout, n));
    svg.replaceChildren(
      ...mountedNodes(doc, t, schematic, bench, places),
      ...ghostNodes(doc, schematic, picked, lit),
      ...calloutNodes,
      ...slotNodes(bench, lit),
    );
    legend.replaceChildren(...legendItems(doc, t, numbered));
    element.replaceChildren(svg, legend, scale, ...sourceNodes(), lengths);
    lengths.textContent = lengthsText(doc, t, printedLabels(t, schematic, bench, places));
  }

  function state() {
    const slots = Object.fromEntries(places.map((slot) => [slot, slotState(last.bench, last.lit, slot)]));
    return {
      slots,
      parts: numberedParts(schematic, last.bench, places).map(({ part }) => part.key),
      ghost: last.picked ?? null,
      taps: taps(element, rects),
    };
  }

  return Object.freeze({ element, draw, state });
}
