export class UserEntity {
  constructor(data) {
    this.id = String(data.id);
    this.name = data.name || "Менеджер";
    this.username = data.username || "";
    this.phone = data.phone || "";
    this.email = data.email || "";
    this.avatar = data.avatar || "";
    this.created_at = data.created_at || new Date().toISOString();
    this.status = data.status || "active";
    this.competitionGroup = data.competitionGroup === "staff" ? "staff" : "public";
  }

  mergeProfile(profile) {
    const mergedName = this.#shouldReplaceStoredName(this.name) ? profile.name : profile.name || this.name;
    return new UserEntity({
      id: this.id,
      name: mergedName,
      username: typeof profile.username === "string" ? profile.username : this.username,
      phone: profile.phone || this.phone,
      email: profile.email || this.email,
      avatar: profile.avatar || this.avatar,
      created_at: this.created_at,
      status: profile.status || this.status,
      competitionGroup: this.competitionGroup,
    });
  }

  toJSON() {
    const { id, name, username, phone, email, avatar, created_at, status, competitionGroup } = this;
    return { id, name, username, phone, email, avatar, created_at, status, competitionGroup };
  }

  #shouldReplaceStoredName(name) {
    return name === "Менеджер" || name.startsWith("Р");
  }
}
