export class ApiReadRetryPolicy {
  canRetryRequest(url, options) {
    const method = (options.method || "GET").toUpperCase();
    return ["GET", "HEAD"].includes(method) || (method === "POST" && /^\/api\/telegram-auth(?:\?|$)/.test(url));
  }
  canRetryFailure(error, options) {
    return !options.signal?.aborted && error?.name === "TypeError";
  }
  shouldRetryResponse(response) { return [408, 429, 500, 502, 503, 504].includes(response.status); }
  calculateDelay(response, attempt) {
    const retryAfter = response?.headers.get("Retry-After");
    const seconds = Number(retryAfter);
    const delay = retryAfter && Number.isFinite(seconds) ? seconds * 1000
      : retryAfter && Number.isFinite(Date.parse(retryAfter)) ? Date.parse(retryAfter) - Date.now() : 500 * (2 ** attempt);
    return Math.min(10000, Math.max(500, delay)) + Math.floor(Math.random() * 250);
  }
}
