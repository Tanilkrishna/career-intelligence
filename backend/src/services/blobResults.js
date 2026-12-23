// Process-local derived results only. Every scan still checks repository access
// and reads the current tree. A deployment automatically invalidates old rules.
class BlobResults {
  constructor(limit = 1024) {
    this.limit = limit;
    this.entries = new Map();
    this.pending = new Map();
  }

  async get(kind, owner, repo, file, compute) {
    if (!/^[a-f0-9]{40}$/i.test(file.sha ?? '')) return compute();
    const key = JSON.stringify([kind, owner, repo, file.path, file.sha]);
    if (this.entries.has(key)) {
      const value = this.entries.get(key);
      this.entries.delete(key);
      this.entries.set(key, value);
      return structuredClone(value);
    }
    if (!this.pending.has(key)) {
      const work = Promise.resolve().then(compute).then(value => {
        // Do not retain missing results or unusually large dependency lists.
        if (value != null && Buffer.byteLength(JSON.stringify(value)) <= 32768) {
          this.entries.set(key, value);
          if (this.entries.size > this.limit) this.entries.delete(this.entries.keys().next().value);
        }
        return value;
      }).finally(() => this.pending.delete(key));
      this.pending.set(key, work);
    }
    return structuredClone(await this.pending.get(key));
  }
}

module.exports = new BlobResults();
module.exports.BlobResults = BlobResults;
