import { AuthProfileCache } from "./AuthProfileCache.js";
import { CapacityAwareApiRequest } from "./CapacityAwareApiRequest.js";
import { TelegramProfileFormatter } from "./TelegramProfileFormatter.js";
import { WebLoginAuthorizationService } from "./WebLoginAuthorizationService.js";
import { BrowserSessionState } from "./BrowserSessionState.js";
import { TelegramLaunchContextReader } from "./TelegramLaunchContextReader.js";

export class TelegramAuthorizationService {
  constructor(profileCache = new AuthProfileCache(), formatter = new TelegramProfileFormatter(), webLoginService = new WebLoginAuthorizationService(profileCache)) {
    Object.assign(this, { profileCache, formatter, webLoginService });
  }

  async verifyAuthorization() {
    const webLoginStatus = await this.webLoginService.verifyAuthorizationFromUrl();
    if (webLoginStatus) return webLoginStatus;
    const webApp = window.Telegram?.WebApp;
    try { webApp?.ready?.(); } catch {}
    const telegramProfile = this.formatter.createProfileFromTelegramUser(webApp?.initDataUnsafe?.user);
    const initData = new TelegramLaunchContextReader().readInitData();
    if (initData) {
      new BrowserSessionState().removeValue("avto-fantasy-web-login");
      return this.#requestVerifiedProfile(initData, telegramProfile);
    }
    return await this.webLoginService.verifyStoredAuthorization?.() || { authorized: false, reason: "no_telegram_context", profile: telegramProfile };
  }

  async #requestVerifiedProfile(initData, telegramProfile) {
    try {
      const response = await new CapacityAwareApiRequest().fetchResponse(`/api/telegram-auth?stamp=${Date.now()}`, { method: "POST", body: initData });
      if (!response.ok) return { authorized: false, reason: [401, 403].includes(response.status) ? "invalid_init_data" : "network_error", profile: telegramProfile };
      const profile = this.#selectDisplayProfile(await response.json(), telegramProfile);
      this.profileCache.saveProfile(profile); return { authorized: true, profile };
    } catch {
      return { authorized: false, reason: "network_error", profile: telegramProfile };
    }
  }

  #selectDisplayProfile(verifiedProfile, telegramProfile) {
    const verifiedName = verifiedProfile.managerName || "Менеджер";
    if (this.formatter.isFallbackProfile(telegramProfile)) return { ...verifiedProfile, managerName: verifiedName };
    return { ...verifiedProfile, managerName: telegramProfile.managerName };
  }
}
