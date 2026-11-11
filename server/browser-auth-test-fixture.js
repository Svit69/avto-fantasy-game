export function createBrowserAuthFixture(url = "https://example.com/") {
  const keys = ["window", "sessionStorage", "fetch"];
  const originals = new Map(keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const values = new Map(); const requests = []; let responder = () => new Response('{"userId":"2","managerName":"Manager"}');
  const window = { location: new URL(url), history: { replaceState: (state, title, path) => { window.location = new URL(path, window.location); } } };
  Object.defineProperty(globalThis, "window", { configurable: true, writable: true, value: window });
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
    getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) } });
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: async (target, options) => { requests.push({ target, options }); return responder(target, options); } });
  return { window, values, requests, respondWith: (next) => { responder = next; },
    blockStorage: () => Object.defineProperty(globalThis, "sessionStorage", { configurable: true, get() { throw Error("storage_denied"); } }),
    close: () => { for (const [key, descriptor] of originals) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } } };
}
