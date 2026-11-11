import { CapacityAwareApiRequest } from "./CapacityAwareApiRequest.js";
import { BrowserSessionState } from "./BrowserSessionState.js";
export class WebLoginAuthorizationService {
  constructor(profileCache, tokenKey = "avto-fantasy-web-login") {
    Object.assign(this, { profileCache, tokenKey });
  }

  async verifyAuthorizationFromUrl() {
    const token = new URLSearchParams(window.location.search).get("web_login");
    return token ? this.#verifyToken(token, true) : null;
  }
  async verifyStoredAuthorization() {
    const token = new BrowserSessionState().readValue(this.tokenKey);
    return token ? this.#verifyToken(token, false) : null;
  }
  async #verifyToken(token, fromUrl) {
    try {
      const response = await new CapacityAwareApiRequest().fetchResponse(`/api/telegram-auth?stamp=${Date.now()}`, { cache: "no-store", headers: { "x-web-login": token } });
      if (!response.ok) {
        if (![401, 403].includes(response.status)) return { authorized: false, reason: "network_error" };
        if (fromUrl) this.#removeTokenFromUrl();
        return this.#createRejectedStatus("invalid_web_login");
      }
      const profile = await response.json();
      if (!profile?.userId) throw new Error("invalid_auth_profile");
      new BrowserSessionState().writeValue(this.tokenKey, token);
      this.profileCache.saveProfile(profile);
      if (fromUrl) this.#removeTokenFromUrl();
      return { authorized: true, profile };
    } catch {
      return { authorized: false, reason: "network_error" };
    }
  }

  #createRejectedStatus(reason) {
    new BrowserSessionState().removeValue(this.tokenKey); this.profileCache.clearProfile?.();
    return { authorized: false, reason };
  }

  #removeTokenFromUrl() {
    const url = new URL(window.location.href);
    url.searchParams.delete("web_login");
    try { window.history.replaceState({}, "", url.pathname + url.search + url.hash); } catch {}
  }
}
