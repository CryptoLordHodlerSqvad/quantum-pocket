import { svgElement } from './chart.js';

const ARROW_HEAD_PX = 9;
const ARROW_HEAD_ANGLE = (30 * Math.PI) / 180;

function armPoint(tip, back, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const length = Math.hypot(back.x, back.y);
  const ux = back.x / length;
  const uy = back.y / length;
  return {
    x: tip.x + ARROW_HEAD_PX * (ux * cos - uy * sin),
    y: tip.y + ARROW_HEAD_PX * (ux * sin + uy * cos),
  };
}

function arrowD(from, to) {
  const back = { x: from.x - to.x, y: from.y - to.y };
  const left = armPoint(to, back, ARROW_HEAD_ANGLE);
  const right = armPoint(to, back, -ARROW_HEAD_ANGLE);
  return `M${from.x} ${from.y}L${to.x} ${to.y}M${left.x} ${left.y}L${to.x} ${to.y}L${right.x} ${right.y}`;
}

export function drawMarks(doc, chart, marks) {
  const [a, b] = marks.plate;
  const plate = svgElement(doc, 'line', {
    x1: chart.toX(a.x),
    y1: chart.toY(a.y),
    x2: chart.toX(b.x),
    y2: chart.toY(b.y),
    class: 'thumb-plate',
  });
  const from = { x: chart.toX(marks.arrow.from.x), y: chart.toY(marks.arrow.from.y) };
  const to = { x: chart.toX(marks.arrow.to.x), y: chart.toY(marks.arrow.to.y) };
  const arrow = svgElement(doc, 'path', { d: arrowD(from, to), class: 'thumb-arrow' });
  chart.element.append(plate, arrow);
}
