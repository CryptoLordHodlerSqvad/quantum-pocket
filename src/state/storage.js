export function safeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export async function requestPersistence(nav) {
  try {
    await nav.storage?.persist?.();
  } catch {
    return;
  }
}
