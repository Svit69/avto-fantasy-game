import { UserEntity } from "./UserEntity.js";
import { AtomicJsonDocumentStore } from "./AtomicJsonDocumentStore.js";
import { CompetitionGroupPolicy } from "./CompetitionGroupPolicy.js";

export class UserRepository {
  constructor(filePath) {
    this.filePath = filePath; this.store = new AtomicJsonDocumentStore(filePath);
  }

  async upsertUser(user) {
    return this.store.mutateDocument((document) => {
      document.users ||= [];
      const current = document.users.find((item) => String(item.id) === String(user.id));
      const next = current ? new UserEntity(current).mergeProfile(user.toJSON()) : user;
      document.users = [...document.users.filter((item) => String(item.id) !== String(next.id)), next.toJSON()];
      return next;
    });
  }

  async findUserById(id) {
    return (await this.#readUsers()).find((user) => user.id === String(id)) || null;
  }

  async listUsers() {
    return this.#readUsers();
  }

  async #readUsers() {
    return ((await this.store.readDocument()).users || []).map((user) => new UserEntity(user));
  }
  async updateCompetitionGroup(userId, group, expectedGroup) {
    new CompetitionGroupPolicy().validateGroup(group);
    return this.store.mutateDocument((document) => {
      const user = document.users?.find((user) => String(user.id) === String(userId));
      if (!user) return null;
      if (expectedGroup && (user.competitionGroup || "public") !== expectedGroup) throw Object.assign(Error("competition_group_changed"), { statusCode: 409 });
      user.competitionGroup = group;
      return new UserEntity(user);
    });
  }
}
