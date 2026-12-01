import { AtomicJsonDocumentStore } from "./AtomicJsonDocumentStore.js";

export class NotificationSentRepository {
  constructor(filePath) { this.filePath = filePath; this.store = new AtomicJsonDocumentStore(filePath); }

  async hasNotificationBeenSent(userId, notificationKey) {
    const records = (await this.store.readDocument()).records || [];
    return records.some((record) => record.userId === String(userId) && record.key === notificationKey);
  }

  async markNotificationAsSent(userId, notificationKey) {
    await this.store.mutateDocument((document) => {
      document.records ||= [];
      if (!document.records.some((record) => record.userId === String(userId) && record.key === notificationKey))
        document.records.push({ userId: String(userId), key: notificationKey, sentAt: new Date().toISOString() });
    });
  }
  async listNotificationsByUser(userId) {
    return ((await this.store.readDocument()).records || []).filter((record) => record.userId === String(userId));
  }
}
