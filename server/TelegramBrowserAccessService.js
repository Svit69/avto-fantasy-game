import { AuthorizedTelegramAppUrlFactory } from "./AuthorizedTelegramAppUrlFactory.js";
import { TelegramFallbackLinkView } from "./TelegramFallbackLinkView.js";

export class TelegramBrowserAccessService {
  constructor({ appUrl, userRepository, tokenService, view = new TelegramFallbackLinkView() }) { Object.assign(this, { appUrl, userRepository, tokenService, view }); }
  async createAccessMessage(userId) {
    if (!/^[1-9]\d{0,19}$/.test(String(userId)) || !this.tokenService.hasSecret()) return null;
    const user = await this.userRepository.findUserById(userId);
    if (user?.status !== "active" || String(user.id) !== String(userId)) return null;
    const url = new AuthorizedTelegramAppUrlFactory(this.tokenService).createAuthorizedAppUrl(this.appUrl, user);
    return this.view.renderFallbackLink(user.id, url);
  }
}
