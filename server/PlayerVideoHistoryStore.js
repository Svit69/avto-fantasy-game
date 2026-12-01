import { AtomicJsonDocumentStore } from "./AtomicJsonDocumentStore.js";
import { RuntimeStateStore } from "./RuntimeStateStore.js";
import { PlayerVideoHistoryMigration } from "./PlayerVideoHistoryMigration.js";
import { PlayerVideoIdentity } from "./PlayerVideoIdentity.js";
export class PlayerVideoHistoryStore {
  constructor(store = new RuntimeStateStore()) { this.store = store; this.document = new AtomicJsonDocumentStore(store.resolveFile("player-video-history.json")); }
  async readHistory(players = []) {
    let history = await this.document.readDocument();
    if (history.version === 1) {
      if (!history.users || typeof history.users !== "object" || Array.isArray(history.users)) throw Error("invalid_video_history");
      return history;
    }
    if (history.version !== undefined) throw Error("unsupported_video_history_version");
    const legacy = await new PlayerVideoHistoryMigration().readLegacyReceipts(this.store, players);
    await this.document.mutateDocument((document) => {
      if (document.version === 1) return null;
      document.users ||= {};
      for (const [userId, records] of Object.entries(legacy)) Object.assign(document.users[userId] ||= {}, records);
      document.version = 1;
    });
    return this.document.readDocument();
  }
  async reserve(job) {
    await this.readHistory();
    return this.document.mutateDocument((document) => {
      const records = document.users[String(job.userId)] ||= {};
      const identity = PlayerVideoIdentity.fromJob(job);
      if (records[identity] || records[`legacy:${job.playerId}`]) return null;
      records[identity] = { key: job.key, playerId: job.playerId, attemptedAt: new Date().toISOString() };
      return true;
    });
  }
  async releaseRejected(job) {
    await this.document.mutateDocument((document) => {
      const records = document.users?.[String(job.userId)]; const identity = PlayerVideoIdentity.fromJob(job);
      if (records?.[identity]?.key !== job.key) return null;
      delete records[identity];
    });
  }
}
