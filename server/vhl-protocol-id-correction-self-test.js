import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { CALENDAR_MATCHES } from "../src/data/calendarSeed.js";
import { VHL_PREVIOUS_MATCH_PROTOCOL_IDS } from "../src/data/vhlPreviousMatchProtocolIds.js";
import { CalendarRecordMerger } from "./CalendarRecordMerger.js";
import { FantasyCalendarRepository } from "./FantasyCalendarRepository.js";
import { PostgresCalendarRepository } from "./PostgresCalendarRepository.js";
import { VhlOnlineActiveMatchSelector } from "./VhlOnlineActiveMatchSelector.js";
import { createOperationsTestWorkspace } from "./operations-test-workspace.js";
const merger = new CalendarRecordMerger(), seeds = [], stored = [];
assert.equal(Object.keys(VHL_PREVIOUS_MATCH_PROTOCOL_IDS).length, 17);
for (const [id, previousId] of Object.entries(VHL_PREVIOUS_MATCH_PROTOCOL_IDS)) {
  const seed = CALENDAR_MATCHES.find((match) => match.id === id);
  assert.ok(seed.startsAt >= "2026-12-01"); assert.equal(seed.onlineProtocolId, previousId);
  const original = { ...seed, onlineProtocolId: String(Number(previousId) + 1), customField: "preserve" };
  const [corrected] = merger.mergeSeedAndStoredRecords([seed], [original]);
  assert.deepEqual(corrected, { ...original, onlineProtocolId: seed.onlineProtocolId });
  assert.deepEqual(merger.mergeSeedAndStoredRecords([seed], [corrected]), [corrected]);
  assert.equal(merger.mergeSeedAndStoredRecords([seed], [{ ...original, onlineProtocolId: Number(previousId) + 1 }])[0].onlineProtocolId, seed.onlineProtocolId);
  for (const change of [{ onlineProtocolIdSource: "admin" }, { onlineProtocolId: "999999" }, { homeTeam: "Other" }, { awayTeam: "Other" }, { featuredTeam: "Other" },
    { league: "Other" }, { startsAt: "2027-02-01T10:00:00+03:00" }]) {
    const manual = { ...original, ...change }; assert.deepEqual(merger.mergeSeedAndStoredRecords([seed], [manual]), [manual]);
  }
  assert.equal(new VhlOnlineActiveMatchSelector().findActiveMatches({ matches: [corrected] }, Date.parse(seed.startsAt))[0].onlineGameId, seed.onlineProtocolId);
  seeds.push(seed); stored.push(original);
}
const november = CALENDAR_MATCHES.find((match) => match.id === "match-2026-11-29-gornyak-molot");
assert.equal(november.onlineProtocolId, "904403");
assert.deepEqual(merger.mergeSeedAndStoredRecords([november], [november]), [november]);
assert.ok(CALENDAR_MATCHES.filter((match) => match.league === seeds[0].league && match.startsAt >= "2027-02-01").every((match) => !match.onlineProtocolId));
const workspace = await createOperationsTestWorkspace();
try {
  const file = path.join(workspace.directory, "calendar.json");
  await fs.writeFile(file, JSON.stringify({ tours: [], matches: stored }), "utf8");
  const repository = new FantasyCalendarRepository(file, [], seeds);
  const first = await repository.listMatches(); assert.deepEqual(await repository.listMatches(), first);
  assert.deepEqual(JSON.parse(await fs.readFile(file, "utf8")).matches, first);
  assert.deepEqual(first.map((match) => match.onlineProtocolId), seeds.map((match) => match.onlineProtocolId));
  await repository.updateMatchOnlineProtocolId(seeds[0].id, stored[0].onlineProtocolId);
  assert.equal((await repository.listMatches())[0].onlineProtocolId, stored[0].onlineProtocolId);
  const postgres = new PostgresCalendarRepository({}, [], seeds);
  postgres.tours = { listRecords: async () => [] }; postgres.matches = { listRecords: async () => stored };
  assert.deepEqual((await postgres.listMatches()).map((match) => match.onlineProtocolId), seeds.map((match) => match.onlineProtocolId));
} finally { await workspace.close(); }
console.log("VHL 17 exact ID corrections, JSON/PostgreSQL upgrade, repeat safety, manual overrides and poll targets self-test passed");
