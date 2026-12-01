import crypto from "node:crypto";
export class PlayerVideoIdentity {
  static fromPlayer(player) { return this.fromJob({ videoUniqueId: player.videoNote?.fileUniqueId, videoNote: player.videoNote?.fileId }); }
  static fromJob(job) { return job.videoUniqueId ? `unique:${job.videoUniqueId}` : `file:${crypto.createHash("sha256").update(String(job.videoNote)).digest("hex")}`; }
  static wasReceived(history, userId, player) {
    const records = history.users?.[String(userId)] || {};
    return Boolean(records[this.fromPlayer(player)] || records[`legacy:${player.id}`]);
  }
}
