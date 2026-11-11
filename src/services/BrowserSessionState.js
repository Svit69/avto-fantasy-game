export class BrowserSessionState {
  static #fallback = new WeakMap();
  #memory() {
    const context = globalThis.window || globalThis;
    if (!BrowserSessionState.#fallback.has(context)) BrowserSessionState.#fallback.set(context, new Map());
    return BrowserSessionState.#fallback.get(context);
  }
  readValue(key) {
    if (this.#memory().has(key)) return this.#memory().get(key);
    try { return globalThis.sessionStorage.getItem(key); } catch { return null; }
  }
  writeValue(key, value) {
    this.#memory().set(key, String(value));
    try { globalThis.sessionStorage.setItem(key, String(value)); } catch {}
  }
  removeValue(key) {
    this.#memory().set(key, null);
    try { globalThis.sessionStorage.removeItem(key); } catch {}
  }
}
