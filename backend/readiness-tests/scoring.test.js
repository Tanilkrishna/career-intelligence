const {
  calculateSkillCoverage,
  calculateProjectRelevance,
  calculateExperienceWeight,
  calculateResumeQuality,
  calculateReadinessScore,
  identifySkillGaps,
  LEVEL_VALUE,
  IMPORTANCE_WEIGHT,
} = require('../src/modules/readiness/services/scoringService');

describe('LEVEL_VALUE and IMPORTANCE_WEIGHT constants', () => {
  it('exports expected level values', () => {
    expect(LEVEL_VALUE).toEqual({ none: 0, beginner: 1, intermediate: 2, advanced: 3 });
  });

  it('exports expected importance weights', () => {
    expect(IMPORTANCE_WEIGHT).toEqual({ core: 3, secondary: 2, 'nice-to-have': 1 });
  });
});

describe('calculateSkillCoverage', () => {
  it('returns 0 when requiredSkills is empty', () => {
    const result = calculateSkillCoverage({}, []);
    expect(result).toBe(0);
  });

  it('returns 0 when user has no matching skills', () => {
    const requiredSkills = [
      { skillId: 'skill1', minimumLevel: 'intermediate', importance: 'core' },
    ];
    const result = calculateSkillCoverage({}, requiredSkills);
    expect(result).toBe(0);
  });

  it('returns 100 when user fully covers all required skills', () => {
    const requiredSkills = [
      { skillId: 'skill1', minimumLevel: 'intermediate', importance: 'core' },
      { skillId: 'skill2', minimumLevel: 'beginner', importance: 'secondary' },
    ];
    const userSkillMap = {
      skill1: { verifiedLevel: 'advanced' },
      skill2: { verifiedLevel: 'beginner' },
    };
    const result = calculateSkillCoverage(userSkillMap, requiredSkills);
    expect(result).toBe(100);
  });

  it('calculates partial coverage correctly', () => {
    const requiredSkills = [
      { skillId: 'skill1', minimumLevel: 'advanced', importance: 'core' },
    ];
    const userSkillMap = {
      skill1: { verifiedLevel: 'beginner' },
    };
    // currentValue=1, requiredValue=3, ratio=1/3, weight=3
    // earnedWeight = (1/3)*3 = 1, totalWeight = 3
    // result = Math.round((1/3)*100) = 33
    const result = calculateSkillCoverage(userSkillMap, requiredSkills);
    expect(result).toBe(33);
  });

  it('caps ratio at 1 when user exceeds required level', () => {
    const requiredSkills = [
      { skillId: 'skill1', minimumLevel: 'beginner', importance: 'core' },
    ];
    const userSkillMap = {
      skill1: { verifiedLevel: 'advanced' },
    };
    // min(3,1)/1 = 1, weight=3 → earned=3, total=3 → 100
    const result = calculateSkillCoverage(userSkillMap, requiredSkills);
    expect(result).toBe(100);
  });

  it('uses verifiedLevel over claimedLevel when verified is not "unverified"', () => {
    const requiredSkills = [
      { skillId: 'skill1', minimumLevel: 'advanced', importance: 'core' },
    ];
    const userSkillMap = {
      skill1: { claimedLevel: 'beginner', verifiedLevel: 'advanced' },
    };
    const result = calculateSkillCoverage(userSkillMap, requiredSkills);
    expect(result).toBe(100);
  });

  it('gives no verified credit when verifiedLevel is "unverified"', () => {
    const requiredSkills = [
      { skillId: 'skill1', minimumLevel: 'advanced', importance: 'core' },
    ];
    const userSkillMap = {
      skill1: { claimedLevel: 'beginner', verifiedLevel: 'unverified' },
    };
    expect(calculateSkillCoverage(userSkillMap, requiredSkills)).toBe(0);
  });

  it('handles mixed coverage across multiple skills with different weights', () => {
    const requiredSkills = [
      { skillId: 'skill1', minimumLevel: 'advanced', importance: 'core' },       // weight 3
      { skillId: 'skill2', minimumLevel: 'intermediate', importance: 'secondary' }, // weight 2
      { skillId: 'skill3', minimumLevel: 'beginner', importance: 'nice-to-have' }, // weight 1
    ];
    const userSkillMap = {
      skill1: { verifiedLevel: 'none' },         // 0/3 * 3 = 0
      skill2: { verifiedLevel: 'intermediate' },  // 2/2 * 2 = 2
      // skill3 missing → 0/1 * 1 = 0
    };
    // totalWeight = 3+2+1 = 6, earnedWeight = 0+2+0 = 2
    // Math.round((2/6)*100) = 33
    const result = calculateSkillCoverage(userSkillMap, requiredSkills);
    expect(result).toBe(33);
  });

  it('resolves skillId from nested _id object', () => {
    const requiredSkills = [
      { skillId: { _id: { toString: () => 'abc123' }, name: 'React' }, minimumLevel: 'beginner', importance: 'core' },
    ];
    const userSkillMap = {
      abc123: { verifiedLevel: 'beginner' },
    };
    const result = calculateSkillCoverage(userSkillMap, requiredSkills);
    expect(result).toBe(100);
  });
});

