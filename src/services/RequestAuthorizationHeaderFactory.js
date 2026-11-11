import { BrowserSessionState } from "./BrowserSessionState.js";
import { TelegramLaunchContextReader } from "./TelegramLaunchContextReader.js";

export class RequestAuthorizationHeaderFactory {
  constructor(webTokenKey = "avto-fantasy-web-login") {
    this.webTokenKey = webTokenKey;
  }

  createAuthorizationHeaders() {
    const webToken = new BrowserSessionState().readValue(this.webTokenKey);
    if (webToken) return { "x-web-login": webToken };
    const telegramInitData = new TelegramLaunchContextReader().readInitData();
    return telegramInitData ? { "x-telegram-init-data": telegramInitData } : {};
  }

  createJsonHeaders() {
    return { "Content-Type": "application/json; charset=utf-8", ...this.createAuthorizationHeaders() };
  }
}
