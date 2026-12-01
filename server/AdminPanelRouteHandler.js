import { AdminRosterReportController } from "./AdminRosterReportController.js";
export class AdminPanelRouteHandler {
  constructor(dependencies) { Object.assign(this, dependencies); }
  async executeRoute(source) {
    this.stateStore?.clearState(source.chatId);
    const route = source.route;
    if (route.type.startsWith("competition")) return this.competitionController.executeRoute(source);
    if (route.type === "menu") return this.pendingActionController.renderMenuAndClearState(source.chatId);
    if (route.type === "cancel") return this.pendingActionController.cancelPendingAction(source.chatId);
    if (route.type === "users") return this.view.renderUsers(source.chatId, await this.userRepository.listUsers());
    if (route.type === "rosters") return new AdminRosterReportController(this).renderReport(source.chatId, route.playerId, Number(route.value || 0));
    if (["players", "player_team", "player_group"].includes(route.type)) return this.playerDirectoryController.executeRoute(source);
    if (route.type.startsWith("video_")) return this.playerVideoController.executeRoute(source);
    if (route.type === "player") return this.view.renderPlayer(source.chatId, await this.playerCatalogRepository.findPlayerById(route.playerId));
    if (route.type === "price") return this.#requestPriceInput(source.chatId, route.playerId);
    if (route.type.startsWith("price_review")) return this.priceReviewController.executeRoute(source);
    if (route.type === "team") return this.#requestTeamInput(source.chatId, route.playerId);
    if (route.type.startsWith("vhl_online")) return this.vhlOnlineRouteHandler.executeRoute(source);
    if (route.type === "protocol") return this.protocolView.renderLeaguePrompt(source.chatId);
    if (route.type === "protocol_league") return this.#requestProtocolFile(source.chatId, route.playerId);
    if (route.type === "custom_team") return this.#requestCustomTeamInput(source.chatId, route.playerId);
    if (route.type === "set_team") return this.mutationService.updatePlayerTeam(source.chatId, route.playerId, this.#resolveTeamName(route.value));
    if (route.type === "leave") return this.mutationService.markPlayerLeftGame(source.chatId, route.playerId);
    return null;
  }
  renderAccessDenied(chatId) { return this.view.renderAccessDenied(chatId); }
  async handlePendingInput(source) {
    if (source.pending.type === "player_video_note") return this.playerVideoController.handlePendingInput(source);
    if (source.pending.type === "price") return this.mutationService.updatePlayerPrice(source.chatId, source.pending.playerId, Number(source.text));
    if (source.pending.type === "team") return this.mutationService.updatePlayerTeam(source.chatId, source.pending.playerId, source.text.trim());
    if (source.pending.type === "protocol") return this.protocolImportService.importProtocolDocument(source);
    return source.pending.type === "vhl_online_protocol" ? this.vhlOnlineRouteHandler.handlePendingInput(source) : null;
  }
  async #requestPriceInput(chatId, playerId) {
    const player = await this.playerCatalogRepository.findPlayerById(playerId);
    if (!player) return this.view.renderNotFound(chatId);
    this.stateStore.waitForPrice(chatId, playerId); return this.view.renderPricePrompt(chatId, player);
  }
  async #requestTeamInput(chatId, playerId) {
    const player = await this.playerCatalogRepository.findPlayerById(playerId);
    return player ? this.view.renderTeamPrompt(chatId, player) : this.view.renderNotFound(chatId);
  }
  async #requestCustomTeamInput(chatId, playerId) {
    const player = await this.playerCatalogRepository.findPlayerById(playerId);
    if (!player) return this.view.renderNotFound(chatId);
    this.stateStore.waitForTeam(chatId, playerId); return this.view.renderTeamPrompt(chatId, player);
  }
  #requestProtocolFile(chatId, league) { this.stateStore.waitForProtocol(chatId, league); return this.protocolView.renderFilePrompt(chatId, league); }
  #resolveTeamName(teamCode) { return { avto: "Автомобилист", gornyak: "Горняк-УГМК", mhk_auto: "МХК Авто" }[teamCode] || teamCode; }
}
