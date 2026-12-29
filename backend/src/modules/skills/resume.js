const { extract, supportedSkills } = require('./jobMatch');
const canonical = new Set(supportedSkills.map(name => name.toLowerCase()));

// Adapted from career-intelligence-platform v2. Only derived scores leave this module.

// ── CONSTANTS ──

const CRITICAL_SECTIONS = ['experience', 'skills', 'education'];
const OPTIONAL_SECTIONS = ['summary', 'objective', 'projects', 'certifications', 'awards'];

const SECTION_PATTERNS = [
  'experience', 'education', 'skills', 'projects',
  'summary', 'objective', 'certifications', 'awards',
  'work experience', 'professional experience', 'technical skills',
  'professional summary', 'career objective', 'career summary',
];

const ACTION_VERBS = [
  'developed', 'implemented', 'designed', 'built', 'led', 'managed',
  'optimized', 'deployed', 'architected', 'automated', 'reduced',
  'increased', 'improved', 'delivered', 'launched', 'created',
  'engineered', 'maintained', 'migrated', 'refactored', 'integrated',
  'configured', 'established', 'streamlined', 'coordinated', 'analyzed',
  'resolved', 'mentored', 'collaborated', 'tested', 'documented',
  'spearheaded', 'orchestrated', 'pioneered', 'accelerated', 'transformed',
];

const WEAK_VERBS = [
  'responsible for', 'duties included', 'helped with', 'worked on',
  'assisted in', 'participated in', 'was involved in', 'tasked with',
];

const GENERIC_STATEMENTS = [
  'team player', 'hard worker', 'self-motivated', 'detail-oriented',
  'fast learner', 'excellent communication', 'results-driven',
  'proven track record', 'go-getter', 'think outside the box',
];

const TECH_KEYWORDS = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'rust', 'ruby', 'php', 'swift', 'kotlin',
  'react', 'angular', 'vue', 'svelte', 'next.js', 'nuxt', 'express', 'django', 'flask', 'spring',
  'node.js', 'nodejs', 'deno', 'bun',
  'html', 'css', 'sass', 'tailwind', 'bootstrap',
  'sql', 'nosql', 'mongodb', 'postgresql', 'mysql', 'redis', 'elasticsearch',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'ci/cd', 'ci cd',
  'git', 'github', 'gitlab', 'bitbucket',
  'rest', 'rest api', 'graphql', 'grpc', 'websocket',
  'microservices', 'serverless', 'agile', 'scrum', 'tdd', 'bdd',
  'linux', 'unix', 'bash', 'shell',
  'machine learning', 'deep learning', 'data science', 'nlp',
  'figma', 'jira', 'confluence',
];

const CONTACT_PATTERNS = {
  email: /[\w.-]+@[\w.-]+\.\w{2,}/i,
  phone: /(\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}/,
  url: /https?:\/\/[^\s]+|linkedin\.com\/in\/[^\s]+|github\.com\/[^\s]+/i,
};

