import { BrowserSessionState } from "./BrowserSessionState.js";

export class AuthProfileCache {
  constructor(storageKey = "avto-fantasy-profile") {
    this.storageKey = storageKey;
  }

  saveProfile(profile) {
    new BrowserSessionState().writeValue(this.storageKey, JSON.stringify(profile));
  }

  loadProfile() {
    try {
      return JSON.parse(new BrowserSessionState().readValue(this.storageKey) || "null");
    } catch {
      return null;
    }
  }
  clearProfile() { new BrowserSessionState().removeValue(this.storageKey); }
}
