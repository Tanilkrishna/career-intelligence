const mongoose = require('mongoose');
const crypto = require('crypto');
const ResumeEvaluation = require('../models/ResumeEvaluation');
const CareerProfile = require('../models/CareerProfile');
const JobRole = require('../models/JobRole');
const { recomputeCareerProfile } = require('./careerComputationService');
const Skill = require('../models/Skill');
const UserSkill = require('../models/UserSkill');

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

function hasSkill(text, name) {
  const term = name.trim();
  return !!term && new RegExp(
    '(?<![\\p{L}\\p{N}_+#])' + escapeRegex(term) +
    '(?![\\p{L}\\p{N}_#]|\\+\\+)', 'iu'
  ).test(text);
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clamp(value, min = 0, max = 100) {
  const n = Number(value);
  if (Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function computeResumeHash(text, role, skills) {
  // Preserve layout and case because both affect evaluation.
  const inputs = JSON.stringify(['skills-v3', text.trim(), role || null, skills]);
  return crypto.createHash('sha256').update(inputs).digest('hex');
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

function calculateSkillMatchScore(text, targetRoleSkills) {
  const lowerText = text.toLowerCase();

  const detectedSkills = [];
  for (const kw of TECH_KEYWORDS) {
    if (hasSkill(lowerText, kw) && !detectedSkills.includes(kw)) detectedSkills.push(kw);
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
  const action = new RegExp('\\b(?:' + ACTION_VERBS.slice(0, 15).join('|') + ')\\b', 'i');
  const examples = text.split(/[!?\n]|\.(?=\s|$)/).filter(line => action.test(line));
  for (const skill of detectedSkills.slice(0, 15)) {
    if (examples.some(line => hasSkill(line, skill))) contextualSkills++;
  }
  contextScore = Math.round(Math.min(contextualSkills / 5, 1) * 15);

  let roleScore = 0;
  const missingKeywords = [];
  if (targetRoleSkills && targetRoleSkills.length > 0) {
    let matched = 0;
    for (const skillName of targetRoleSkills) {
      if (hasSkill(lowerText, skillName)) matched++;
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
    if (hasSkill(projectLower, kw)) techInProjects++;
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

function generateIssues(scores, detectedSections, missingSections, missingKeywords, wordCount, bulletPointCount) {
  const issues = [];

  const criticalMissing = CRITICAL_SECTIONS.filter(s => missingSections.includes(s));
  if (criticalMissing.length > 0) {
    issues.push({
      category: 'structure',
      severity: 'critical',
      message: `Missing critical sections: ${criticalMissing.join(', ')}`,
      suggestion: `Add these required sections: ${criticalMissing.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')}`,
    });
  }
  const optionalMissing = ['summary', 'projects'].filter(s => missingSections.includes(s));
  if (optionalMissing.length > 0) {
    issues.push({
      category: 'structure',
      severity: 'warning',
      message: `Missing recommended sections: ${optionalMissing.join(', ')}`,
      suggestion: `Consider adding: ${optionalMissing.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')}`,
    });
  }

  if (wordCount < 150) {
    issues.push({ category: 'ats', severity: 'critical', message: `Resume is too short (${wordCount} words)`, suggestion: 'Expand with more details. Aim for 300-800 words.' });
  } else if (wordCount > 1200) {
    issues.push({ category: 'ats', severity: 'warning', message: `Resume is too long (${wordCount} words)`, suggestion: 'Trim to most relevant info. Aim for 300-800 words.' });
  }
  if (scores.atsScore < 50) {
    issues.push({ category: 'ats', severity: 'warning', message: 'Low ATS compatibility', suggestion: 'Use simple formatting, avoid tables/images, and include contact info at the top.' });
  }

  if (missingKeywords.length > 0) {
    issues.push({
      category: 'keyword',
      severity: missingKeywords.length > 3 ? 'critical' : 'warning',
      message: `Missing ${missingKeywords.length} role-relevant keyword${missingKeywords.length > 1 ? 's' : ''}`,
      suggestion: `Consider adding: ${missingKeywords.slice(0, 6).join(', ')}`,
    });
  }
  if (scores.skillMatchScore < 40) {
    issues.push({ category: 'keyword', severity: 'warning', message: 'Low keyword density for technical roles', suggestion: 'Add more specific technical skills, tools, and frameworks.' });
  }

  if (scores.experienceScore < 40) {
    issues.push({ category: 'experience', severity: 'warning', message: 'Experience descriptions need improvement', suggestion: 'Start bullets with strong action verbs. Avoid generic phrases like "responsible for".' });
  }

  if (scores.impactScore < 40) {
    issues.push({ category: 'impact', severity: 'warning', message: 'Low quantification in achievements', suggestion: 'Add numbers, percentages, and metrics to demonstrate measurable impact.' });
  }

  if (scores.projectScore < 30) {
    issues.push({ category: 'project', severity: 'warning', message: 'Project section is weak or missing', suggestion: 'Add a Projects section with tech stack, problem description, and outcomes for each project.' });
  }

  if (scores.consistencyScore < 50) {
    issues.push({ category: 'consistency', severity: 'warning', message: 'Formatting inconsistencies detected', suggestion: 'Use consistent date formats, bullet styles, and header casing throughout.' });
  }

  if (bulletPointCount < 5) {
    issues.push({ category: 'formatting', severity: 'warning', message: `Only ${bulletPointCount} bullet point${bulletPointCount !== 1 ? 's' : ''} detected`, suggestion: 'Use bullets to highlight achievements. Aim for 3-5 per role.' });
  }

  return issues;
}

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

function generateScoreExplanations(scores, detectedSections, missingSections, detectedSkills, missingKeywords, wordCount, bulletPointCount) {
  const explanations = [];

  if (scores.sectionScore < 70) {
    const reasons = [];
    const sug = [];
    const criticalMissing = ['experience', 'skills', 'education'].filter(s => missingSections.includes(s));
    if (criticalMissing.length > 0) reasons.push(`Missing critical sections: ${criticalMissing.join(', ')}`);
    if (detectedSections.length < 3) reasons.push(`Only ${detectedSections.length} section(s) detected`);
    if (reasons.length === 0) reasons.push('Section structure is good but could be stronger');
    sug.push('Add all standard resume sections: Summary, Experience, Skills, Education, Projects');
    if (criticalMissing.length > 0) sug.push(`Add missing: ${criticalMissing.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')}`);
    if (scores.sectionScore >= 50) sug.push('Consider reordering sections to lead with your strongest content');
    explanations.push({ dimension: 'Structure & Sections', score: scores.sectionScore, reason: reasons.join('. '), suggestions: sug });
  }

  if (scores.atsScore < 70) {
    const reasons = [];
    const sug = [];
    if (wordCount < 150) reasons.push(`Resume is very short (${wordCount} words)`);
    else if (wordCount > 1200) reasons.push(`Resume is too long (${wordCount} words)`);
    if (scores.atsScore < 50) reasons.push('Low ATS compatibility — formatting or structure issues detected');
    else reasons.push('ATS compatibility is decent but has room for improvement');
    sug.push('Use clean, single-column formatting without tables or images');
    sug.push('Include email, phone, and LinkedIn URL in the first few lines');
    if (wordCount < 300) sug.push(`Expand resume content — aim for 300-800 words (currently ${wordCount})`);
    explanations.push({ dimension: 'ATS Friendliness', score: scores.atsScore, reason: reasons.join('. '), suggestions: sug });
  }

  if (scores.skillMatchScore < 70) {
    const reasons = [];
    const sug = [];
    if (detectedSkills.length < 5) reasons.push(`Only ${detectedSkills.length} technical skill(s) detected`);
    if (missingKeywords.length > 0) reasons.push(`Missing ${missingKeywords.length} role-relevant keyword(s)`);
    if (reasons.length === 0) reasons.push(scores.skillMatchScore < 50 ? 'Low keyword density for technical roles' : 'Good keyword coverage but could include more role-specific terms');
    sug.push('Add a dedicated Technical Skills section listing languages, frameworks, and tools');
    if (missingKeywords.length > 0) sug.push(`Add missing keywords: ${missingKeywords.slice(0, 5).join(', ')}`);
    sug.push('Mention technologies in context within experience bullet points');
    explanations.push({ dimension: 'Skill & Keyword Match', score: scores.skillMatchScore, reason: reasons.join('. '), suggestions: sug });
  }

  if (scores.experienceScore < 70) {
    const sug = [];
    sug.push('Start each bullet point with a strong action verb (e.g., Developed, Implemented, Optimized)');
    sug.push('Remove generic phrases like "responsible for" or "duties included"');
    if (scores.experienceScore < 50) sug.push('Include specific role titles and company names');
    else sug.push('Add more detail to your strongest experience entries to make them stand out');
    explanations.push({ dimension: 'Experience Quality', score: scores.experienceScore, reason: scores.experienceScore < 50 ? 'Experience descriptions lack strong action verbs or contain generic language' : 'Experience section is solid but could use stronger impact statements', suggestions: sug });
  }

  if (scores.impactScore < 70) {
    const sug = [];
    sug.push('Add quantified achievements with numbers, percentages, or dollar amounts');
    sug.push('Use outcome-driven language: "Reduced load time by 40%" instead of "Worked on performance"');
    if (bulletPointCount < 5) sug.push(`Add more bullet points with measurable results (currently only ${bulletPointCount})`);
    explanations.push({ dimension: 'Quantification & Impact', score: scores.impactScore, reason: scores.impactScore < 50 ? `Low quantification — few measurable achievements found${bulletPointCount < 5 ? ` (only ${bulletPointCount} bullet points)` : ''}` : 'Some quantification present but more metrics would strengthen your resume', suggestions: sug });
  }

  if (scores.projectScore < 70) {
    const sug = [];
    if (missingSections.includes('projects')) {
      sug.push('Add a Projects section showcasing 2-3 relevant projects');
    }
    sug.push('For each project, describe the problem, your solution, tech stack used, and outcome');
    sug.push('Include links to GitHub repos or live demos where possible');
    explanations.push({ dimension: 'Project Quality', score: scores.projectScore, reason: missingSections.includes('projects') ? 'No Projects section found in resume' : scores.projectScore < 50 ? 'Project descriptions lack depth, tech details, or outcomes' : 'Projects are described but could benefit from more technical detail and outcomes', suggestions: sug });
  }

  if (scores.consistencyScore < 70) {
    const sug = [];
    sug.push('Use a single, consistent date format throughout (e.g., "Jan 2024" or "01/2024")');
    sug.push('Standardize bullet point styles — use the same symbol throughout');
    if (scores.consistencyScore < 50) sug.push('Check for spelling errors and inconsistent capitalization in headers');
    else sug.push('Review for minor formatting inconsistencies that could distract reviewers');
    explanations.push({ dimension: 'Consistency & Hygiene', score: scores.consistencyScore, reason: scores.consistencyScore < 50 ? 'Formatting inconsistencies detected in dates, bullets, or header styles' : 'Minor formatting inconsistencies detected — small fixes can boost this score', suggestions: sug });
  }

  return explanations;
}

function getScoreInterpretation(finalScore) {
  if (finalScore >= 81) return { label: 'Excellent', description: 'Strong coverage of the résumé checks in this report' };
  if (finalScore >= 61) return { label: 'Strong', description: 'ATS-friendly — minor improvements can make it stand out more' };
  if (finalScore >= 31) return { label: 'Improving', description: 'Has potential but needs targeted fixes to pass ATS filters' };
  return { label: 'Weak', description: 'Review missing sections and give concrete examples of your work' };
}

// ── MAIN FUNCTIONS ──

async function evaluateResume(userId, { inputType, resumeText, fileName, targetRoleId }) {
  const text = resumeText.trim();
  const lines = getLines(text);

  let targetRoleSkills = [];
  if (targetRoleId) {
    const jobRole = await JobRole.findById(targetRoleId).populate('requiredSkills.skillId').lean();
    if (jobRole) {
      targetRoleSkills = jobRole.requiredSkills.map(rs => rs.skillId?.name).filter(Boolean);
    }
  }

  const resumeHash = computeResumeHash(text, targetRoleId, targetRoleSkills);
  const previousEval = await ResumeEvaluation.findOne({ userId }).sort({ createdAt: -1 }).lean();
  const contentUnchanged = !!(previousEval && previousEval.resumeHash && previousEval.resumeHash === resumeHash);

  // P2.3: If content unchanged, return cached result instead of re-computing
  if (contentUnchanged && previousEval) {
    await ResumeEvaluation.create({
      userId, inputType,
      resumeText: text,
      fileName: fileName || undefined,
      resumeHash,
      contentUnchanged: true,
      sectionScore: previousEval.sectionScore,
      atsScore: previousEval.atsScore,
      skillMatchScore: previousEval.skillMatchScore,
      experienceScore: previousEval.experienceScore,
      impactScore: previousEval.impactScore,
      projectScore: previousEval.projectScore,
      consistencyScore: previousEval.consistencyScore,
      finalScore: previousEval.finalScore,
      structureScore: previousEval.structureScore,
      keywordScore: previousEval.keywordScore,
      formattingScore: previousEval.formattingScore,
      overallScore: previousEval.overallScore,
      issues: previousEval.issues,
      detectedSections: previousEval.detectedSections,
      missingSections: previousEval.missingSections,
      detectedSkills: previousEval.detectedSkills,
      detectedKeywords: previousEval.detectedKeywords,
      missingKeywords: previousEval.missingKeywords,
      improvementSuggestions: previousEval.improvementSuggestions,
      wordCount: previousEval.wordCount,
      bulletPointCount: previousEval.bulletPointCount,
      scoreExplanations: previousEval.scoreExplanations,
      interpretation: previousEval.interpretation,
    });

    return {
      evaluationId: previousEval._id,
      scores: {
        sectionScore: previousEval.sectionScore,
        atsScore: previousEval.atsScore,
        skillMatchScore: previousEval.skillMatchScore,
        experienceScore: previousEval.experienceScore,
        impactScore: previousEval.impactScore,
        projectScore: previousEval.projectScore,
        consistencyScore: previousEval.consistencyScore,
        finalScore: previousEval.finalScore,
        structureScore: previousEval.structureScore,
        keywordScore: previousEval.keywordScore,
        formattingScore: previousEval.formattingScore,
        overallScore: previousEval.overallScore,
      },
      issues: previousEval.issues,
      detectedSections: previousEval.detectedSections,
      missingSections: previousEval.missingSections,
      detectedSkills: previousEval.detectedSkills,
      detectedKeywords: previousEval.detectedKeywords,
      missingKeywords: previousEval.missingKeywords,
      improvementSuggestions: previousEval.improvementSuggestions,
      wordCount: previousEval.wordCount,
      bulletPointCount: previousEval.bulletPointCount,
      scoreExplanations: previousEval.scoreExplanations,
      interpretation: previousEval.interpretation,
      contentUnchanged: true,
      cached: true,
      profileUpdated: false,
    };
  }

  const detectedSections = detectSections(text);
  const allExpected = ['experience', 'education', 'skills', 'projects', 'summary'];
  const missingSections = allExpected.filter(s => !detectedSections.includes(s));

  const sectionScore = calculateSectionScore(text, lines, detectedSections);
  const atsResult = calculateATSScore(text, lines);
  const skillMatchResult = calculateSkillMatchScore(text, targetRoleSkills);
  const experienceScore = calculateExperienceScore(text, lines);
  const impactScore = calculateImpactScore(text, lines);
  const projectScore = calculateProjectScore(text, lines, detectedSections);
  const consistencyScore = calculateConsistencyScore(text, lines);

  const bulletLines = getBulletLines(lines);
  const bulletPointCount = bulletLines.length;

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

  const issues = generateIssues(scores, detectedSections, missingSections, skillMatchResult.missingKeywords, atsResult.wordCount, bulletPointCount);
  const improvementSuggestions = generateImprovementSuggestions(scores, missingSections);
  const scoreExplanations = generateScoreExplanations(scores, detectedSections, missingSections, skillMatchResult.detectedSkills, skillMatchResult.missingKeywords, atsResult.wordCount, bulletPointCount);
  const interpretation = getScoreInterpretation(finalScore);

  const session = await mongoose.startSession();
  let evaluation;
  let profileUpdated = false;

  try {
    await session.withTransaction(async () => {
      [evaluation] = await ResumeEvaluation.create([{
        userId, inputType,
        resumeText: text,
        fileName: fileName || undefined,
        resumeHash,
        contentUnchanged,
        sectionScore,
        atsScore: atsResult.score,
        skillMatchScore: skillMatchResult.score,
        experienceScore,
        impactScore,
        projectScore,
        consistencyScore,
        finalScore,
        structureScore: sectionScore,
        keywordScore: skillMatchResult.score,
        formattingScore: consistencyScore,
        overallScore: finalScore,
        issues,
        detectedSections,
        missingSections,
        detectedSkills: skillMatchResult.detectedSkills,
        detectedKeywords: skillMatchResult.detectedSkills,
        missingKeywords: skillMatchResult.missingKeywords,
        improvementSuggestions,
        wordCount: atsResult.wordCount,
        bulletPointCount,
        scoreExplanations,
        interpretation,
      }], { session });

      const profile = await CareerProfile.findOneAndUpdate(
        { userId },
        { $set: {
          atsScore: atsResult.score, structureScore: sectionScore,
          keywordScore: skillMatchResult.score, formattingScore: consistencyScore,
          sectionScore, skillMatchScore: skillMatchResult.score,
          experienceScore, impactScore, projectScore, consistencyScore,
          finalResumeScore: finalScore,
          resumeQualityComposite: finalScore,
          detectedSkills: skillMatchResult.detectedSkills,
          missingSections,
          improvementSuggestions,
          evaluatedAt: new Date(),
          lastValidatedAt: new Date(),
        }},
        { new: true, upsert: true, setDefaultsOnInsert: true, session }
      );

      if (profile && profile.targetRoleId) {
        const jobRole = await JobRole.findById(profile.targetRoleId).populate('requiredSkills.skillId').lean();
        if (jobRole) {
          await recomputeCareerProfile({ userId, profile, jobRole });
          profileUpdated = true;
        }
      }
    });
  } finally {
    await session.endSession();
  }

  // P2.1: Auto-create UserSkills from resume-detected skills (idempotent, outside transaction)
  if (skillMatchResult.detectedSkills.length > 0) {
    const skillDocs = await Skill.find({
      name: { $in: skillMatchResult.detectedSkills.map(s => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')) },
    }).lean();

    for (const skillDoc of skillDocs) {
      await UserSkill.findOneAndUpdate(
        { userId, skillId: skillDoc._id },
        {
          $setOnInsert: { claimedLevel: 'beginner' },
          $set: { resumeMentioned: true, resumeMentionedAt: new Date() },
        },
        { upsert: true }
      );
    }
  }

  return {
    evaluationId: evaluation._id,
    scores: {
      sectionScore,
      atsScore: atsResult.score,
      skillMatchScore: skillMatchResult.score,
      experienceScore,
      impactScore,
      projectScore,
      consistencyScore,
      finalScore,
      structureScore: sectionScore,
      keywordScore: skillMatchResult.score,
      formattingScore: consistencyScore,
      overallScore: finalScore,
    },
    issues,
    detectedSections,
    missingSections,
    detectedSkills: skillMatchResult.detectedSkills,
    detectedKeywords: skillMatchResult.detectedSkills,
    missingKeywords: skillMatchResult.missingKeywords,
    improvementSuggestions,
    wordCount: atsResult.wordCount,
    bulletPointCount,
    scoreExplanations,
    interpretation,
    contentUnchanged,
    profileUpdated,
  };
}

async function getLatestEvaluation(userId) {
  return ResumeEvaluation.findOne({ userId }).sort({ createdAt: -1 }).lean();
}

async function getEvaluationById(userId, evaluationId) {
  return ResumeEvaluation.findOne({ _id: evaluationId, userId }).lean();
}

async function getEvaluationHistory(userId, page = 1, limit = 10) {
  const skip = (page - 1) * limit;
  const [evaluations, total] = await Promise.all([
    ResumeEvaluation.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .select('sectionScore atsScore skillMatchScore experienceScore impactScore projectScore consistencyScore finalScore structureScore keywordScore formattingScore overallScore createdAt inputType fileName').lean(),
    ResumeEvaluation.countDocuments({ userId }),
  ]);
  return {
    evaluations: evaluations.map((e, idx) => {
      const prev = evaluations[idx + 1];
      const delta = prev ? {
        sectionScore: e.sectionScore - prev.sectionScore,
        atsScore: e.atsScore - prev.atsScore,
        skillMatchScore: e.skillMatchScore - prev.skillMatchScore,
        experienceScore: e.experienceScore - prev.experienceScore,
        impactScore: e.impactScore - prev.impactScore,
        projectScore: e.projectScore - prev.projectScore,
        consistencyScore: e.consistencyScore - prev.consistencyScore,
        finalScore: e.finalScore - prev.finalScore,
      } : null;
      return {
        evaluationId: e._id,
        sectionScore: e.sectionScore, atsScore: e.atsScore,
        skillMatchScore: e.skillMatchScore, experienceScore: e.experienceScore,
        impactScore: e.impactScore, projectScore: e.projectScore,
        consistencyScore: e.consistencyScore, finalScore: e.finalScore,
        structureScore: e.structureScore, keywordScore: e.keywordScore,
        formattingScore: e.formattingScore, overallScore: e.overallScore,
        inputType: e.inputType, fileName: e.fileName, createdAt: e.createdAt,
        delta,
      };
    }),
    total, page, totalPages: Math.ceil(total / limit),
  };
}

module.exports = {
  computeResumeHash, evaluateResume, getLatestEvaluation, getEvaluationById, getEvaluationHistory,
  calculateSectionScore, calculateATSScore, calculateSkillMatchScore,
  calculateExperienceScore, calculateImpactScore, calculateProjectScore,
  calculateConsistencyScore, calculateFinalScore,
};
