export class TelegramRuntimeReadiness {
  prepareRuntime() {
    const notifyReady = () => { try { window.Telegram?.WebApp?.ready?.(); } catch {} };
    notifyReady();
    document.querySelector("[data-telegram-sdk]")?.addEventListener("load", notifyReady, { once: true });
  }
}
