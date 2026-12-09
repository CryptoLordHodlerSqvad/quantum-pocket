import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Points,
  PointsMaterial,
} from 'three';

const XYZ = 3;

export function createPointsObject(max) {
  const positions = new BufferAttribute(new Float32Array(max * XYZ), XYZ);
  const colors = new BufferAttribute(new Float32Array(max * XYZ), XYZ);
  positions.setUsage(DynamicDrawUsage);
  colors.setUsage(DynamicDrawUsage);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', colors);
  geometry.setDrawRange(0, 0);

  const material = new PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true });
  const points = new Points(geometry, material);

  let count = 0;

  function append(batchPositions, batchColors) {
    const added = Math.min(batchPositions.length / XYZ, max - count);
    const offset = count * XYZ;
    const length = added * XYZ;
    positions.array.set(batchPositions.subarray(0, length), offset);
    colors.array.set(batchColors.subarray(0, length), offset);
    positions.addUpdateRange(offset, length);
    colors.addUpdateRange(offset, length);
    positions.needsUpdate = true;
    colors.needsUpdate = true;
    count += added;
    geometry.setDrawRange(0, count);
  }

  function reset() {
    count = 0;
    geometry.setDrawRange(0, 0);
  }

  return Object.freeze({ points, append, reset, count: () => count });
}

export function disposeObject(object) {
  object.geometry.dispose();
  object.material.dispose();
}
