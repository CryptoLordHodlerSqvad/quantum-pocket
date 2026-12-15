export const AID_TOP = 3;

export function aidLevel(tried) {
  return Math.min(tried.length, AID_TOP);
}
