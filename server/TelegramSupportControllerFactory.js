import { TelegramFeedbackController } from "./TelegramFeedbackController.js";
import { TelegramFallbackLinkController } from "./TelegramFallbackLinkController.js";
import { TelegramFallbackLinkView } from "./TelegramFallbackLinkView.js";
import { TelegramSupportController } from "./TelegramSupportController.js";
import { TelegramBrowserAccessService } from "./TelegramBrowserAccessService.js";
import { TelegramApplicationLaunchController } from "./TelegramApplicationLaunchController.js";
import { TelegramAdminBrowserAccessController } from "./TelegramAdminBrowserAccessController.js";

export class TelegramSupportControllerFactory {
  createController({ botClient, appUrl, userRepository, tokenService, miniAppReplyService, logger }) {
    const adminIds = (process.env.TELEGRAM_ADMIN_IDS || "").split(",");
    const feedbackController = new TelegramFeedbackController({ botClient, logger, adminIds, userRepository });
    const view = new TelegramFallbackLinkView(botClient);
    const browserAccessService = new TelegramBrowserAccessService({ appUrl, userRepository, tokenService, view });
    return new TelegramSupportController({ feedbackController,
      fallbackLinkController: new TelegramFallbackLinkController({ browserAccessService, view }),
      applicationLaunchController: new TelegramApplicationLaunchController({ userRepository, miniAppReplyService, registrationView: view }),
      adminBrowserAccessController: new TelegramAdminBrowserAccessController({ botClient, browserAccessService, adminIds, stateStore: feedbackController.stateStore, logger }) });
  }
}
