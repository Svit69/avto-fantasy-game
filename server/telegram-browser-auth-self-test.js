import assert from "node:assert/strict";
import { createBrowserAuthFixture } from "./browser-auth-test-fixture.js";
import { TelegramAuthorizationService } from "../src/services/TelegramAuthorizationService.js";
import { RequestAuthorizationHeaderFactory } from "../src/services/RequestAuthorizationHeaderFactory.js";
import { AuthProfileCache } from "../src/services/AuthProfileCache.js";
import { BrowserSessionState } from "../src/services/BrowserSessionState.js";

const fixture = createBrowserAuthFixture("https://example.com/?web_login=browser-token");
try {
  fixture.blockStorage();
  const service = new TelegramAuthorizationService();
  const verified = await service.verifyAuthorization(); assert.equal(verified.authorized, true); assert.equal(verified.profile.userId, "2");
  assert.equal(new RequestAuthorizationHeaderFactory().createAuthorizationHeaders()["x-web-login"], "browser-token");
  assert.equal(new AuthProfileCache().loadProfile().userId, "2"); assert.equal(fixture.window.location.search, "");
  assert.ok(!fixture.requests[0].target.includes("browser-token"));
  assert.equal((await service.verifyAuthorization()).authorized, true); assert.equal(fixture.requests.length, 2);
  fixture.respondWith(() => new Response("{}", { status: 401 }));
  assert.equal((await service.verifyAuthorization()).reason, "invalid_web_login");
  assert.equal(new BrowserSessionState().readValue("avto-fantasy-web-login"), null);
  assert.equal(new AuthProfileCache().loadProfile(), null);
  fixture.window.location = new URL("https://example.com/?web_login=retry-token");
  fixture.respondWith(() => { throw Error("offline"); });
  assert.equal((await service.verifyAuthorization()).reason, "network_error"); assert.ok(fixture.window.location.search.includes("retry-token"));
  fixture.respondWith(() => new Response('{"userId":"2"}'));
  assert.equal((await service.verifyAuthorization()).authorized, true); assert.equal(fixture.window.location.search, "");
  console.log("Browser login without SDK/storage, server revalidation, expired sessions and retryable links self-test passed");
} finally { fixture.close(); }
