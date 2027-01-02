const blobResults = require('../services/blobResults');
const AppError = require('../core/AppError');
const axios = require('axios');

class GitHubProvider {
  constructor() {
    const headers = {
      Accept: 'application/vnd.github.v3+json',
    };

    const token = process.env.GITHUB_TOKEN?.trim();
    if (token && token !== 'your_token_here') {
      headers.Authorization = `Bearer ${token}`;
    }

    this.api = axios.create({
      // Use the native dispatcher when Node owns proxy configuration.
      ...(process.env.NODE_USE_ENV_PROXY === '1' ? { adapter: 'fetch' } : {}),
      baseURL: 'https://api.github.com',
      headers,
      timeout: 12000,
    });
  }

  async read(path) {
    for (let attempt = 0; ; attempt++) {
      try {
        return (await this.api.get(path)).data;
      } catch (error) {
        const status = error.response?.status;
        if (status === 404) throw new AppError('GitHub could not find the requested public profile, repository or file.', 404);
        const headers = error.response?.headers;
        const limited = status === 429 || (status === 403 && (
          headers?.['x-ratelimit-remaining'] === '0' ||
          headers?.['retry-after'] != null ||
          /rate limit/i.test(error.response?.data?.message ?? '')
        ));
        if (limited) throw new AppError('GitHub API rate limit reached. Try again later.', 429);
        if (status === 401) throw new AppError('GitHub authentication failed. Ask the site administrator to check the GitHub token.', 502);
        if (status === 403) throw new AppError('GitHub denied access. Check that the repository is public.', 403);
        if (status === 409) throw new AppError('This repository is empty.', 409);
        if (attempt || (status && status < 500)) {
          throw new AppError('GitHub data could not be retrieved. Try again later.', 502);
        }
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  async fetchUserRepos(username) {
    const repos = await this.read('/users/' + username + '/repos?per_page=30&sort=updated');
    if (!Array.isArray(repos)) throw new AppError('Incomplete GitHub repository list.', 502);
    return repos;
  }

  async fetchRepoTree(username, repoName, branch) {
    const base = '/repos/' + username + '/' + repoName;
    if (!branch) {
      const info = await this.read(base);
      if (info.private) throw new AppError('Choose a public repository.', 400);
      branch = info.default_branch;
    }
    const result = await this.read(base + '/git/trees/' + encodeURIComponent(branch) + '?recursive=1');
    if (result.truncated || !Array.isArray(result.tree)) {
      throw new AppError('GitHub returned an incomplete file tree. Try a smaller repository.', 422);
    }
    return result.tree;
  }

  async fetchFileContent(username, repoName, path, sha) {
    const base = '/repos/' + username + '/' + repoName;
    // Fetch the exact blob from the sampled tree even if the branch advances.
    const route = sha ? '/git/blobs/' + sha : '/contents/' + path.split('/').map(encodeURIComponent).join('/');
    const file = await this.read(base + route);
    if (file.encoding !== 'base64' || typeof file.content !== 'string') {
      throw new AppError('GitHub returned incomplete file contents.', 502);
    }
    return Buffer.from(file.content, 'base64').toString('utf8');
  }

  async getDependencies(username, repos) {
    const dependencies = new Set();
    for (const repo of repos) {
      const manifests = repo.tree.filter(node => node.type === 'blob' &&
        /(^|\/)package\.json$/.test(node.path) && !/(^|\/)(node_modules|dist|build|vendor)\//.test(node.path))
        .sort((a, b) => a.path.split('/').length - b.path.split('/').length || a.path.localeCompare(b.path, 'en'))
        .slice(0, 4);
      for (const file of manifests) {
        const names = await blobResults.get('manifest', username, repo.name, file, async () => {
          const content = await this.fetchFileContent(username, repo.name, file.path, file.sha);
          try {
            const pkg = JSON.parse(content);
            return Object.keys({ ...pkg?.dependencies, ...pkg?.devDependencies });
          } catch {
            return null;
          }
        });
        for (const dep of names ?? []) dependencies.add(dep);
      }
    }
    return [...dependencies];
  }
}

module.exports = new GitHubProvider();
