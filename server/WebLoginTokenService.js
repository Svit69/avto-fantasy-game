import crypto from "node:crypto";

export class WebLoginTokenService {
  constructor(secret, ttlMs = 30 * 24 * 60 * 60 * 1000) {
    Object.assign(this, { secret, ttlMs });
  }

  hasSecret() {
    return Boolean(this.secret);
  }

  createToken(userId, now = Date.now()) {
    if (!this.hasSecret()) throw new Error("web_login_secret_missing");
    const payload = this.#encode({ userId: String(userId), exp: now + this.ttlMs });
    return `${payload}.${this.#sign(payload)}`;
  }

  verifyToken(token, now = Date.now()) {
    try {
      const [payload, signature, extra] = String(token || "").split(".");
      if (!this.hasSecret() || !payload || !signature || extra !== undefined) return null;
      const expected = Buffer.from(this.#sign(payload)); const actual = Buffer.from(signature);
      if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
      const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
      return typeof data.userId === "string" && data.userId && Number.isFinite(data.exp) && data.exp >= now ? data : null;
    } catch { return null; }
  }

  #encode(payload) {
    return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  }

  #sign(payload) {
    return crypto.createHmac("sha256", this.secret || "").update(payload).digest("base64url");
  }
}
