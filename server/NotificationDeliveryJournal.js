import path from "node:path";
import crypto from "node:crypto";
import { RuntimeStateStore } from "./RuntimeStateStore.js";
export class NotificationDeliveryJournal {
  constructor(repository, store = new RuntimeStateStore(process.env.RUNTIME_STATE_DIRECTORY || (repository?.filePath ? path.join(path.dirname(repository.filePath), "runtime") : undefined))) { this.store = store; }
  #name(job) { return `text-delivery-${crypto.createHash("sha256").update(JSON.stringify([String(job.userId), job.key])).digest("hex")}.json`; }
  read(job) { return this.store.readState(this.#name(job)); }
  write(job, state) { return this.store.writeState(this.#name(job), { userId: String(job.userId), key: job.key, updatedAt: new Date().toISOString(), ...state }); }
}
