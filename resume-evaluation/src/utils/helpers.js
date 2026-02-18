export function getScoreColor(score) {
  if (score >= 80) return '#22C55E';
  if (score >= 60) return '#F59E0B';
  if (score >= 40) return '#F97316';
  return '#EF4444';
}

export function getScoreLabel(score) {
  if (score >= 81) return 'Excellent';
  if (score >= 61) return 'Strong';
  if (score >= 31) return 'Improving';
  return 'Weak';
}

export function getScoreDescription(score) {
  if (score >= 81) return 'Recruiter-ready — your resume is polished and ATS-optimized';
  if (score >= 61) return 'ATS-friendly — minor improvements can make it stand out more';
  if (score >= 31) return 'Has potential but needs targeted fixes to pass ATS filters';
  return 'Likely to be filtered out by ATS — significant improvements needed';
}

export function formatDelta(value) {
  if (value == null || value === 0) return null;
  return value > 0 ? `+${value}` : `${value}`;
}

export function getSeverityColor(severity) {
  switch (severity) {
    case 'critical': return '#EF4444';
    case 'warning': return '#F59E0B';
    case 'info': return '#3B82F6';
    default: return '#6B7280';
  }
}

export function getSeverityBg(severity) {
  switch (severity) {
    case 'critical': return '#FEF2F2';
    case 'warning': return '#FFFBEB';
    case 'info': return '#EFF6FF';
    default: return '#F1F5F9';
  }
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
