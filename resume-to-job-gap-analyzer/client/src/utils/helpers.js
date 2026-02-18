export const getBadgeClass = (level) => {
  if (!level || level === 'unverified') return 'badge badge-not-tested';
  const map = {
    beginner: 'badge badge-beginner',
    intermediate: 'badge badge-intermediate',
    advanced: 'badge badge-advanced',
  };
  return map[level] || 'badge';
};

export const getScoreColor = (score) => {
  if (score >= 80) return '#2f9448';
  if (score >= 60) return '#cf8f1f';
  return '#c74747';
};

export const getReadinessColor = (score) => {
  if (score >= 70) return '#2f9448';
  if (score >= 40) return '#cf8f1f';
  return '#c74747';
};
