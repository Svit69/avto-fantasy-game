import { RosterSubmissionApiClient } from "./RosterSubmissionApiClient.js";

export class StartupRosterApiClient extends RosterSubmissionApiClient {
  #startupLoads = new Map();
  #startupActive = true;

  async loadSavedRoster(month) {
    if (!this.#startupActive) return super.loadSavedRoster(month);
    if (!this.#startupLoads.has(month)) this.#startupLoads.set(month, super.loadSavedRoster(month));
    const request = this.#startupLoads.get(month);
    try { return JSON.parse(JSON.stringify(await request)); }
    catch (error) {
      if (this.#startupLoads.get(month) === request) this.#startupLoads.delete(month);
      throw error;
    }
  }

  finishStartupLoading() {
    this.#startupActive = false;
    this.#startupLoads.clear();
  }

  async submitConfirmedRoster(slots, month) {
    this.finishStartupLoading();
    return super.submitConfirmedRoster(slots, month);
  }
}
