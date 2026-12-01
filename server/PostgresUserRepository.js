import { UserEntity } from "./UserEntity.js";
import { PostgresSingleKeyJsonRepository } from "./PostgresSingleKeyJsonRepository.js";
import { CompetitionGroupPolicy } from "./CompetitionGroupPolicy.js";

export class PostgresUserRepository {
  constructor(database) { this.database = database; this.records = new PostgresSingleKeyJsonRepository(database, "users"); }

  async upsertUser(user) {
    const current = await this.findUserById(user.id);
    const nextUser = current ? current.mergeProfile(user.toJSON()) : user;
    const result = await this.database.query(`insert into users (id, payload) values ($1,$2::jsonb) on conflict (id) do update
      set payload=excluded.payload || jsonb_build_object('competitionGroup', coalesce(users.payload->'competitionGroup', '"public"'::jsonb)) returning payload`, [nextUser.id, JSON.stringify(nextUser.toJSON())]);
    return new UserEntity(result.rows[0].payload);
  }

  async findUserById(id) {
    const payload = await this.records.findRecord(id);
    return payload ? new UserEntity(payload) : null;
  }

  async listUsers() {
    return (await this.records.listRecords()).map((user) => new UserEntity(user));
  }
  async updateCompetitionGroup(userId, group, expectedGroup) {
    new CompetitionGroupPolicy().validateGroup(group);
    const result = await this.database.query("update users set payload=jsonb_set(payload, '{competitionGroup}', to_jsonb($2::text), true) where id=$1 and ($3::text is null or coalesce(payload->>'competitionGroup','public')=$3) returning payload", [String(userId), group, expectedGroup || null]);
    if (!result.rows[0] && expectedGroup && await this.findUserById(userId)) throw Object.assign(Error("competition_group_changed"), { statusCode: 409 });
    return result.rows[0] ? new UserEntity(result.rows[0].payload) : null;
  }
}
