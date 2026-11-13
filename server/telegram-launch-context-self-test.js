import assert from "node:assert/strict";
import { createBrowserAuthFixture } from "./browser-auth-test-fixture.js";
import { TelegramAuthorizationService } from "../src/services/TelegramAuthorizationService.js";
import { RequestAuthorizationHeaderFactory } from "../src/services/RequestAuthorizationHeaderFactory.js";
import { BrowserSessionState } from "../src/services/BrowserSessionState.js";
import { AuthProfileCache } from "../src/services/AuthProfileCache.js";

const initData = 'query_id=example&user={"id":2}&hash=signed-by-telegram';
const fixture = createBrowserAuthFixture(`https://example.com/#tgWebAppData=${encodeURIComponent(initData)}&tgWebAppPlatform=tdesktop`);
try {
  new BrowserSessionState().writeValue("avto-fantasy-web-login", "old-other-account");
  new AuthProfileCache().saveProfile({ userId: "old-account" });
  const result = await new TelegramAuthorizationService().verifyAuthorization();
  assert.equal(result.authorized, true); assert.equal(result.profile.userId, "2");
  assert.equal(fixture.requests[0].options.method, "POST"); assert.equal(fixture.requests[0].options.body, initData);
  assert.equal(fixture.requests[0].options.headers.get("x-web-login"), null);
  assert.equal(new RequestAuthorizationHeaderFactory().createAuthorizationHeaders()["x-telegram-init-data"], initData);
  fixture.window.location = new URL("https://example.com/");
  fixture.window.Telegram = { WebApp: { initDataUnsafe: { user: { id: 999, first_name: "Unverified" } }, ready() { throw Error("unsupported"); } } };
  assert.equal((await new TelegramAuthorizationService().verifyAuthorization()).authorized, false);
  fixture.window.Telegram.WebApp.initData = "forged";
  fixture.respondWith(() => new Response("{}", { status: 401 }));
  assert.equal((await new TelegramAuthorizationService().verifyAuthorization()).reason, "invalid_init_data");
  fixture.respondWith(() => new Response("{}", { status: 502 }));
  const previousRequests = fixture.requests.length;
  assert.equal((await new TelegramAuthorizationService().verifyAuthorization()).reason, "network_error");
  assert.equal(fixture.requests.length - previousRequests, 3);
  console.log("Telegram Desktop fragment auth before SDK, signed identity priority and unsafe profile rejection self-test passed");
} finally { fixture.close(); }
