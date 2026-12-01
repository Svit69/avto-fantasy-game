import { StandingsApiClient } from "../services/StandingsApiClient.js";
import { StandingsModalView } from "../views/StandingsModalView.js";
import { ApplicationViewFactory } from "../services/ApplicationViewFactory.js";
import { ManagerRosterPreviewView } from "../views/ManagerRosterPreviewView.js";
import { StandingsModalLoader } from "./StandingsModalLoader.js";

export class StandingsController {
  constructor(rootElement, getSelectedMonth, players = [], apiClient = new StandingsApiClient(), modalView = new StandingsModalView()) {
    Object.assign(this, { rootElement, getSelectedMonth, players, apiClient, modalView, previewView: new ManagerRosterPreviewView(), standings: null });
    this.loader = new StandingsModalLoader(apiClient, modalView, () => this.#getRoot(), (standings) => { this.standings = standings; this.#renderStandings(); });
  }

  connectStandingsActions() {
    this.rootElement.addEventListener("click", (event) => this.#handleStandingsAction(event));
  }
  async #handleStandingsAction(event) {
    const scope = event.target.closest("[data-standings-scope]");
    if (scope) return this.loader.loadMonth(this.getSelectedMonth(), scope.dataset.standingsScope);
    if (event.target.closest("[data-open-standings]")) return this.#openStandings();
    if (event.target.closest("[data-retry-standings]")) return this.#openStandings();
    if (event.target.closest("[data-more-standings]")) return this.loader.loadNextPage(this.standings);
    if (event.target.closest("[data-close-standings]")) return this.#closeStandings();
    if (event.target.closest("[data-back-standings]")) return this.#renderStandings();
    if (event.target.closest("[data-view-manager-roster]")) return this.#openManagerRoster(event);
  }
  #openStandings() {
    document.body.classList.add("is-standings-open");
    this.standings = null;
    return this.loader.loadMonth(this.getSelectedMonth());
  }
  #renderStandings() { if (this.standings) this.#getRoot().innerHTML = this.modalView.render(this.standings); }

  #closeStandings() {
    this.loader.cancel();
    document.body.classList.remove("is-standings-open");
    this.#getRoot().innerHTML = "";
  }

  #openManagerRoster(event) {
    const userId = event.target.closest("[data-view-manager-roster]").dataset.viewManagerRoster;
    const entry = this.standings?.entries.find((item) => item.userId === userId);
    if (!entry) return;
    this.loader.cancel();
    const viewFactory = new ApplicationViewFactory();
    const lineupView = viewFactory.createDraftFieldView(viewFactory.createRosterSlotDomRenderer()).draftLineupView;
    this.#getRoot().innerHTML = this.previewView.render(entry, this.players, lineupView);
  }

  #getRoot() { return this.rootElement.querySelector("[data-standings-root]"); }
}
