import assert from "node:assert/strict";
import { OnboardingProgressStore } from "../src/services/OnboardingProgressStore.js";
import { RosterAssetPreloader } from "../src/services/RosterAssetPreloader.js";

const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const originalImage = Object.getOwnPropertyDescriptor(globalThis, "Image");
try {
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new DOMException("denied", "SecurityError"); } });
  const store = new OnboardingProgressStore("startup-test");
  assert.equal(store.isOnboardingCompleted(), false);
  store.markOnboardingCompleted(); assert.equal(store.isOnboardingCompleted(), true);
  let images = 0;
  Object.defineProperty(globalThis, "Image", { configurable: true, value: class {
    constructor() { images++; }
    decode() { return new Promise(() => {}); }
  } });
  const preloader = new RosterAssetPreloader(5), roster = { getSlots: () => [] };
  await preloader.preloadRosterVisualAssets(roster);
  assert.equal(images, 2);
  await preloader.preloadRosterVisualAssets(roster);
  assert.equal(images, 4, "Timed-out images can be requested again; optional image hangs do not block startup");
} finally {
  for (const [key, descriptor] of [["localStorage", originalStorage], ["Image", originalImage]]) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
  }
}
console.log("Startup restricted local storage and nonblocking image preload self-test passed");
