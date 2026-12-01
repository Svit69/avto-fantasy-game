import fs from "node:fs/promises";
import { RuntimeStateStore } from "./RuntimeStateStore.js";
import { DailyDigestTimePolicy } from "./DailyDigestTimePolicy.js";
export class NotificationUserAudit {
  constructor(storage, store = new RuntimeStateStore()) { Object.assign(this, { storage, store }); }
  async readReport(userId, now = Date.now()) {
    const user = await this.storage.createUserRepository().findUserById(userId);
    const rosters = (await this.storage.createRosterRepository().listRosters()).filter((roster) => String(roster.userId) === String(userId));
    const receipts = await this.storage.createNotificationSentRepository().listNotificationsByUser(userId);
    const attempts = [];
    let names = [];
    try { names = await fs.readdir(this.store.directory); } catch (error) { if (error.code !== "ENOENT") throw error; }
    for (const name of names.filter((name) => /^(text|video)-delivery-[a-f0-9]+\.json$/.test(name))) {
      const state = await this.store.readState(name);
      if (String(state?.userId) === String(userId)) attempts.push(state);
    }
    const history = await this.store.readState("player-video-history.json");
    return { userId: String(userId), registered: Boolean(user), status: user?.status,
      dailyWindow: new DailyDigestTimePolicy().createDueWindow(now), dailyTimeZone: "Europe/Moscow", dailyEnabled: process.env.DAILY_POINTS_NOTIFICATIONS_ENABLED !== "false",
      prizeRecipients: "top_three_places_including_ties", resultsActivatedAt: (await this.store.readState("tour-results-activation.json"))?.activatedAt,
      rosters: rosters.map((roster) => ({ month: roster.month, status: roster.status, selectedPlayers: roster.slots?.length || 0 })),
      sentNotifications: receipts.slice(-40), recentAttempts: attempts.sort((a, b) => String(b.updatedAt || b.attemptedAt).localeCompare(String(a.updatedAt || a.attemptedAt))).slice(0, 40),
      previouslyReservedVideos: Object.keys(history?.users?.[String(userId)] || {}).length };
  }
}
