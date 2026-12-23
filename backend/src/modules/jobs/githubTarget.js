const AppError = require('../../core/AppError');

module.exports = function githubTarget(input) {
  const text = typeof input === 'string' ? input.trim() : '';
  const match = /^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)?([a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?)(?:\/([a-z0-9_.-]{1,104}))?\/?(?:[?#][^\s]*)?$/i.exec(text);
  const specificRepo = match?.[2]?.replace(/\.git$/i, '');
  if (!match || (match[2] && (!specificRepo || /^\.+$/.test(specificRepo) || specificRepo.length > 100))) {
    throw new AppError('Enter a GitHub username or a repository URL like https://github.com/owner/repo.', 400);
  }
  return { username: match[1], specificRepo };
};
