export class OnboardingProgressStore {
  constructor(userId = "guest", storagePrefix = "avto-fantasy-onboarding-completed") {
    this.storageKey = `${storagePrefix}-${userId}`;
  }

  isOnboardingCompleted() {
    try { return localStorage.getItem(this.storageKey) === "yes"; } catch { return Boolean(this.completed); }
  }

  markOnboardingCompleted() {
    this.completed = true;
    try { localStorage.setItem(this.storageKey, "yes"); } catch {}
  }
}
