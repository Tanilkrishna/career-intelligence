/**
 * Status Engine — Clarity Layer
 *
 * Takes all existing data signals and produces ONE unified status summary.
 * Pure interpretation of existing data — no new calculations, no side effects, no API calls.
 */

/**
 * Determine the user's career level based on readiness score thresholds.
 * @param {number|null} readinessScore
 * @param {boolean} hasProfile
 * @returns {'Beginner' | 'Intermediate' | 'Advanced' | 'Job Ready'}
 */
function deriveLevel(readinessScore, hasProfile) {
  if (!hasProfile || readinessScore == null) return 'Beginner';
  if (readinessScore >= 85) return 'Job Ready';
  if (readinessScore >= 70) return 'Advanced';
  if (readinessScore >= 50) return 'Intermediate';
  return 'Beginner';
}

/**
 * Produce a human-readable readiness label.
 * @param {number|null} readinessScore
 * @param {boolean} hasProfile
 * @returns {string}
 */
function deriveReadinessLabel(readinessScore, hasProfile) {
  if (!hasProfile) return 'Not Started — Set your career goal';
  if (readinessScore == null) return 'Not Started — Set your career goal';
  if (readinessScore >= 85) return 'Job Ready — Apply with Confidence';
  if (readinessScore >= 70) return 'Advanced — Almost Ready';
  if (readinessScore >= 50) return 'Intermediate — Solid Progress';
  if (readinessScore >= 30) return 'Developing — Clear Path Forward';
  return 'Early Stage — Building Foundation';
}

/**
 * Find the single most important unmet skill gap.
 * Prefers critical > high > medium priority among unmet gaps.
 * @param {Array<{skillName: string, met: boolean, priority?: string}>} skillGaps
 * @returns {string|null}
 */
function derivePrimaryGap(skillGaps) {
  if (!Array.isArray(skillGaps) || skillGaps.length === 0) return null;

  const unmet = skillGaps.filter((g) => g.met === false);
  if (unmet.length === 0) return null;

  const priorityOrder = ['critical', 'high', 'medium'];
  for (const p of priorityOrder) {
    const match = unmet.find((g) => g.priority === p);
    if (match) return match.skillName;
  }

  // No recognized priority — return first unmet gap
  return unmet[0].skillName;
}

/**
 * Assess confidence based on data completeness.
 * @param {boolean} hasProfile
 * @param {Array} userSkills
 * @param {number|null} resumeScore
 * @returns {'Low' | 'Medium' | 'High'}
 */
function deriveConfidence(hasProfile, userSkills, resumeScore) {
  const skills = Array.isArray(userSkills) ? userSkills : [];

  if (!hasProfile || skills.length === 0) return 'Low';

  const hasVerified = skills.some(
    (s) => s.verifiedLevel && s.verifiedLevel !== 'unverified'
  );

  if (resumeScore != null || hasVerified) return 'High';

  return 'Medium';
}

/**
 * Estimate remaining weeks based on roadmap milestone completion.
 * @param {Array<{status?: string, milestones?: Array<{completed?: boolean}>}>} roadmapPhases
 * @param {number} [estimatedTotalWeeks=26]
 * @returns {number|null}
 */
function deriveEstimatedWeeks(roadmapPhases, estimatedTotalWeeks = 26) {
  if (!Array.isArray(roadmapPhases) || roadmapPhases.length === 0) return null;

  let totalMilestones = 0;
  let remainingMilestones = 0;

  for (const phase of roadmapPhases) {
    const milestones = Array.isArray(phase.milestones) ? phase.milestones : [];
    for (const m of milestones) {
      totalMilestones++;
      if (!m.completed) remainingMilestones++;
    }
  }

  if (totalMilestones === 0) return null;

  return Math.ceil((remainingMilestones / totalMilestones) * estimatedTotalWeeks);
}

/**
 * Build a one-sentence status summary.
 * @param {boolean} hasProfile
 * @param {number|null} readinessScore
 * @param {string|null} primaryGap
 * @returns {string}
 */
function deriveSummary(hasProfile, readinessScore, primaryGap) {
  if (!hasProfile) {
    return 'Set your target role to get started with your career plan.';
  }

  if (readinessScore != null) {
    const gapAdvice = primaryGap
      ? `Focus on ${primaryGap} next.`
      : 'Keep progressing through your roadmap.';
    return `You're at ${readinessScore}% readiness. ${gapAdvice}`;
  }

  return 'Set your target role to get started with your career plan.';
}

/**
 * Compute a unified status summary from all available data signals.
 *
 * @param {Object} data
 * @param {number|null}   [data.readinessScore]      - 0-100 readiness score
 * @param {Array}         [data.skillGaps]            - Skill gap objects with met/priority
 * @param {Array}         [data.roadmapPhases]        - Roadmap phase objects with milestones
 * @param {number|null}   [data.resumeScore]          - 0-100 resume quality score
 * @param {Array}         [data.userSkills]           - User skill objects with verifiedLevel
 * @param {boolean}       [data.hasProfile]           - Whether user has a career profile
 * @param {number|null}   [data.completionPercentage] - 0-100 roadmap completion
 * @returns {{
 *   level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Job Ready',
 *   readinessLabel: string,
 *   primaryGap: string | null,
 *   confidence: 'Low' | 'Medium' | 'High',
 *   estimatedWeeks: number | null,
 *   summary: string
 * }}
 */
export function computeStatus(data) {
  const d = data || {};

  const readinessScore = d.readinessScore ?? null;
  const skillGaps = Array.isArray(d.skillGaps) ? d.skillGaps : [];
  const roadmapPhases = Array.isArray(d.roadmapPhases) ? d.roadmapPhases : [];
  const resumeScore = d.resumeScore ?? null;
  const userSkills = Array.isArray(d.userSkills) ? d.userSkills : [];
  const hasProfile = Boolean(d.hasProfile);

  const primaryGap = derivePrimaryGap(skillGaps);

  return {
    level: deriveLevel(readinessScore, hasProfile),
    readinessLabel: deriveReadinessLabel(readinessScore, hasProfile),
    primaryGap,
    confidence: deriveConfidence(hasProfile, userSkills, resumeScore),
    estimatedWeeks: deriveEstimatedWeeks(roadmapPhases),
    summary: deriveSummary(hasProfile, readinessScore, primaryGap),
  };
}