// ── HELPERS ──

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clamp(value, min = 0, max = 100) {
  const n = Number(value);
  if (Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function detectSections(text) {
  const detected = [];
  for (const section of SECTION_PATTERNS) {
    const regex = new RegExp(`(?:^|\\n)\\s*${escapeRegex(section)}\\s*(?:[:\\n|─—\\-]|$)`, 'im');
    if (regex.test(text)) {
      const normalized = section.replace(/^(professional |work |technical |career )/, '');
      if (!detected.includes(normalized)) {
        detected.push(normalized);
      }
    }
  }
  return detected;
}

function getLines(text) {
  return text.split(/\r?\n/);
}

function getBulletLines(lines) {
  return lines.filter(l => /^\s*[•\-\*▪▸►→]\s/.test(l));
}

function getContentLines(lines) {
  return lines.filter(l => l.trim().length > 0);
}

// ── 1. STRUCTURE & SECTIONS SCORE (0-100) ──

function calculateSectionScore(text, lines, detectedSections) {
  let presenceScore = 0;
  let headingScore = 0;
  let orderScore = 0;
  let balanceScore = 0;

  const criticalFound = CRITICAL_SECTIONS.filter(s => detectedSections.includes(s));
  const optionalFound = OPTIONAL_SECTIONS.filter(s => detectedSections.includes(s));
  presenceScore = Math.round((criticalFound.length / CRITICAL_SECTIONS.length) * 30);
  presenceScore += Math.round(Math.min(optionalFound.length / 3, 1) * 10);

  const headerLines = lines.filter(l => {
    const t = l.trim();
    return t.length > 0 && t.length < 60 && /^[A-Z]/.test(t) && !t.endsWith('.') && !/^\s*[•\-\*]/.test(l);
  });
  if (headerLines.length >= 4) headingScore = 20;
  else if (headerLines.length >= 3) headingScore = 15;
  else if (headerLines.length >= 2) headingScore = 10;
  else if (headerLines.length >= 1) headingScore = 5;

  const IDEAL_ORDER = ['summary', 'objective', 'experience', 'skills', 'projects', 'education', 'certifications'];
  const sectionPositions = {};
  for (const section of detectedSections) {
    const regex = new RegExp(`(?:^|\\n)\\s*(?:professional |work |technical |career )?${escapeRegex(section)}`, 'im');
    const match = text.match(regex);
    if (match) sectionPositions[section] = match.index;
  }
  const ordered = Object.entries(sectionPositions).sort((a, b) => a[1] - b[1]).map(e => e[0]);
  let longestSubseq = 0;
  let subIdx = 0;
  for (const sec of ordered) {
    const idealIdx = IDEAL_ORDER.indexOf(sec);
    if (idealIdx >= subIdx) { longestSubseq++; subIdx = idealIdx + 1; }
  }
  if (ordered.length > 0) {
    orderScore = Math.round((longestSubseq / Math.min(ordered.length, IDEAL_ORDER.length)) * 20);
  }

  balanceScore = 20;
  const totalLen = text.length;
  if (detectedSections.length >= 2) {
    const sectionStarts = [];
    for (const sec of detectedSections) {
      const regex = new RegExp(`(?:^|\\n)\\s*(?:professional |work |technical |career )?${escapeRegex(sec)}\\s*(?:[:\\n|─—\\-]|$)`, 'im');
      const match = text.match(regex);
      if (match) sectionStarts.push({ name: sec, start: match.index });
    }
    sectionStarts.sort((a, b) => a.start - b.start);
    for (let i = 0; i < sectionStarts.length; i++) {
      const end = i + 1 < sectionStarts.length ? sectionStarts[i + 1].start : totalLen;
      const ratio = (end - sectionStarts[i].start) / Math.max(totalLen, 1);
      if (ratio > 0.5) balanceScore -= 5;
      if (ratio < 0.03) balanceScore -= 5;
    }
  }
  balanceScore = Math.max(0, balanceScore);

  return clamp(presenceScore + headingScore + orderScore + balanceScore);
}

// ── 2. ATS FRIENDLINESS SCORE (0-100) ──

function calculateATSScore(text, lines) {
  let readabilityScore = 0;
  let formatCleanScore = 25;
  let contactScore = 0;
  let lengthScore = 0;

  const words = text.split(/\s+/).filter(w => w.length > 0);
  const avgWordLen = words.reduce((sum, w) => sum + w.length, 0) / Math.max(words.length, 1);
  if (avgWordLen >= 3 && avgWordLen <= 8) readabilityScore += 10;
  else readabilityScore += 5;
  const contentLines = getContentLines(lines);
  const readableLines = contentLines.filter(l => l.length >= 20 && l.length <= 150);
  readabilityScore += Math.round((readableLines.length / Math.max(contentLines.length, 1)) * 15);

  const specialCharCount = (text.match(/[^\w\s.,;:!?@#$%&*()\/\-+='"]/g) || []).length;
  if (specialCharCount / Math.max(text.length, 1) > 0.1) formatCleanScore -= 5;
  if (/\|[-─]+\|/.test(text)) formatCleanScore -= 8;
  if (/\[image\]|\.(png|jpg|jpeg|gif|svg)/i.test(text)) formatCleanScore -= 7;
  const capsLines = lines.filter(l => l.length > 3 && l === l.toUpperCase()).length;
  if (capsLines / Math.max(lines.length, 1) > 0.2) formatCleanScore -= 5;
  const shortLines = contentLines.filter(l => l.trim().length > 0 && l.trim().length < 30);
  if (shortLines.length / Math.max(contentLines.length, 1) > 0.4) formatCleanScore -= 5;
  formatCleanScore = Math.max(0, formatCleanScore);

  const firstBlock = lines.slice(0, 8).join('\n');
  let contactPoints = 0;
  if (CONTACT_PATTERNS.email.test(firstBlock)) contactPoints += 10;
  if (CONTACT_PATTERNS.phone.test(firstBlock)) contactPoints += 8;
  if (CONTACT_PATTERNS.url.test(firstBlock)) contactPoints += 7;
  contactScore = Math.min(25, contactPoints);

  const wordCount = words.length;
  if (wordCount < 150) lengthScore = 5;
  else if (wordCount < 300) lengthScore = 15;
  else if (wordCount <= 800) lengthScore = 25;
  else if (wordCount <= 1200) lengthScore = 18;
  else lengthScore = 10;

  return { score: clamp(readabilityScore + formatCleanScore + contactScore + lengthScore), wordCount };
}

// ── 3. SKILL & KEYWORD MATCH SCORE (0-100) ──

function calculateSkillMatchScore(text, targetRoleSkills, skills = extract(text)) {
  const mentions = name => new RegExp(
    '(?:^|[^a-z0-9])' + escapeRegex(name) + '(?![a-z0-9+#])', 'i'
  ).test(text);

  const detectedSkills = skills.map(name => name.toLowerCase());
  for (const kw of TECH_KEYWORDS) {
    if (canonical.has(kw) || ['nodejs', 'tailwind', 'rest api'].includes(kw)) continue;
    if (mentions(kw)) detectedSkills.push(kw);
  }
  const coverageScore = Math.round(Math.min(detectedSkills.length / 10, 1) * 35);

  const words = text.split(/\s+/).filter(w => w.length > 0);
  const density = detectedSkills.length / Math.max(words.length, 1);
  let frequencyScore;
  if (density < 0.005) frequencyScore = 5;
  else if (density <= 0.05) frequencyScore = 25;
  else frequencyScore = 10;

  let contextScore = 0;
  let contextualSkills = 0;
  for (const skill of detectedSkills.slice(0, 15)) {
    const regex = new RegExp(`\\b(?:${escapeRegex(skill)})\\b[^.]*\\b(?:${ACTION_VERBS.slice(0, 15).join('|')})`, 'i');
    const regex2 = new RegExp(`\\b(?:${ACTION_VERBS.slice(0, 15).join('|')})\\b[^.]*\\b(?:${escapeRegex(skill)})`, 'i');
    if (regex.test(text) || regex2.test(text)) contextualSkills++;
  }
  contextScore = Math.round(Math.min(contextualSkills / 5, 1) * 15);

  let roleScore = 0;
  const missingKeywords = [];
  if (targetRoleSkills && targetRoleSkills.length > 0) {
    let matched = 0;
    for (const skillName of targetRoleSkills) {
      const name = skillName.toLowerCase();
      if (canonical.has(name) ? detectedSkills.includes(name) : mentions(skillName)) matched++;
      else missingKeywords.push(skillName);
    }
    roleScore = Math.round((matched / Math.max(targetRoleSkills.length, 1)) * 25);
  } else {
    roleScore = Math.round(Math.min(density / 0.03, 1) * 25);
  }

  return {
    score: clamp(coverageScore + frequencyScore + contextScore + roleScore),
    detectedSkills,
    missingKeywords,
  };
}

// ── 4. EXPERIENCE QUALITY SCORE (0-100) ──

function calculateExperienceScore(text, lines) {
  const lowerText = text.toLowerCase();
  const bulletLines = getBulletLines(lines);

  let verbCount = 0;
  for (const verb of ACTION_VERBS) {
    const regex = new RegExp(`\\b${verb}(?:s|d|ed|ing)?\\b`, 'i');
    if (regex.test(text)) verbCount++;
  }
  const actionVerbScore = Math.round(Math.min(verbCount / 8, 1) * 30);

  let impactBullets = 0;
  let weakBullets = 0;
  for (const line of bulletLines) {
    const lower = line.toLowerCase();
    const hasAction = ACTION_VERBS.some(v => new RegExp(`\\b${v}`, 'i').test(line));
    const hasMetric = /\d+|%|\$|increase|decrease|improve|reduc|sav|growth|revenue|performance/.test(lower);
    if (hasAction || hasMetric) impactBullets++;
    if (WEAK_VERBS.some(wv => lower.includes(wv))) weakBullets++;
  }
  const bulletTotal = Math.max(bulletLines.length, 1);
  let impactScore = Math.round((impactBullets / bulletTotal) * 25);
  impactScore -= Math.round((weakBullets / bulletTotal) * 10);
  impactScore = Math.max(0, Math.min(30, impactScore));

  let roleScore = 0;
  const titlePatterns = /\b(?:developer|engineer|manager|designer|analyst|lead|architect|intern|consultant|specialist|coordinator|director)\b/i;
  const titleMatches = (text.match(new RegExp(titlePatterns.source, 'gi')) || []).length;
  if (titleMatches >= 2) roleScore = 20;
  else if (titleMatches >= 1) roleScore = 12;
  else roleScore = 4;

  let genericPenalty = 20;
  let genericCount = 0;
  for (const gs of GENERIC_STATEMENTS) {
    if (lowerText.includes(gs)) genericCount++;
  }
  genericPenalty -= Math.min(genericCount * 4, 15);
  genericPenalty = Math.max(0, genericPenalty);

  return clamp(actionVerbScore + impactScore + roleScore + genericPenalty);
}

// ── 5. QUANTIFICATION & IMPACT SCORE (0-100) ──

function calculateImpactScore(text, lines) {
  const bulletLines = getBulletLines(lines);

  const numberPatterns = [
    /\d+\s*%/g,
    /\$[\d,]+/g,
    /\b\d+x\b/gi,
    /\b\d+\+?\s*(?:users|customers|clients|projects|applications|teams|members|developers|engineers|requests|transactions)/gi,
  ];
  let numberCount = 0;
  for (const pat of numberPatterns) {
    const matches = text.match(pat);
    if (matches) numberCount += matches.length;
  }
  const numberScore = Math.round(Math.min(numberCount / 5, 1) * 35);

  const metricKeywords = [
    'performance', 'growth', 'reduction', 'increase', 'decrease', 'improved',
    'revenue', 'cost', 'savings', 'efficiency', 'throughput', 'latency',
    'uptime', 'availability', 'conversion', 'engagement', 'retention',
    'scale', 'traffic', 'load time',
  ];
  let metricCount = 0;
  const lowerText = text.toLowerCase();
  for (const mk of metricKeywords) {
    if (lowerText.includes(mk)) metricCount++;
  }
  const metricScore = Math.round(Math.min(metricCount / 5, 1) * 30);

  let outcomeBullets = 0;
  for (const line of bulletLines) {
    const lower = line.toLowerCase();
    const hasNumber = /\d/.test(line);
    const hasOutcome = /result|achiev|impact|deliver|launch|ship|complet|success|improv|reduc|increas|generat|sav/.test(lower);
    if (hasNumber || hasOutcome) outcomeBullets++;
  }
  const outcomeScore = Math.round((outcomeBullets / Math.max(bulletLines.length, 1)) * 35);

  return clamp(numberScore + metricScore + outcomeScore);
}

// ── 6. PROJECT QUALITY SCORE (0-100) ──

function calculateProjectScore(text, lines, detectedSections) {
  const hasProjectSection = detectedSections.includes('projects');
  if (!hasProjectSection) return clamp(15);

  const projectRegex = /(?:^|\n)\s*projects?\s*(?:[:\n|─—\-]|$)/im;
  const match = text.match(projectRegex);
  if (!match) return clamp(15);

  const startIdx = match.index + match[0].length;
  let endIdx = text.length;
  for (const sec of SECTION_PATTERNS) {
    if (sec === 'projects') continue;
    const nextRegex = new RegExp(`(?:^|\\n)\\s*${escapeRegex(sec)}\\s*(?:[:\\n|─—\\-]|$)`, 'im');
    const nextMatch = text.slice(startIdx).match(nextRegex);
    if (nextMatch && (startIdx + nextMatch.index) < endIdx) {
      endIdx = startIdx + nextMatch.index;
    }
  }
  const projectText = text.slice(startIdx, endIdx).trim();
  const projectLines = getLines(projectText);

  let presenceScore = 20;

  const projectContentLines = getContentLines(projectLines);
  let depthScore = 0;
  if (projectContentLines.length >= 10) depthScore = 25;
  else if (projectContentLines.length >= 6) depthScore = 20;
  else if (projectContentLines.length >= 3) depthScore = 12;
  else depthScore = 5;

  let techInProjects = 0;
  const projectLower = projectText.toLowerCase();
  for (const kw of TECH_KEYWORDS) {
    if (projectLower.includes(kw)) techInProjects++;
  }
  const techScore = Math.round(Math.min(techInProjects / 4, 1) * 25);

  const psoKeywords = [
    'built', 'created', 'developed', 'designed', 'implemented',
    'to solve', 'to address', 'to improve', 'resulting in', 'which led',
    'using', 'with', 'leveraging', 'utilizing',
    'features', 'functionality', 'architecture',
  ];
  let psoCount = 0;
  for (const pk of psoKeywords) {
    if (projectLower.includes(pk)) psoCount++;
  }
  const structureScore = Math.round(Math.min(psoCount / 6, 1) * 30);

  return clamp(presenceScore + depthScore + techScore + structureScore);
}

// ── 7. CONSISTENCY & HYGIENE SCORE (0-100) ──

function calculateConsistencyScore(text, lines) {
  let dateScore = 0;
  let gapScore = 25;
  let spellingScore = 20;
  let formatConsistencyScore = 0;

  const dateFormats = text.match(/\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/g) || [];
  const isoFormats = text.match(/\b\d{4}[\/\-]\d{1,2}\b/g) || [];
  const wordDateFormats = text.match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,]+\d{4}\b/gi) || [];
  const formatTypes = (dateFormats.length > 0 ? 1 : 0) + (isoFormats.length > 0 ? 1 : 0) + (wordDateFormats.length > 0 ? 1 : 0);

  if (formatTypes === 0) dateScore = 15;
  else if (formatTypes === 1) dateScore = 25;
  else dateScore = 10;

  const years = [];
  const yearMatches = text.match(/\b(20\d{2}|19\d{2})\b/g);
  if (yearMatches) {
    yearMatches.forEach(y => years.push(parseInt(y, 10)));
    years.sort((a, b) => b - a);
    for (let i = 1; i < years.length; i++) {
      if (years[i - 1] - years[i] > 3) {
        gapScore -= 8;
      }
    }
  }
  gapScore = Math.max(0, gapScore);

  const commonMisspellings = [
    'teh', 'recieve', 'acheive', 'occured', 'seperate', 'definately',
    'enviroment', 'managment', 'developement', 'responsibilites',
    'expereince', 'langauge', 'sucessful', 'independant',
  ];
  const lowerText = text.toLowerCase();
  let misspellCount = 0;
  for (const ms of commonMisspellings) {
    if (lowerText.includes(ms)) misspellCount++;
  }
  spellingScore -= Math.min(misspellCount * 5, 15);
  spellingScore = Math.max(0, spellingScore);

  const bulletLines = getBulletLines(lines);
  const bulletTypes = new Set();
  bulletLines.forEach(l => { const m = l.match(/^\s*([•\-\*▪▸►→])/); if (m) bulletTypes.add(m[1]); });
  if (bulletTypes.size <= 1) formatConsistencyScore += 10;
  else formatConsistencyScore += 3;

  const headerLines = lines.filter(l => {
    const t = l.trim();
    return t.length > 0 && t.length < 50 && /^[A-Z]/.test(t) && !t.endsWith('.') && !/^\s*[•\-\*]/.test(l);
  });
  const allUpper = headerLines.length > 0 && headerLines.every(h => h.trim() === h.trim().toUpperCase());
  const allTitle = headerLines.length > 0 && headerLines.every(h => /^[A-Z]/.test(h.trim()));
  if (allUpper || allTitle) formatConsistencyScore += 10;
  else if (headerLines.length > 0) formatConsistencyScore += 5;

  const doubleBlankCount = (text.match(/\n\s*\n\s*\n/g) || []).length;
  if (doubleBlankCount <= 2) formatConsistencyScore += 10;
  else formatConsistencyScore += 5;

  return clamp(dateScore + gapScore + spellingScore + formatConsistencyScore);
}

// ── FINAL SCORE CALCULATION ──

function calculateFinalScore(scores) {
  return clamp(Math.round(
    (scores.sectionScore * 0.15) +
    (scores.atsScore * 0.15) +
    (scores.skillMatchScore * 0.20) +
    (scores.experienceScore * 0.15) +
    (scores.impactScore * 0.15) +
    (scores.projectScore * 0.10) +
    (scores.consistencyScore * 0.10)
  ));
}

// ── ISSUE & SUGGESTION GENERATION ──
function generateImprovementSuggestions(scores, missingSections) {
  const suggestions = [];
  const sorted = [
    { key: 'sectionScore', label: 'Structure & Sections', score: scores.sectionScore },
    { key: 'atsScore', label: 'ATS Friendliness', score: scores.atsScore },
    { key: 'skillMatchScore', label: 'Skill & Keyword Match', score: scores.skillMatchScore },
    { key: 'experienceScore', label: 'Experience Quality', score: scores.experienceScore },
    { key: 'impactScore', label: 'Quantification & Impact', score: scores.impactScore },
    { key: 'projectScore', label: 'Project Quality', score: scores.projectScore },
    { key: 'consistencyScore', label: 'Consistency & Hygiene', score: scores.consistencyScore },
  ].sort((a, b) => a.score - b.score);

  for (const dim of sorted.slice(0, 3)) {
    if (dim.score < 70) {
      suggestions.push(`Improve ${dim.label} (currently ${dim.score}/100)`);
    }
  }
  if (missingSections.length > 0) {
    suggestions.push(`Add missing sections: ${missingSections.join(', ')}`);
  }
  if (scores.impactScore < 50) {
    suggestions.push('Add measurable achievements with numbers and percentages');
  }
  if (scores.experienceScore < 50) {
    suggestions.push('Replace passive language with strong action verbs');
  }

  return suggestions;
}
module.exports = function evaluate(text, targetRoleSkills) {
  const lines = getLines(text);
  const detectedSections = detectSections(text);
  const allExpected = ['experience', 'education', 'skills', 'projects', 'summary'];
  const missingSections = allExpected.filter(s => !detectedSections.includes(s));

  const sectionScore = calculateSectionScore(text, lines, detectedSections);
  const atsResult = calculateATSScore(text, lines);
  const skills = extract(text);
  const skillMatchResult = calculateSkillMatchScore(text, targetRoleSkills, skills);
  const experienceScore = calculateExperienceScore(text, lines);
  const impactScore = calculateImpactScore(text, lines);
  const projectScore = calculateProjectScore(text, lines, detectedSections);
  const consistencyScore = calculateConsistencyScore(text, lines);

  const scores = {
    sectionScore,
    atsScore: atsResult.score,
    skillMatchScore: skillMatchResult.score,
    experienceScore,
    impactScore,
    projectScore,
    consistencyScore,
  };

  const finalScore = calculateFinalScore(scores);

  return { scores, finalScore, skills,
    missingKeywords: skillMatchResult.missingKeywords,
    suggestions: generateImprovementSuggestions(scores, missingSections) };
};

module.exports.calculateSkillMatchScore = calculateSkillMatchScore;
module.exports.computeResumeHash = (text, role, skills) => require('node:crypto').createHash('sha256')
  .update(JSON.stringify(['unified-v1',text.trim(),role,skills])).digest('hex');
