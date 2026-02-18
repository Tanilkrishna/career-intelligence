/**
 * Next Action Engine — Clarity Layer
 *
 * Returns exactly ONE next action based on a strict priority waterfall.
 * Pure function — no side effects, no API calls, no React.
 */

/**
 * Check whether any user skill has been verified (level other than 'unverified').
 * @param {Array<{verifiedLevel?: string}>} userSkills
 * @returns {boolean}
 */
function hasAnyVerifiedSkill(userSkills) {
  return userSkills.some(
    (s) => s.verifiedLevel && s.verifiedLevel !== 'unverified'
  );
}

/**
 * Find the first critical unmet gap name.
 * @param {Array<{skillName: string, met: boolean, priority?: string}>} skillGaps
 * @returns {string|null}
 */
function findCriticalGapName(skillGaps) {
  const gap = skillGaps.find(
    (g) => g.met === false && g.priority === 'critical'
  );
  return gap ? gap.skillName : null;
}

/**
 * Check whether the roadmap is incomplete (has phases but not 100% complete).
 * @param {Array<{milestones?: Array<{completed?: boolean}>}>} roadmapPhases
 * @returns {boolean}
 */
function isRoadmapIncomplete(roadmapPhases) {
  if (roadmapPhases.length === 0) return false;

  for (const phase of roadmapPhases) {
    const milestones = Array.isArray(phase.milestones) ? phase.milestones : [];
    for (const m of milestones) {
      if (!m.completed) return true;
    }
  }

  return false;
}

/**
 * Compute the single most important next action for the user.
 *
 * Uses a strict priority waterfall — returns the first matching action.
 *
 * @param {Object} data
 * @param {boolean}       [data.hasProfile]      - Whether user has a career profile
 * @param {number|null}   [data.readinessScore]  - 0-100 readiness score
 * @param {Array}         [data.skillGaps]       - Skill gap objects
 * @param {Array}         [data.roadmapPhases]   - Roadmap phase objects
 * @param {number|null}   [data.resumeScore]     - 0-100 resume quality score
 * @param {Array}         [data.userSkills]      - User skill objects
 * @param {boolean}       [data.hasResumeEval]   - Whether user has evaluated their resume
 * @returns {{
 *   id: string,
 *   title: string,
 *   description: string,
 *   cta: string,
 *   route: string,
 *   appHint: 'skill' | 'career' | 'resume',
 *   priority: number
 * }}
 */
export function computeNextAction(data) {
  const d = data || {};

  const hasProfile = Boolean(d.hasProfile);
  const readinessScore = d.readinessScore ?? null;
  const skillGaps = Array.isArray(d.skillGaps) ? d.skillGaps : [];
  const roadmapPhases = Array.isArray(d.roadmapPhases) ? d.roadmapPhases : [];
  const resumeScore = d.resumeScore ?? null;
  const userSkills = Array.isArray(d.userSkills) ? d.userSkills : [];
  const hasResumeEval = Boolean(d.hasResumeEval);

  // 1. No skills declared — start with Discovery
  if (userSkills.length === 0) {
    return {
      id: 'no-skills',
      title: 'Start Here — Analyze Your Skills',
      description:
        'Begin by declaring your skills. This is the first step in your career analysis.',
      cta: 'Start Career Analysis',
      route: '/skills',
      appHint: 'skill',
      priority: 1,
    };
  }

  // 2. No profile
  if (!hasProfile) {
    return {
      id: 'no-profile',
      title: 'Set Your Career Goal',
      description:
        'Choose a target role to unlock your personalized roadmap and readiness score.',
      cta: 'Set Up Profile',
      route: '/profile',
      appHint: 'career',
      priority: 2,
    };
  }

  // 3. No resume evaluation
  if (!hasResumeEval) {
    return {
      id: 'no-resume',
      title: 'Evaluate Your Resume',
      description:
        'Upload your resume to get a quality score and identify improvement areas.',
      cta: 'Evaluate Resume',
      route: '/evaluate',
      appHint: 'resume',
      priority: 3,
    };
  }

  // 4. No verified skills
  if (!hasAnyVerifiedSkill(userSkills)) {
    return {
      id: 'no-verified-skills',
      title: 'Verify Your Skills',
      description:
        'Take a short assessment to validate your skill levels with test results.',
      cta: 'Take Assessment',
      route: '/skills',
      appHint: 'skill',
      priority: 4,
    };
  }

  // 5. Low readiness
  if (readinessScore !== null && readinessScore < 50) {
    return {
      id: 'low-readiness',
      title: 'Build Your Foundation',
      description: `Your readiness is at ${readinessScore}%. Start with the foundational milestones in your roadmap.`,
      cta: 'View Roadmap',
      route: '/roadmap',
      appHint: 'career',
      priority: 5,
    };
  }

  // 6. Has critical gap
  const criticalGapName = findCriticalGapName(skillGaps);
  if (criticalGapName) {
    return {
      id: 'has-critical-gap',
      title: 'Close Your Biggest Gap',
      description: `Focus on ${criticalGapName} — it's a critical skill for your target role.`,
      cta: 'View Roadmap',
      route: '/roadmap',
      appHint: 'career',
      priority: 6,
    };
  }

  // 7. Resume needs work
  if (resumeScore !== null && resumeScore < 60) {
    return {
      id: 'resume-needs-work',
      title: 'Improve Your Resume',
      description: `Your resume scored ${resumeScore}/100. Fix the issues to improve your chances.`,
      cta: 'Re-evaluate Resume',
      route: '/evaluate',
      appHint: 'resume',
      priority: 7,
    };
  }

  // 8. Roadmap incomplete
  if (isRoadmapIncomplete(roadmapPhases)) {
    return {
      id: 'roadmap-incomplete',
      title: 'Continue Your Roadmap',
      description: 'Keep progressing through your learning milestones.',
      cta: 'View Roadmap',
      route: '/roadmap',
      appHint: 'career',
      priority: 8,
    };
  }

  // 9. Job ready (fallback)
  return {
    id: 'job-ready',
    title: "You're Job Ready",
    description:
      'Your profile is strong. You can begin applying and preparing for interviews.',
    cta: 'Review Readiness',
    route: '/readiness',
    appHint: 'career',
    priority: 9,
  };
}
