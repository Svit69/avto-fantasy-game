import assert from "node:assert/strict";
import { WebLoginTokenService } from "./WebLoginTokenService.js";
import { TelegramBrowserAccessService } from "./TelegramBrowserAccessService.js";
const tokens = new WebLoginTokenService("secret", 1000); const token = tokens.createToken(2, 1000);
assert.equal(tokens.verifyToken(token, 1500).userId, "2");
assert.equal(tokens.verifyToken(token, 2001), null); assert.equal(tokens.verifyToken(`${token}.extra`, 1500), null);
assert.equal(tokens.verifyToken(token.replace(/.$/, "!"), 1500), null);
assert.equal(new WebLoginTokenService().verifyToken(token), null);
assert.throws(() => new WebLoginTokenService().createToken(2), /secret_missing/);
const service = new TelegramBrowserAccessService({ appUrl: "https://example.com", tokenService: new WebLoginTokenService(),
  userRepository: { findUserById: async () => ({ id: "2", status: "active" }) } });
assert.equal(await service.createAccessMessage(2), null);
console.log("Browser token signature, expiration, missing secret and non-forgeable user links self-test passed");
