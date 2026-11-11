export class TelegramLaunchContextReader {
  readInitData() {
    const webApp = globalThis.window?.Telegram?.WebApp;
    if (typeof webApp?.initData === "string" && webApp.initData) return webApp.initData;
    const fragment = globalThis.window?.location?.hash || "";
    return new URLSearchParams(fragment.replace(/^#/, "")).get("tgWebAppData") || "";
  }
}
