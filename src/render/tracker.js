export function createTracker() {
  let resources = [];

  function track(resource) {
    resources.push(resource);
    return resource;
  }

  function disposeAll() {
    const pending = resources;
    resources = [];
    for (const resource of pending) resource.dispose();
  }

  return Object.freeze({ track, disposeAll });
}