describe('calculateProjectRelevance', () => {
  it('returns 20 for 0 projects', () => {
    expect(calculateProjectRelevance(0)).toBe(20);
  });

  it('returns 40 for 1 project', () => {
    expect(calculateProjectRelevance(1)).toBe(40);
  });

  it('returns 60 for 2 projects', () => {
    expect(calculateProjectRelevance(2)).toBe(60);
  });

  it('returns 75 for 3 projects', () => {
    expect(calculateProjectRelevance(3)).toBe(75);
  });

  it('returns 90 for 4 projects', () => {
    expect(calculateProjectRelevance(4)).toBe(90);
  });

  it('returns 90 for 5+ projects', () => {
    expect(calculateProjectRelevance(5)).toBe(90);
  });

  it('returns 20 for negative project count', () => {
    expect(calculateProjectRelevance(-1)).toBe(20);
  });
});

describe('calculateExperienceWeight', () => {
  it('returns 20 for 0 years', () => {
    expect(calculateExperienceWeight(0)).toBe(20);
  });

  it('returns 40 for 1 year', () => {
    expect(calculateExperienceWeight(1)).toBe(40);
  });

  it('returns 60 for 2 years', () => {
    expect(calculateExperienceWeight(2)).toBe(60);
  });

  it('returns 75 for 3 years', () => {
    expect(calculateExperienceWeight(3)).toBe(75);
  });

  it('returns 90 for 4 years', () => {
    expect(calculateExperienceWeight(4)).toBe(90);
  });

  it('returns 90 for 5+ years', () => {
    expect(calculateExperienceWeight(5)).toBe(90);
  });

  it('returns 20 for negative years', () => {
    expect(calculateExperienceWeight(-1)).toBe(20);
  });
});

describe('calculateResumeQuality', () => {
  it('returns 10 for score of 1', () => {
    expect(calculateResumeQuality(1)).toBe(10);
  });

  it('returns 100 for score of 10', () => {
    expect(calculateResumeQuality(10)).toBe(100);
  });

  it('returns 50 for undefined (defaults to 5)', () => {
    expect(calculateResumeQuality(undefined)).toBe(50);
  });

  it('returns 50 for null (defaults to 5)', () => {
    expect(calculateResumeQuality(null)).toBe(50);
  });

  it('treats 0 as falsy, defaults to 5, returns 50', () => {
    // 0 || 5 = 5, clamped to 5, (5/10)*100 = 50
    expect(calculateResumeQuality(0)).toBe(50);
  });

  it('clamps 11 to 10 and returns 100', () => {
    expect(calculateResumeQuality(11)).toBe(100);
  });

  it('returns 50 for NaN (defaults to 5)', () => {
    expect(calculateResumeQuality(NaN)).toBe(50);
  });

  it('handles mid-range score of 5', () => {
    expect(calculateResumeQuality(5)).toBe(50);
  });

  it('handles score of 7', () => {
    expect(calculateResumeQuality(7)).toBe(70);
  });
});

