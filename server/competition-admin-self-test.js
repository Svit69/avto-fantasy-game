import assert from "node:assert/strict";
import { AdminCompetitionController } from "./AdminCompetitionController.js";
import { AdminCompetitionDirectoryView } from "./AdminCompetitionDirectoryView.js";
import { AdminRouteParser } from "./AdminRouteParser.js";
import { CompetitionGroupPolicy } from "./CompetitionGroupPolicy.js";
import { CALENDAR_TOURS } from "../src/data/calendarSeed.js";
const users = [{ id: "1", name: "Admin" }, { id: "2", name: "Employee", competitionGroup: "staff" }];
let reads = 0;
const repository = { async listUsers() { reads++; return users; }, async findUserById(id) { return users.find((user) => user.id === id); } };
const reports = { async loadMonthlyReport(month, scope) { assert.equal(scope, "all"); return { entries: users.map((user, index) => ({ ...user, userId: user.id, place: index + 1, points: 10 })) }; } };
const controller = new AdminCompetitionController({ userRepository: repository, policy: new CompetitionGroupPolicy(["1"]), reports,
  calendarRepository: { async listCalendar() { return { tours: CALENDAR_TOURS }; } } });
const execute = (route, userId = "1", chatId = userId) => controller.executeRoute({ route, userId, chatId });
assert.ok(!(await execute({ type: "competition_users", playerId: "staff" }, "2")).reply_markup.inline_keyboard.flat().some((button) => button.callback_data === "admin:competition_user:1"));
await execute({ type: "competition_users", playerId: "staff" }, "1", "-100"); assert.equal(reads, 0);
const menu = await execute({ type: "competition" }); assert.equal(menu.reply_markup.inline_keyboard.length, 6);
const list = await execute({ type: "competition_users", playerId: "staff", value: "0" });
assert.equal(list.reply_markup.inline_keyboard.filter((row) => row[0].callback_data.startsWith("admin:competition_user:")).length, 2);
const admin = await execute({ type: "competition_user", playerId: "1" });
assert.ok(!JSON.stringify(admin).includes("admin:competition_move:"));
const forged = await execute({ type: "competition_apply", playerId: "1", value: "public:staff" });
assert.ok(!JSON.stringify(forged).includes("admin:competition_move:"));
const confirmation = await execute({ type: "competition_move", playerId: "2", value: "public" });
assert.equal(confirmation.reply_markup.inline_keyboard[0][0].callback_data, "admin:competition_apply:2:public:staff");
const parser = new AdminRouteParser();
assert.equal(parser.parseUpdate({ message: { text: "/participant@bot 2", chat: { id: 1 }, from: { id: 1 } } }).route.playerId, "2");
const combined = await execute({ type: "competition_table", playerId: "all", value: `${CALENDAR_TOURS[0].id}:0` });
assert.ok(combined.text.includes("ID: 1")); assert.ok(combined.text.includes("ID: 2"));
const view = new AdminCompetitionDirectoryView();
const messages = [menu, list, combined, confirmation, view.renderTransfer(1, { id: "12345678901234567890", name: "Test" }, "public", "staff")];
for (const scope of ["public", "staff", "all"]) messages.push(await execute({ type: "competition_tours", playerId: scope }));
messages.push(view.renderUsers(1, Array.from({ length: 40 }, (_, index) => ({ id: String(index + 1), name: "Я".repeat(200) })), "staff", 1));
for (const message of messages) {
  assert.ok(message.text.length < 4096);
  for (const button of message.reply_markup.inline_keyboard.flat()) assert.ok(Buffer.byteLength(button.callback_data) <= 64);
}
console.log("Competition admin private access, navigation, transfer confirmation and Telegram limits self-test passed");
