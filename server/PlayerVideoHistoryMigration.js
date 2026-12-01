import fs from "node:fs/promises";
import { PlayerVideoIdentity } from "./PlayerVideoIdentity.js";
export class PlayerVideoHistoryMigration {
  async readLegacyReceipts(store, players = []) {
    const users = {};
    let names;
    try { names = await fs.readdir(store.directory); } catch (error) { if (error.code === "ENOENT") return users; throw error; }
    for (const name of names.filter((name) => /^video-delivery-[a-f0-9]+\.json$/.test(name))) {
      const record = await store.readState(name);
      if (!record?.userId || !record.playerId || !["sent", "attempting", "uncertain"].includes(record.status)) continue;
      const entries = users[String(record.userId)] ||= {};
      const player = players.find((player) => player.id === record.playerId);
      const knownRecording = player?.videoNote?.fileUniqueId && Date.parse(player.videoNote.uploadedAt) <= Date.parse(record.attemptedAt);
      const identity = record.videoIdentity || (knownRecording ? PlayerVideoIdentity.fromPlayer(player) : `legacy:${record.playerId}`);
      entries[identity] = { key: record.key, playerId: record.playerId, legacy: identity.startsWith("legacy:"), attemptedAt: record.attemptedAt };
    }
    return users;
  }
}
