import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ONBOARDING_STEPS } from "../src/data/onboardingSteps.js";
import { LoadingScreenView } from "../src/views/LoadingScreenView.js";
import { DraftFieldView } from "../src/views/DraftFieldView.js";
import { FantasyScoringGuideView } from "../src/views/FantasyScoringGuideView.js";
import { FantasyScoringGuideText } from "./FantasyScoringGuideText.js";
import { DailyPlayerPointsMessageFactory } from "./DailyPlayerPointsMessageFactory.js";
import { TelegramApplicationLaunchView } from "./TelegramApplicationLaunchView.js";
import { TelegramFallbackLinkView } from "./TelegramFallbackLinkView.js";

assert.match(new LoadingScreenView().render(), /Собери состав/);
assert.match(new DraftFieldView({ render: () => "" }).render({}), /МОЯ КОМАНДА/);
assert.match(ONBOARDING_STEPS[0].text, /игровые очки \(ИО\)/);
assert.match(new FantasyScoringGuideText().createMessageText(), /игровые очки \(ИО\)/);
assert.match(new FantasyScoringGuideView().render({ leagues: [], skaters: [], goalkeepers: [] }), /Игровые очки \(ИО\)/);
assert.match(new TelegramApplicationLaunchView().renderLaunchMessage(1, "https://example.com", "https://example.com").text, /«Собери состав»/);
assert.match(new TelegramFallbackLinkView().renderFallbackLink(1, "https://example.com").text, /«Собери состав»/);
const match = { league: "МХЛ", homeTeam: "Авто", awayTeam: "Локо" };
const message = new DailyPlayerPointsMessageFactory().createMessage({ matches: [match], rosterBefore: 186, rosterAfter: 189,
  playerRows: [{ name: "Игрок", match, position: "нападающий", assists: 1, fantasyPoints: 15, before: 20, after: 23 }] });
assert.match(message, /15 ИО за матч/); assert.match(message, /20 → 23 ИО/); assert.match(message, /186 → 189 ИО/);
const root = fileURLToPath(new URL("../", import.meta.url));
async function verifyDisplayTerminology(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await verifyDisplayTerminology(file);
    else if (file.endsWith(".js") && !entry.name.includes("test")) {
      assert.doesNotMatch(await fs.readFile(file, "utf8"), /ф[эе]нт[эе]зи|(?<![А-Яа-яЁё])ФО(?![А-Яа-яЁё])|Авто Лига/iu, file);
    }
  }
}
await verifyDisplayTerminology(path.join(root, "src")); await verifyDisplayTerminology(path.join(root, "server"));
assert.match(await fs.readFile(path.join(root, "index.html"), "utf8"), /<title>Собери состав<\/title>/);
console.log("Russian game naming, UI and Telegram point units, daily totals and legacy copy exclusion self-test passed");
