// Initial coaching targets, not measured hiring thresholds.
module.exports = [
  {
    role: 'Frontend Engineer',
    requiredSkills: [
      { skillName: 'React', targetScore: 80, weight: 10, priority: 'Mandatory' },
      { skillName: 'Tailwind CSS', targetScore: 50, weight: 3, priority: 'Preferred' }
    ]
  },
  {
    role: 'Backend Engineer',
    requiredSkills: [
      { skillName: 'Node.js', targetScore: 80, weight: 10, priority: 'Mandatory' },
      { skillName: 'Express', targetScore: 70, weight: 8, priority: 'Mandatory' },
      { skillName: 'Mongoose', targetScore: 60, weight: 5, priority: 'Preferred' },
      { skillName: 'MongoDB', targetScore: 60, weight: 5, priority: 'Preferred' }
    ]
  },
  {
    role: 'Fullstack JavaScript Engineer',
    requiredSkills: [
      { skillName: 'React', targetScore: 80, weight: 10, priority: 'Mandatory' },
      { skillName: 'Node.js', targetScore: 80, weight: 10, priority: 'Mandatory' },
      { skillName: 'Express', targetScore: 60, weight: 7, priority: 'Preferred' },
      { skillName: 'MongoDB', targetScore: 60, weight: 7, priority: 'Preferred' }
    ]
  }
];