describe('calculateReadinessScore', () => {
  it('returns Beginner for all zero scores', () => {
    const result = calculateReadinessScore({
      skillCoverage: 0,
      projectRelevance: 0,
      experienceWeight: 0,
      resumeQuality: 0,
    });
    expect(result.overall).toBe(0);
    expect(result.interpretation).toBe('Beginner');
    expect(result.breakdown).toEqual({
      skillCoverage: 0,
      projectRelevance: 0,
      experienceWeight: 0,
      resumeQuality: 0,
    });
  });

  it('returns Job Ready for all 100 scores', () => {
    const result = calculateReadinessScore({
      skillCoverage: 100,
      projectRelevance: 100,
      experienceWeight: 100,
      resumeQuality: 100,
    });
    expect(result.overall).toBe(100);
    expect(result.interpretation).toBe('Job Ready');
  });

  it('applies correct weights (0.6, 0.2, 0.1, 0.1)', () => {
    const result = calculateReadinessScore({
      skillCoverage: 50,
      projectRelevance: 50,
      experienceWeight: 50,
      resumeQuality: 50,
    });
    // 50*0.6 + 50*0.2 + 50*0.1 + 50*0.1 = 30+10+5+5 = 50
    expect(result.overall).toBe(50);
    expect(result.interpretation).toBe('Intermediate');
  });

  it('handles mixed values correctly', () => {
    const result = calculateReadinessScore({
      skillCoverage: 80,
      projectRelevance: 60,
      experienceWeight: 40,
      resumeQuality: 70,
    });
    // 80*0.6 + 60*0.2 + 40*0.1 + 70*0.1 = 48+12+4+7 = 71
    expect(result.overall).toBe(71);
    expect(result.interpretation).toBe('Advanced');
  });

  // Boundary interpretation tests
  it('returns Beginner for overall 29', () => {
    // Need: x*0.6 + y*0.2 + z*0.1 + w*0.1 = 29
    // Use skillCoverage=48, rest=0: 48*0.6=28.8 → rounds to 29
    const result = calculateReadinessScore({
      skillCoverage: 48,
      projectRelevance: 0,
      experienceWeight: 0,
      resumeQuality: 2,
    });
    // 48*0.6 + 0 + 0 + 0.2 = 28.8 + 0.2 = 29
    expect(result.overall).toBe(29);
    expect(result.interpretation).toBe('Beginner');
  });

  it('returns Developing for overall 30', () => {
    const result = calculateReadinessScore({
      skillCoverage: 50,
      projectRelevance: 0,
      experienceWeight: 0,
      resumeQuality: 0,
    });
    // 50*0.6 = 30
    expect(result.overall).toBe(30);
    expect(result.interpretation).toBe('Developing');
  });

  it('returns Developing for overall 49', () => {
    // 81*0.6 + 0 + 0 + 10*0.1 = 48.6 + 1 = 49.6 → rounds to 50? No.
    // 80*0.6 + 5*0.2 + 0 + 0 = 48 + 1 = 49
    const result = calculateReadinessScore({
      skillCoverage: 80,
      projectRelevance: 5,
      experienceWeight: 0,
      resumeQuality: 0,
    });
    expect(result.overall).toBe(49);
    expect(result.interpretation).toBe('Developing');
  });

  it('returns Intermediate for overall 50', () => {
    const result = calculateReadinessScore({
      skillCoverage: 50,
      projectRelevance: 50,
      experienceWeight: 50,
      resumeQuality: 50,
    });
    expect(result.overall).toBe(50);
    expect(result.interpretation).toBe('Intermediate');
  });

  it('returns Intermediate for overall 69', () => {
    // 100*0.6 + 45*0.2 + 0 + 0 = 60+9 = 69
    const result = calculateReadinessScore({
      skillCoverage: 100,
      projectRelevance: 45,
      experienceWeight: 0,
      resumeQuality: 0,
    });
    expect(result.overall).toBe(69);
    expect(result.interpretation).toBe('Intermediate');
  });

  it('returns Advanced for overall 70', () => {
    // 100*0.6 + 50*0.2 + 0 + 0 = 60+10 = 70
    const result = calculateReadinessScore({
      skillCoverage: 100,
      projectRelevance: 50,
      experienceWeight: 0,
      resumeQuality: 0,
    });
    expect(result.overall).toBe(70);
    expect(result.interpretation).toBe('Advanced');
  });

  it('returns Advanced for overall 84', () => {
    // 100*0.6 + 100*0.2 + 40*0.1 + 0 = 60+20+4 = 84
    const result = calculateReadinessScore({
      skillCoverage: 100,
      projectRelevance: 100,
      experienceWeight: 40,
      resumeQuality: 0,
    });
    expect(result.overall).toBe(84);
    expect(result.interpretation).toBe('Advanced');
  });

  it('returns Job Ready for overall 85', () => {
    // 100*0.6 + 100*0.2 + 50*0.1 + 0 = 60+20+5 = 85
    const result = calculateReadinessScore({
      skillCoverage: 100,
      projectRelevance: 100,
      experienceWeight: 50,
      resumeQuality: 0,
    });
    expect(result.overall).toBe(85);
    expect(result.interpretation).toBe('Job Ready');
  });

  it('includes breakdown in the result', () => {
    const input = {
      skillCoverage: 70,
      projectRelevance: 60,
      experienceWeight: 50,
      resumeQuality: 40,
    };
    const result = calculateReadinessScore(input);
    expect(result.breakdown).toEqual(input);
  });
});

