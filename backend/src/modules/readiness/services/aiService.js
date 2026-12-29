/**
 * Generate personalized AI-style insights using templates.
 * This uses deterministic template logic, not actual LLM calls.
 */
function generateInsights({ readinessResult, skillGaps, targetRoleName, yearsExperience }) {
  const { overall, interpretation, breakdown } = readinessResult;
  const unmetGaps = skillGaps.filter(g => !g.met);
  const criticalGaps = skillGaps.filter(g => g.priority === 'critical');
  const topGapNames = unmetGaps.slice(0, 3).map(g => g.skillName);

  // Roadmap Explanation
  let roadmapExplanation;
  if (overall >= 85) {
    roadmapExplanation = `You're in excellent shape for a ${targetRoleName} role! Your skill coverage is strong at ${breakdown.skillCoverage}%. Focus on keeping your skills sharp and building impressive portfolio projects. Consider mentoring others to solidify your expertise.`;
  } else if (overall >= 70) {
    roadmapExplanation = `You're well on your way to becoming a ${targetRoleName}. Your overall readiness is ${overall}%, which puts you in the "${interpretation}" category. ${unmetGaps.length > 0 ? `Focus on closing gaps in: ${topGapNames.join(', ')}.` : 'Keep building projects to strengthen your portfolio.'} With targeted practice, you could be job-ready within a few weeks.`;
  } else if (overall >= 50) {
    roadmapExplanation = `You have a solid foundation for ${targetRoleName}, scoring ${overall}% overall. Your skill coverage is at ${breakdown.skillCoverage}%. ${criticalGaps.length > 0 ? `Critical areas to address: ${criticalGaps.map(g => g.skillName).join(', ')}.` : `Key areas to improve: ${topGapNames.join(', ')}.`} Follow your roadmap phases sequentially for the best results.`;
  } else if (overall >= 30) {
    const lowestFactor = Object.entries(breakdown).sort((a, b) => a[1] - b[1])[0];
    const factorNames = { skillCoverage: 'skill coverage', projectRelevance: 'project count', experienceWeight: 'experience', resumeQuality: 'resume quality' };
    const lowestName = factorNames[lowestFactor[0]] || lowestFactor[0];
    roadmapExplanation = `You're in the early stages of your journey toward ${targetRoleName}. Your readiness score of ${overall}% shows there's meaningful ground to cover, but that's completely normal! Your biggest opportunity is ${lowestName} (currently ${lowestFactor[1]}%).${topGapNames.length > 0 ? ` Start by learning ${topGapNames[0]} — it's the highest-priority gap for this role.` : ''} ${unmetGaps.length} skills need development. Start with the Foundation phase and build momentum gradually.`;
  } else {
    const lowestFactor = Object.entries(breakdown).sort((a, b) => a[1] - b[1])[0];
    const factorNames = { skillCoverage: 'skill coverage', projectRelevance: 'project count', experienceWeight: 'experience', resumeQuality: 'resume quality' };
    const lowestName = factorNames[lowestFactor[0]] || lowestFactor[0];
    roadmapExplanation = `Starting your path to ${targetRoleName} is exciting! At ${overall}% readiness, your biggest opportunity is ${lowestName} (currently ${lowestFactor[1]}%).${topGapNames.length > 0 ? ` Start by learning ${topGapNames[0]} — it's the highest-priority gap for this role.` : ''}${breakdown.projectRelevance <= 20 ? ' Even 1 small project would boost your score.' : ''} Don't be discouraged — every expert was once a beginner. The roadmap below breaks your journey into manageable phases.`;
  }

  // Learning Advice
  const adviceParts = [];
  if (breakdown.skillCoverage < 50) {
    adviceParts.push(`Prioritize skill development — your coverage is ${breakdown.skillCoverage}%. Focus on ${topGapNames[0] || 'core skills'} first as it will have the highest impact.`);
  }
  if (breakdown.projectRelevance < 50) {
    adviceParts.push('Build more projects relevant to your target role. Hands-on projects are the fastest way to demonstrate competence to employers.');
  }
  if (breakdown.experienceWeight < 50 && yearsExperience < 2) {
    adviceParts.push('Look for internships, freelance work, or open-source contributions to build real-world experience.');
  }
  if (breakdown.resumeQuality < 60) {
    adviceParts.push('Improve your resume — quantify achievements, use action verbs, and tailor it to your target role.');
  }
  if (adviceParts.length === 0) {
    adviceParts.push(`Great work so far! Continue refining your skills and building portfolio projects. Consider contributing to open-source projects related to ${targetRoleName}.`);
  }
  const learningAdvice = adviceParts.join(' ');

  // Readiness Feedback
  let readinessFeedback;
  if (overall >= 85) {
    readinessFeedback = `Outstanding! You're job-ready for ${targetRoleName} positions. Your balanced profile shows ${breakdown.skillCoverage}% skill coverage, strong project relevance, and solid experience. Start applying with confidence!`;
  } else if (overall >= 70) {
    readinessFeedback = `You're close to being job-ready! A few more weeks of focused effort on ${topGapNames.join(' and ') || 'remaining gaps'} will get you there. Your ${interpretation} level shows real commitment to growth.`;
  } else if (overall >= 50) {
    readinessFeedback = `Good progress! You're at the ${interpretation} level with ${overall}% readiness. The gap between where you are and job-ready is very achievable. Consistent daily practice of 1-2 hours will make a significant difference.`;
  } else {
    readinessFeedback = `Every developer started exactly where you are. Your ${overall}% score is a starting point, not a limitation. Focus on the Foundation phase of your roadmap and celebrate each skill you improve. Small consistent steps lead to big results.`;
  }

  return {
    roadmapExplanation,
    learningAdvice,
    readinessFeedback,
  };
}

module.exports = { generateInsights };
