import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs/promises";
import { ServerNotificationFactory } from "./ServerNotificationFactory.js";
import { createOperationsTestWorkspace } from "./operations-test-workspace.js";
const workspace = await createOperationsTestWorkspace();
const configuration = { STORAGE_DRIVER: "json", RUNTIME_STATE_DIRECTORY: workspace.directory, DAILY_POINTS_NOTIFICATIONS_ENABLED: "true",
  USER_DATABASE_PATH: "storage/users.json", ROSTER_DATABASE_PATH: "storage/rosters.json", PLAYER_DATABASE_PATH: "storage/players.json",
  CALENDAR_DATABASE_PATH: "storage/calendar.json", KHL_DATABASE_PATH: "storage/matches.json", NOTIFICATION_DATABASE_PATH: "storage/sent.json" };
const previous = Object.fromEntries(Object.keys(configuration).map((key) => [key, process.env[key]])); Object.assign(process.env, configuration);
try {
  const directory = path.join(workspace.directory, "storage"); await fs.mkdir(directory);
  const now = Date.parse("2026-12-01T18:00:00Z"), month = "November";
  const match = { id: "daily-test", tourId: "november-daily", khlGameId: "999999", league: "КХЛ", homeTeam: "Автомобилист", awayTeam: "Трактор", startsAt: "2026-11-30T15:00:00Z" };
  const data = { users: { users: [1, 2].map((id) => ({ id: String(id), name: "Manager", status: "active" })) },
    rosters: { rosters: [1, 2].map((id) => ({ userId: id, month, status: "confirmed", slots: [{ playerId: "p" }] })) },
    players: { players: [{ id: "p", firstName: "Test", lastName: "Player", team: "Автомобилист" }] },
    calendar: { tours: [{ id: match.tourId, month, deadlineAt: "2026-11-01T10:00:00Z" }], matches: [match] },
    matches: { matches: [{ ...match, gameId: "999999", scheduledAt: match.startsAt, status: "finished" }], playerStats: [{ matchId: match.id, playerId: "p", assists: 1, fantasyPoints: 30 }] } };
  for (const [file, document] of Object.entries(data)) await fs.writeFile(path.join(directory, `${file}.json`), JSON.stringify(document));
  let sends = 0;
  const bot = { callMethod: async (method, payload) => { sends++; assert.equal(method, "sendMessage"); assert.match(payload.text, /30\.11\.2026/); assert.match(payload.text, /30 ИО/); return Response.json({ ok: true }); } };
  const factory = new ServerNotificationFactory(workspace.directory, bot, { info() {}, warn() {} });
  assert.equal((await factory.createDailyPlayerPointsNotificationWorker().processDueNotifications(now)).sent, 2);
  assert.equal((await factory.createDailyPlayerPointsNotificationWorker().processDueNotifications(now + 60000)).skipped, 2);
  assert.equal(sends, 2, "Late daily reports must survive recreated workers without duplicates");
} finally {
  for (const [key, value] of Object.entries(previous)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
  await workspace.close();
}
console.log("Daily production factory, late import window, numeric user IDs and durable delivery receipts self-test passed");