describe('identifySkillGaps', () => {
  it('marks skills as met when user meets required level', () => {
    const requiredSkills = [
      { skillId: { _id: { toString: () => 's1' }, name: 'React' }, minimumLevel: 'intermediate', importance: 'core' },
    ];
    const userSkillMap = {
      s1: { verifiedLevel: 'advanced' },
    };
    const gaps = identifySkillGaps(userSkillMap, requiredSkills);
    expect(gaps).toHaveLength(1);
    expect(gaps[0].met).toBe(true);
    expect(gaps[0].gap).toBe(0);
    expect(gaps[0].priority).toBe('met');
    expect(gaps[0].skillName).toBe('React');
  });

  it('identifies gap of 1 as medium priority', () => {
    const requiredSkills = [
      { skillId: { _id: { toString: () => 's1' }, name: 'Node' }, minimumLevel: 'intermediate', importance: 'core' },
    ];
    const userSkillMap = {
      s1: { verifiedLevel: 'beginner' },
    };
    const gaps = identifySkillGaps(userSkillMap, requiredSkills);
    expect(gaps[0].met).toBe(false);
    expect(gaps[0].gap).toBe(1);
    expect(gaps[0].priority).toBe('medium');
  });

  it('identifies gap of 2 as high priority', () => {
    const requiredSkills = [
      { skillId: { _id: { toString: () => 's1' }, name: 'Python' }, minimumLevel: 'advanced', importance: 'core' },
    ];
    const userSkillMap = {
      s1: { verifiedLevel: 'beginner' },
    };
    const gaps = identifySkillGaps(userSkillMap, requiredSkills);
    expect(gaps[0].met).toBe(false);
    expect(gaps[0].gap).toBe(2);
    expect(gaps[0].priority).toBe('high');
  });

  it('identifies gap of 3 as critical priority', () => {
    const requiredSkills = [
      { skillId: { _id: { toString: () => 's1' }, name: 'Go' }, minimumLevel: 'advanced', importance: 'core' },
    ];
    const userSkillMap = {};
    const gaps = identifySkillGaps(userSkillMap, requiredSkills);
    // none=0, advanced=3 → gap=3
    expect(gaps[0].met).toBe(false);
    expect(gaps[0].gap).toBe(3);
    expect(gaps[0].priority).toBe('critical');
  });

  it('sorts by priority: critical > high > medium > met', () => {
    const requiredSkills = [
      { skillId: { _id: { toString: () => 's1' }, name: 'Met Skill' }, minimumLevel: 'beginner', importance: 'secondary' },
      { skillId: { _id: { toString: () => 's2' }, name: 'Critical Skill' }, minimumLevel: 'advanced', importance: 'core' },
      { skillId: { _id: { toString: () => 's3' }, name: 'Medium Skill' }, minimumLevel: 'intermediate', importance: 'core' },
      { skillId: { _id: { toString: () => 's4' }, name: 'High Skill' }, minimumLevel: 'advanced', importance: 'secondary' },
    ];
    const userSkillMap = {
      s1: { verifiedLevel: 'advanced' },   // met
      // s2 missing → none vs advanced → gap 3 → critical
      s3: { verifiedLevel: 'beginner' },    // gap 1 → medium
      s4: { verifiedLevel: 'beginner' },    // gap 2 → high
    };
    const gaps = identifySkillGaps(userSkillMap, requiredSkills);
    expect(gaps[0].priority).toBe('critical');
    expect(gaps[0].skillName).toBe('Critical Skill');
    expect(gaps[1].priority).toBe('high');
    expect(gaps[1].skillName).toBe('High Skill');
    expect(gaps[2].priority).toBe('medium');
    expect(gaps[2].skillName).toBe('Medium Skill');
    expect(gaps[3].priority).toBe('met');
    expect(gaps[3].skillName).toBe('Met Skill');
  });

  it('sorts by importance weight within same priority', () => {
    const requiredSkills = [
      { skillId: { _id: { toString: () => 's1' }, name: 'NiceToHave' }, minimumLevel: 'intermediate', importance: 'nice-to-have' },
      { skillId: { _id: { toString: () => 's2' }, name: 'Core' }, minimumLevel: 'intermediate', importance: 'core' },
      { skillId: { _id: { toString: () => 's3' }, name: 'Secondary' }, minimumLevel: 'intermediate', importance: 'secondary' },
    ];
    const userSkillMap = {
      s1: { verifiedLevel: 'beginner' }, // gap 1 → medium
      s2: { verifiedLevel: 'beginner' }, // gap 1 → medium
      s3: { verifiedLevel: 'beginner' }, // gap 1 → medium
    };
    const gaps = identifySkillGaps(userSkillMap, requiredSkills);
    // All medium priority, sorted by importance weight desc: core(3) > secondary(2) > nice-to-have(1)
    expect(gaps[0].skillName).toBe('Core');
    expect(gaps[1].skillName).toBe('Secondary');
    expect(gaps[2].skillName).toBe('NiceToHave');
  });

  it('returns correct structure for each gap entry', () => {
    const requiredSkills = [
      { skillId: { _id: { toString: () => 's1' }, name: 'TypeScript' }, minimumLevel: 'advanced', importance: 'core' },
    ];
    const userSkillMap = {
      s1: { verifiedLevel: 'intermediate' },
    };
    const gaps = identifySkillGaps(userSkillMap, requiredSkills);
    expect(gaps[0]).toEqual({
      skillName: 'TypeScript',
      skillId: 's1',
      claimedLevel: null,
      currentLevel: 'intermediate',
      requiredLevel: 'advanced',
      importance: 'core',
      met: false,
      gap: 1,
      priority: 'medium',
    });
  });

  it('returns empty array when no required skills', () => {
    const gaps = identifySkillGaps({}, []);
    expect(gaps).toEqual([]);
  });

  it('uses "Unknown" as skillName when skillId has no name', () => {
    const requiredSkills = [
      { skillId: 'rawid', minimumLevel: 'beginner', importance: 'core' },
    ];
    const gaps = identifySkillGaps({}, requiredSkills);
    expect(gaps[0].skillName).toBe('Unknown');
  });
});

