import assert from "node:assert/strict";
import { createRosterPriceHttpFixture } from "./roster-prices-http-fixture.js";
import { UserEntity } from "./UserEntity.js";

const previousAdminIds = process.env.TELEGRAM_ADMIN_IDS, originalFetch = globalThis.fetch;
process.env.TELEGRAM_ADMIN_IDS = "1";
const fixture = await createRosterPriceHttpFixture(), deliveries = [];
globalThis.fetch = async (url, options) => {
  if (!String(url).startsWith("https://api.telegram.org/")) return originalFetch.call(globalThis, url, options);
  deliveries.push({ method: String(url).split("/").at(-1), ...JSON.parse(options.body) });
  return new Response(JSON.stringify({ ok: true, result: { message_id: deliveries.length } }));
};
try {
  await fixture.storage.createUserRepository().upsertUser(new UserEntity({ id: "2", name: "Desktop manager", status: "active" }));
  const webhook = async (update) => {
    const headers = { "Content-Type": "application/json" };
    if (process.env.TELEGRAM_WEBHOOK_SECRET) headers["x-telegram-bot-api-secret-token"] = process.env.TELEGRAM_WEBHOOK_SECRET;
    const response = await fetch(`${fixture.origin}/api/telegram-webhook`, { method: "POST", headers, body: JSON.stringify(update) });
    assert.equal(response.status, 200); return response.json();
  };
  const message = (update_id, text) => ({ update_id, message: { text, chat: { id: 2, type: "private" }, from: { id: 2 } } });
  await webhook(message(101, "Обратная связь")); await webhook(message(102, "Не открывается приложение на ПК"));
  const notification = deliveries.find((item) => item.chat_id === "1" && item.reply_markup?.inline_keyboard);
  const button = notification.reply_markup.inline_keyboard.flat().find((item) => item.callback_data.startsWith("feedback:browser:"));
  assert.equal(button.callback_data, "feedback:browser:2");
  const callback = (id, userId) => ({ update_id: id, callback_query: { id: String(id), data: button.callback_data,
    from: { id: userId }, message: { chat: { id: userId, type: "private" }, message_id: 1 } } });
  const update = callback(103, 1), confirmation = await webhook(update);
  assert.ok(!JSON.stringify(confirmation).includes("web_login"));
  const access = deliveries.find((item) => item.chat_id === "2" && item.reply_markup?.inline_keyboard);
  const token = new URL(access.reply_markup.inline_keyboard[0][0].url).searchParams.get("web_login");
  assert.ok(token); assert.ok(access.text.includes(token));
  const auth = await fetch(`${fixture.origin}/api/telegram-auth`, { headers: { "x-web-login": token } });
  assert.equal(auth.status, 200); assert.equal((await auth.json()).userId, "2");
  const count = deliveries.filter((item) => item.method === "sendMessage").length;
  await webhook(update); await webhook(callback(104, 2));
  assert.equal(deliveries.filter((item) => item.method === "sendMessage").length, count);
  console.log("Telegram browser repair HTTP authorization, recipient binding, webhook deduplication and admin access self-test passed");
} finally {
  globalThis.fetch = originalFetch; await fixture.close();
  if (previousAdminIds === undefined) delete process.env.TELEGRAM_ADMIN_IDS; else process.env.TELEGRAM_ADMIN_IDS = previousAdminIds;
}
