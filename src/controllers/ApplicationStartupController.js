export class ApplicationStartupController {
  constructor(rootElement, shellRenderer) { Object.assign(this, { rootElement, shellRenderer }); }
  async initialize(initializeAuthorizedApplication) {
    this.shellRenderer.renderApplicationShell(this.rootElement);
    try { await initializeAuthorizedApplication(); this.shellRenderer.completeLoading(); }
    catch (error) {
      console.warn("application_startup_failed", { code: /^[a-z_]+$/.test(error?.message || "") ? error.message : "startup_failed", statusCode: error?.statusCode || null });
      this.shellRenderer.failLoading();
    }
  }
}