it('retains self reports separately from demonstrated coverage', () => {
  const requirements = [{ skillId: 'id', minimumLevel: 'advanced', importance: 'core' }];
  const skills = { id: { claimedLevel: 'advanced' } };
  const [gap] = identifySkillGaps(skills, requirements);
  expect(gap.claimedLevel).toBe('advanced');
  expect(gap.met).toBe(false);
  expect(calculateSkillCoverage(skills, requirements)).toBe(0);
  skills.id.verifiedLevel = 'beginner';
  expect(identifySkillGaps(skills, requirements)[0].gap).toBe(2);
  expect(calculateSkillCoverage(skills, requirements)).toBe(33);
});

it('matches whole technical terms in resume and role requirements', () => {
  const { calculateSkillMatchScore } = require('../src/modules/skills/resume');
  const missing = ['Java', 'SQL', 'Go', 'Git', 'C'];
  const result = calculateSkillMatchScore('JavaScript NoSQL Django GitHub C# C++ Node.js.', [...missing, 'C#', 'C++', 'Node.js']);
  expect(result.missingKeywords).toEqual(missing);
  for (const term of ['java', 'sql', 'go', 'git']) expect(result.detectedSkills.includes(term)).toBe(false);
});

it('interpolates experience and stays monotonic for each month', () => {
  const { upsertProfileSchema } = require('../src/modules/readiness/validators/careerSchemas');
  expect(upsertProfileSchema.safeParse({ yearsExperience: 0.5 }).success).toBe(true);
  expect(calculateExperienceWeight(0.5)).toBe(30);
  expect(calculateExperienceWeight(1.5)).toBe(50);
  for (let month = 1; month <= 60; month++) {
    expect(calculateExperienceWeight(month / 12)).toBeGreaterThanOrEqual(calculateExperienceWeight((month - 1) / 12));
  }
});

it('invalidates resume results on role, skill or layout changes', () => {
  const { computeResumeHash } = require('../src/modules/skills/resume');
  const hash = computeResumeHash('Skills\nReact', 'a', ['React']);
  expect(computeResumeHash('Skills\nReact', 'a', ['React'])).toBe(hash);
  expect(computeResumeHash('Skills\nReact', 'b', ['React'])).not.toBe(hash);
  expect(computeResumeHash('Skills\nReact', 'a', ['SQL'])).not.toBe(hash);
  expect(computeResumeHash('Skills React', 'a', ['React'])).not.toBe(hash);
});
