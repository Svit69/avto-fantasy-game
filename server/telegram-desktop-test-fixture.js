import { TelegramSupportControllerFactory } from "./TelegramSupportControllerFactory.js";
import { TelegramMiniAppReplyService } from "./TelegramMiniAppReplyService.js";
import { TelegramWebhookReplyFactory } from "./TelegramWebhookReplyFactory.js";
import { TelegramWebhookReplyRouter } from "./TelegramWebhookReplyRouter.js";
import { AuthorizedTelegramAppUrlFactory } from "./AuthorizedTelegramAppUrlFactory.js";
import { WebLoginTokenService } from "./WebLoginTokenService.js";

export function createTelegramDesktopFixture() {
  const users = new Map([["1", { id: "1", status: "active", name: "Admin" }], ["2", { id: "2", status: "active", name: "Manager" }],
    ["3", { id: "3", status: "pending" }], ["4", { id: "4", status: "blocked" }]]);
  const userRepository = { findUserById: async (id) => users.get(String(id)) || null };
  const messages = []; const methods = []; let delivery = { ok: true };
  const botClient = { callMethod: async (method, payload) => { methods.push({ method, payload }); },
    callJson: async (method, payload) => { messages.push({ method, ...payload }); if (delivery instanceof Error) throw delivery; return delivery; } };
  const tokenService = new WebLoginTokenService("desktop-test-secret"); const appUrl = "https://example.com/";
  const logger = { info() {}, warn() {} }; const replyFactory = new TelegramWebhookReplyFactory();
  const miniAppReplyService = new TelegramMiniAppReplyService({ appUrl, appUrlFactory: new AuthorizedTelegramAppUrlFactory(tokenService), replyFactory, botClient, logger });
  const previous = process.env.TELEGRAM_ADMIN_IDS; process.env.TELEGRAM_ADMIN_IDS = "1";
  let support;
  try { support = new TelegramSupportControllerFactory().createController({ botClient, appUrl, userRepository, tokenService, miniAppReplyService, logger }); }
  finally { if (previous === undefined) delete process.env.TELEGRAM_ADMIN_IDS; else process.env.TELEGRAM_ADMIN_IDS = previous; }
  const router = new TelegramWebhookReplyRouter({ botClient, userRepository, replyFactory, miniAppReplyService, supportController: support,
    adminPanel: { createReply: async () => null }, logger, summarizer: { summarizeUpdate: () => ({}) } });
  const message = (text, id = 2, chatId = id) => ({ message: { text, from: { id, first_name: "Manager" }, chat: { id: chatId, type: chatId === id ? "private" : "group" } } });
  const callback = (data, id = 1, chatId = id) => ({ callback_query: { id: "callback", data, from: { id }, message: { chat: { id: chatId, type: chatId === id ? "private" : "group" } } } });
  return { users, messages, methods, router, support, tokenService, miniAppReplyService, message, callback, setDelivery: (value) => { delivery = value; } };
}
