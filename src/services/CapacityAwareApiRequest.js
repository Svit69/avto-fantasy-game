import { RequestAuthorizationHeaderFactory } from "./RequestAuthorizationHeaderFactory.js";
import { ApiReadRetryPolicy } from "./ApiReadRetryPolicy.js";

export class CapacityAwareApiRequest {
  constructor(fetcher = (...args) => globalThis.fetch(...args), wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))) { Object.assign(this, { fetcher, wait }); }
  async fetchResponse(url, options = {}) {
    const authorization = typeof window === "undefined" ? {} : new RequestAuthorizationHeaderFactory().createAuthorizationHeaders();
    const headers = new Headers(authorization); new Headers(options.headers).forEach((value, key) => headers.set(key, value));
    const requestOptions = { ...options, headers };
    const policy = new ApiReadRetryPolicy();
    const retryable = policy.canRetryRequest(url, options);
    for (let attempt = 0; ; attempt += 1) {
      if (options.signal?.aborted) throw options.signal.reason || new DOMException("Request aborted", "AbortError");
      let response;
      try { response = await this.fetcher(url, requestOptions); }
      catch (error) {
        if (!retryable || attempt >= 2 || !policy.canRetryFailure(error, options)) throw error;
        await this.wait(policy.calculateDelay(null, attempt)); continue;
      }
      if (!retryable || !policy.shouldRetryResponse(response) || attempt >= 2 || options.signal?.aborted) return response;
      await response.body?.cancel().catch(() => {});
      await this.wait(policy.calculateDelay(response, attempt));
    }
  }
}
