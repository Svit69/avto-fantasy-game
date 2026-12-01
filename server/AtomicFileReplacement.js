import fs from "node:fs/promises";
export class AtomicFileReplacement {
  constructor(rename = (...args) => fs.rename(...args), platform = process.platform) { Object.assign(this, { rename, platform }); }
  async replaceFile(source, target) {
    for (let attempt = 0; ; attempt++) {
      try { return await this.rename(source, target); }
      catch (error) {
        if (this.platform !== "win32" || !["EPERM", "EACCES", "EBUSY"].includes(error.code) || attempt >= 7) throw error;
        await new Promise((resolve) => setTimeout(resolve, Math.min(200, 25 * (attempt + 1))));
      }
    }
  }
}
