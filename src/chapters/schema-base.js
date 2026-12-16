export const GRADES = Object.freeze(['documented', 'told']);

export const at = (value) => (value !== null && typeof value === 'object' ? value : {});
export const isText = (value) => typeof value === 'string' && value.trim() !== '';
export const isBoolean = (value) => typeof value === 'boolean';

export function check(path, value, isValid) {
  if (isValid(value)) return [];
  const reason = value === undefined ? 'missing' : `invalid ${JSON.stringify(value)}`;
  return [`${path}: ${reason}`];
}

export function checkOptional(path, value, isValid) {
  return value === undefined ? [] : check(path, value, isValid);
}

function checkDuplicateIds(name, list) {
  const ids = list.map((entry) => at(entry).id).filter((id) => id !== undefined);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  return [...new Set(duplicates)].map((id) => `${name}: duplicate id ${JSON.stringify(id)}`);
}

export function checkList(name, value, checkEntry, min) {
  if (!Array.isArray(value)) return [`${name}: missing`];
  const tooFew = value.length < min ? [`${name}: needs at least ${min}`] : [];
  const entries = value.flatMap((entry, index) => checkEntry(`${name}[${index}]`, entry));
  return [...tooFew, ...checkDuplicateIds(name, value), ...entries];
}
