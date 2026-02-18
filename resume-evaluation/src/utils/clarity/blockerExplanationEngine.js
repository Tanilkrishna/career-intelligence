/**
 * Blocker Explanation Engine — Clarity Layer
 *
 * Accepts a nextAction result and returns a short explanation object
 * that helps users understand WHY they are blocked, WHY it matters,
 * and WHAT changes after completing the step.
 *
 * Pure function — no side effects, no API calls, no React.
 * Explains decisions — does NOT change decisions.
 */

/**
 * Static mapping from nextAction id to explanation copy.
 * Each entry maps directly to an existing blocker produced by computeNextAction.
 * No new blocker types are introduced.
 */
const EXPLANATIONS = {
  'no-skills': {
    blocker: 'No skills declared',
    whyItMatters: 'Skills are the foundation of every analysis — readiness, gaps, and your roadmap all depend on them.',
    whatUnlocks: 'Declare at least a few relevant skills to get started.',
    afterUnlock: 'Your gap analysis and readiness score will become available.',
    completionCriteria: 'This step is complete once at least one skill is declared.',
  },
  'no-profile': {
    blocker: 'No career goal set',
    whyItMatters: 'Without a target role, the platform can\'t measure your readiness or build a roadmap.',
    whatUnlocks: 'Choose a target role and set up your career profile.',
    afterUnlock: 'Your personalized roadmap and readiness score will be generated.',
    completionCriteria: 'This step is complete once a target role is selected.',
  },
  'no-resume': {
    blocker: 'Resume not evaluated',
    whyItMatters: 'Your resume quality factors into your overall readiness and helps detect skills you may have missed.',
    whatUnlocks: 'Upload or paste your resume for evaluation.',
    afterUnlock: 'Your resume score will be factored into readiness, and detected skills will be added to your profile.',
    completionCriteria: 'This step is complete once a resume has been evaluated.',
  },
  'no-verified-skills': {
    blocker: 'No skills verified',
    whyItMatters: 'Self-declared skills aren\'t validated yet — verified levels produce a more accurate readiness score.',
    whatUnlocks: 'Take a short assessment for at least one declared skill.',
    afterUnlock: 'Your verified skill levels will be reflected in your readiness score.',
    completionCriteria: 'This step is complete once at least one skill assessment is finished.',
  },
  'low-readiness': {
    blocker: 'Readiness below 50%',
    whyItMatters: 'A low readiness score means foundational gaps still need attention before advanced preparation.',
    whatUnlocks: 'Work through the early milestones in your learning roadmap.',
    afterUnlock: 'Your readiness score will increase as you complete foundational milestones.',
    completionCriteria: 'This step is complete once readiness reaches 50% or above.',
  },
  'has-critical-gap': {
    blocker: 'Critical skill gap',
    whyItMatters: 'A critical gap means a must-have skill for your target role is missing or too low.',
    whatUnlocks: 'Focus on the highlighted skill through your roadmap resources.',
    afterUnlock: 'Your readiness score and roadmap will update once this gap is resolved.',
    completionCriteria: 'This step is complete once no critical skill gaps remain.',
  },
  'resume-needs-work': {
    blocker: 'Resume score below 60',
    whyItMatters: 'A weak resume reduces your chances even if your skills are strong.',
    whatUnlocks: 'Fix the issues identified in your evaluation and re-upload.',
    afterUnlock: 'Your resume score and overall readiness will improve.',
    completionCriteria: 'This step is complete once the resume score reaches 60 or above.',
  },
  'roadmap-incomplete': {
    blocker: 'Roadmap milestones remaining',
    whyItMatters: 'Incomplete milestones mean there are still learning steps between you and job readiness.',
    whatUnlocks: 'Continue completing milestones in your current phase.',
    afterUnlock: 'Your completion percentage and readiness will move closer to job-ready.',
    completionCriteria: 'This step is complete once all roadmap milestones are finished.',
  },
};

/**
 * Get the blocker explanation for a given nextAction result.
 *
 * Returns null for 'job-ready' (no blocker exists).
 *
 * @param {{ id: string }} nextAction - The result from computeNextAction
 * @returns {{
 *   blocker: string,
 *   whyItMatters: string,
 *   whatUnlocks: string,
 *   afterUnlock: string,
 *   completionCriteria: string
 * } | null}
 */
export function getBlockerExplanation(nextAction) {
  if (!nextAction || !nextAction.id) return null;
  return EXPLANATIONS[nextAction.id] || null;
}
