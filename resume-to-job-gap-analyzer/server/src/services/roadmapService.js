/**
 * Generate a phased learning roadmap from skill gaps.
 * Phase 1 "Foundation" (weeks 1-4): critical gaps
 * Phase 2 "Core Skills" (weeks 5-12): high priority gaps
 * Phase 3 "Advanced" (weeks 13-20): medium gaps + projects
 * Phase 4 "Job Ready" (weeks 21-26): polish, portfolio, interview prep
 */
function generateRoadmap(skillGaps, targetRoleName, options = {}) {
  const critical = skillGaps.filter(g => g.priority === 'critical');
  const high = skillGaps.filter(g => g.priority === 'high');
  const medium = skillGaps.filter(g => g.priority === 'medium');
  const hasGaps = critical.length > 0 || high.length > 0 || medium.length > 0;

  const totalWeeks = options.totalWeeks || 26;

  // Compute proportional phase boundaries
  const p1End = Math.round(totalWeeks * (4 / 26));
  const p2End = Math.round(totalWeeks * (12 / 26));
  const p3End = Math.round(totalWeeks * (20 / 26));
  const p4End = totalWeeks;

  const phases = [];

  // Phase 1: Foundation
  const phase1Skills = critical.length > 0 ? critical : high.slice(0, 2);
  phases.push({
    name: 'Foundation',
    order: 1,
    duration: `Weeks 1-${p1End}`,
    skills: phase1Skills.map(g => g.skillName),
    milestones: [
      { title: `Complete fundamentals assessment for ${phase1Skills.map(g => g.skillName).join(', ') || 'core skills'}`, completed: false },
      { title: 'Set up development environment and tooling', completed: false },
      { title: 'Complete 2 beginner tutorials or courses', completed: false },
    ],
    projects: phase1Skills.length > 0
      ? [`Build a simple project using ${phase1Skills[0]?.skillName || 'core skill'}`]
      : ['Review fundamentals and set learning goals'],
    status: hasGaps ? 'active' : 'completed',
  });

  // Phase 2: Core Skills
  const phase2Skills = high.length > 0 ? high : medium.slice(0, 3);
  phases.push({
    name: 'Core Skills',
    order: 2,
    duration: `Weeks ${p1End + 1}-${p2End}`,
    skills: phase2Skills.map(g => g.skillName),
    milestones: [
      { title: `Reach intermediate level in ${phase2Skills.map(g => g.skillName).join(', ') || 'key skills'}`, completed: false },
      { title: 'Complete 1 intermediate course or certification', completed: false },
      { title: 'Build a portfolio project demonstrating these skills', completed: false },
      { title: 'Contribute to an open-source project', completed: false },
    ],
    projects: [
      `Build a ${targetRoleName}-focused portfolio project`,
      'Create a technical blog post about what you learned',
    ],
    status: 'locked',
  });

  // Phase 3: Advanced
  const phase3Skills = medium.filter(g => !phase2Skills.includes(g));
  phases.push({
    name: 'Advanced',
    order: 3,
    duration: `Weeks ${p2End + 1}-${p3End}`,
    skills: phase3Skills.map(g => g.skillName),
    milestones: [
      { title: 'Complete an advanced course or workshop', completed: false },
      { title: 'Build a full-featured application', completed: false },
      { title: 'Get code review from a senior developer', completed: false },
    ],
    projects: [
      `Build a production-quality ${targetRoleName} project`,
      'Implement testing and CI/CD for your project',
    ],
    status: 'locked',
  });

  // Phase 4: Job Ready
  phases.push({
    name: 'Job Ready',
    order: 4,
    duration: `Weeks ${p3End + 1}-${p4End}`,
    skills: ['Interview Prep', 'Portfolio Polish', 'Networking'],
    milestones: [
      { title: 'Polish portfolio with 3+ projects', completed: false },
      { title: 'Practice 20+ technical interview questions', completed: false },
      { title: 'Update resume and LinkedIn profile', completed: false },
      { title: 'Apply to 10+ positions', completed: false },
    ],
    projects: [
      'Finalize portfolio website',
      'Prepare system design case studies',
    ],
    status: 'locked',
  });

  // Calculate estimates
  const totalMilestones = phases.reduce((sum, p) => sum + p.milestones.length, 0);
  const completedMilestones = phases.reduce(
    (sum, p) => sum + p.milestones.filter(m => m.completed).length, 0
  );

  // Determine current phase
  let currentPhase = 0;
  for (let i = 0; i < phases.length; i++) {
    if (phases[i].status === 'active') {
      currentPhase = i;
      break;
    }
    if (phases[i].status === 'completed') {
      currentPhase = i + 1;
    }
  }

  return {
    phases,
    estimatedTotalWeeks: totalWeeks,
    currentPhase: Math.min(currentPhase, phases.length - 1),
    completionPercentage: totalMilestones > 0
      ? Math.round((completedMilestones / totalMilestones) * 100)
      : 0,
  };
}

module.exports = { generateRoadmap };
