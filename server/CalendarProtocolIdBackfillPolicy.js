import { VHL_PREVIOUS_MATCH_PROTOCOL_IDS } from "../src/data/vhlPreviousMatchProtocolIds.js";
export class CalendarProtocolIdBackfillPolicy {
  mergeRecord(seed, stored) {
    if (!stored) return seed;
    if (!seed.onlineProtocolId || seed.league !== "ВХЛ") return stored;
    const previousId = VHL_PREVIOUS_MATCH_PROTOCOL_IDS[seed.id];
    const obsoleteId = stored.onlineProtocolIdSource !== "admin" && previousId && String(stored.onlineProtocolId) === String(Number(previousId) + 1) && String(seed.onlineProtocolId) === previousId;
    if (stored.onlineProtocolId && !obsoleteId) return stored;
    const sameTeams = ["id", "league", "featuredTeam", "homeTeam", "awayTeam"].every((field) =>
      typeof seed[field] === "string" && seed[field] && seed[field] === stored[field]);
    const seedStart = Date.parse(seed.startsAt);
    const sameStart = Number.isFinite(seedStart) && seedStart === Date.parse(stored.startsAt);
    return sameTeams && sameStart ? { ...stored, onlineProtocolId: seed.onlineProtocolId } : stored;
  }
}
