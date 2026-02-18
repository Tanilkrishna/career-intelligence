const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

if (process.env.NODE_ENV === 'production') {
  console.error('Seed script cannot run in production.');
  process.exit(1);
}

const mongoose = require('mongoose');

const Skill = require('../src/models/Skill');
const Question = require('../src/models/Question');
const JobRole = require('../src/models/JobRole');

const LEVELS = ['beginner', 'intermediate', 'advanced'];
const QUESTIONS_PER_LEVEL = 50;
const VARIANTS_PER_TOPIC = 5;

const BASE_SKILLS = [
  { name: 'React', category: 'frontend' },
  { name: 'JavaScript', category: 'frontend' },
  { name: 'CSS', category: 'frontend' },
  { name: 'Node.js', category: 'backend' },
  { name: 'TypeScript', category: 'frontend' },
  { name: 'Git', category: 'devops' },
  { name: 'SQL', category: 'data' },
  { name: 'Statistics', category: 'data' },
  { name: 'Python', category: 'backend' },
  { name: 'Data Wrangling', category: 'data' },
  { name: 'Machine Learning', category: 'data' },
];

const FALLBACK_TOPICS = {
  beginner: [
    'fundamentals',
    'control flow',
    'data modeling',
    'debugging basics',
    'error handling',
    'testing basics',
    'tooling',
    'versioning',
    'integration basics',
    'readability',
  ],
  intermediate: [
    'performance tuning',
    'state flow',
    'asynchronous workflows',
    'modular design',
    'test reliability',
    'api integration',
    'data integrity',
    'logging and monitoring',
    'refactoring',
    'security basics',
  ],
  advanced: [
    'architecture tradeoffs',
    'failure recovery',
    'scalability',
    'concurrency',
    'observability strategy',
    'incident analysis',
    'cost-performance tradeoffs',
    'risk management',
    'deployment strategy',
    'system hardening',
  ],
};

const SKILL_TOPICS = {
  React: {
    beginner: ['jsx', 'components', 'props', 'state', 'events', 'conditional rendering', 'lists and keys', 'forms', 'effects basics', 'component composition'],
    intermediate: ['hooks', 'state management', 'rendering behavior', 'context', 'component lifecycle', 'routing', 'async ui flows', 'memoization', 'testing react components', 'error boundaries'],
    advanced: ['performance profiling', 'concurrent rendering', 'server rendering', 'custom hooks design', 'state architecture', 'suspense patterns', 'render optimization', 'accessibility strategy', 'code splitting', 'fault isolation'],
  },
  JavaScript: {
    beginner: ['variables and scope', 'functions', 'arrays', 'objects', 'conditionals', 'loops', 'string operations', 'type coercion', 'basic debugging', 'basic dom logic'],
    intermediate: ['closures', 'prototype behavior', 'async promises', 'async await', 'event loop', 'array transforms', 'error handling', 'module design', 'object immutability', 'testing patterns'],
    advanced: ['concurrency control', 'performance optimization', 'memory leaks', 'runtime behavior', 'functional composition', 'api contract design', 'resilience patterns', 'security pitfalls', 'large-scale refactoring', 'architecture tradeoffs'],
  },
  CSS: {
    beginner: ['selectors', 'specificity', 'box model', 'display', 'positioning', 'flexbox', 'grid basics', 'responsive basics', 'spacing strategy', 'typography styling'],
    intermediate: ['layout systems', 'responsive patterns', 'stacking context', 'animation basics', 'component styling', 'design tokens', 'css variables', 'accessibility styling', 'performance in css', 'cross-browser debugging'],
    advanced: ['css architecture', 'cascade strategy', 'render performance', 'complex layouts', 'theming systems', 'scalable design systems', 'progressive enhancement', 'critical css', 'maintainability patterns', 'visual regression prevention'],
  },
  'Node.js': {
    beginner: ['modules', 'http basics', 'routing basics', 'middleware basics', 'file io basics', 'environment config', 'basic async patterns', 'error handling', 'input validation', 'logging basics'],
    intermediate: ['express middleware flow', 'database access patterns', 'auth flows', 'async orchestration', 'api error contracts', 'caching basics', 'testing apis', 'request lifecycle', 'queue basics', 'security headers'],
    advanced: ['event loop tuning', 'scalability patterns', 'service boundaries', 'failure handling', 'observability', 'resource contention', 'idempotency patterns', 'distributed tracing', 'performance diagnostics', 'resilience architecture'],
  },
  TypeScript: {
    beginner: ['basic types', 'type inference', 'interfaces', 'type aliases', 'function typing', 'union types', 'optional properties', 'utility types basics', 'ts config basics', 'module typing'],
    intermediate: ['generics', 'narrowing', 'mapped types', 'conditional types', 'api typing', 'error-safe typing', 'type guards', 'strict mode fixes', 'library typing', 'refactor-safe design'],
    advanced: ['type-level design', 'advanced generics', 'discriminated unions', 'inference optimization', 'public type contracts', 'domain modeling', 'compiler performance', 'safe migration strategy', 'large codebase typing', 'runtime boundary typing'],
  },
  Git: {
    beginner: ['commit hygiene', 'branching basics', 'merge basics', 'conflict resolution', 'history inspection', 'staging strategy', 'rollback basics', 'remote sync', 'pull request workflow', 'tagging basics'],
    intermediate: ['rebase workflow', 'bisect debugging', 'hotfix strategy', 'release branching', 'history rewriting safety', 'collaboration patterns', 'code review workflow', 'partial commits', 'cherry-pick usage', 'branch protection'],
    advanced: ['incident recovery', 'long-lived branch strategy', 'monorepo workflows', 'automated release flow', 'migration strategy', 'auditability', 'large team coordination', 'repository maintenance', 'conflict minimization', 'disaster rollback'],
  },
  SQL: {
    beginner: ['select queries', 'filtering', 'sorting', 'joins basics', 'aggregation basics', 'group by', 'null handling', 'constraints basics', 'data updates', 'query debugging'],
    intermediate: ['join strategy', 'aggregation patterns', 'subqueries', 'window functions basics', 'index usage', 'query plans', 'transactions', 'normalization', 'data consistency', 'report query design'],
    advanced: ['query optimization', 'index design', 'locking and isolation', 'partitioning strategy', 'execution plan tuning', 'high-volume aggregation', 'schema evolution', 'failure recovery', 'data quality controls', 'cost-aware querying'],
  },
  Statistics: {
    beginner: ['descriptive statistics', 'distributions basics', 'sampling basics', 'mean median variance', 'outlier handling', 'data quality checks', 'probability basics', 'visualization choices', 'correlation basics', 'summary interpretation'],
    intermediate: ['hypothesis testing', 'confidence intervals', 'regression basics', 'feature relationships', 'experimental design', 'bias and variance', 'significance interpretation', 'segmentation analysis', 'anomaly reasoning', 'model evaluation metrics'],
    advanced: ['causal inference', 'bayesian reasoning', 'time-series diagnostics', 'multivariate analysis', 'assumption stress testing', 'robust estimation', 'sampling strategy at scale', 'uncertainty communication', 'decision thresholds', 'risk-aware interpretation'],
  },
  Python: {
    beginner: ['control flow', 'functions', 'lists and dicts', 'strings', 'exceptions', 'modules', 'file handling', 'comprehensions', 'basic debugging', 'data structures'],
    intermediate: ['iterators and generators', 'oop design', 'testing in python', 'package structure', 'asyncio basics', 'data processing patterns', 'error handling patterns', 'api integration', 'performance basics', 'refactoring'],
    advanced: ['concurrency strategy', 'memory profiling', 'architecture patterns', 'type-safe python', 'observability', 'performance tuning', 'resilience patterns', 'scalable data pipelines', 'dependency management strategy', 'production hardening'],
  },
  'Data Wrangling': {
    beginner: ['data cleaning', 'missing values', 'format normalization', 'column transformations', 'filtering and sorting', 'deduplication', 'merge basics', 'validation checks', 'quality flags', 'reproducible steps'],
    intermediate: ['join integrity', 'pipeline design', 'schema alignment', 'outlier treatment', 'aggregation logic', 'time-based transforms', 'data reconciliation', 'automated checks', 'profiling datasets', 'edge-case handling'],
    advanced: ['large-scale transformations', 'pipeline reliability', 'lineage and auditability', 'incremental processing', 'data contract enforcement', 'cost-aware transformations', 'quality monitoring', 'failure recovery', 'performance bottlenecks', 'governance-ready outputs'],
  },
  'Machine Learning': {
    beginner: ['problem framing', 'feature basics', 'train test split', 'model evaluation basics', 'overfitting basics', 'underfitting basics', 'baseline models', 'data leakage basics', 'classification vs regression', 'error analysis basics'],
    intermediate: ['feature engineering', 'cross-validation', 'metric selection', 'hyperparameter tuning', 'model comparison', 'pipeline integration', 'class imbalance', 'drift detection basics', 'experiment tracking', 'deployment considerations'],
    advanced: ['production ml reliability', 'model monitoring strategy', 'bias mitigation', 'causal limitations', 'serving architecture', 'cost-performance tradeoffs', 'failure mode analysis', 'retraining strategy', 'explainability at scale', 'risk governance'],
  },
};

const JOB_ROLE_DEFINITIONS = [
  {
    roleName: 'Frontend Developer',
    requiredSkills: [
      { skillName: 'React', minimumLevel: 'intermediate', importance: 'core' },
      { skillName: 'JavaScript', minimumLevel: 'intermediate', importance: 'core' },
      { skillName: 'CSS', minimumLevel: 'intermediate', importance: 'core' },
      { skillName: 'TypeScript', minimumLevel: 'beginner', importance: 'secondary' },
      { skillName: 'Git', minimumLevel: 'beginner', importance: 'nice-to-have' },
    ],
  },
  {
    roleName: 'Backend Developer',
    requiredSkills: [
      { skillName: 'Node.js', minimumLevel: 'advanced', importance: 'core' },
      { skillName: 'JavaScript', minimumLevel: 'intermediate', importance: 'core' },
      { skillName: 'SQL', minimumLevel: 'intermediate', importance: 'core' },
      { skillName: 'Git', minimumLevel: 'beginner', importance: 'secondary' },
      { skillName: 'Python', minimumLevel: 'beginner', importance: 'nice-to-have' },
    ],
  },
  {
    roleName: 'Full Stack Developer',
    requiredSkills: [
      { skillName: 'React', minimumLevel: 'intermediate', importance: 'core' },
      { skillName: 'Node.js', minimumLevel: 'intermediate', importance: 'core' },
      { skillName: 'JavaScript', minimumLevel: 'advanced', importance: 'core' },
      { skillName: 'SQL', minimumLevel: 'intermediate', importance: 'secondary' },
      { skillName: 'TypeScript', minimumLevel: 'intermediate', importance: 'secondary' },
      { skillName: 'Git', minimumLevel: 'beginner', importance: 'nice-to-have' },
    ],
  },
  {
    roleName: 'Data Analyst',
    requiredSkills: [
      { skillName: 'SQL', minimumLevel: 'intermediate', importance: 'core' },
      { skillName: 'Statistics', minimumLevel: 'intermediate', importance: 'core' },
      { skillName: 'Data Wrangling', minimumLevel: 'intermediate', importance: 'secondary' },
      { skillName: 'Python', minimumLevel: 'beginner', importance: 'secondary' },
    ],
  },
  {
    roleName: 'Data Scientist',
    requiredSkills: [
      { skillName: 'Python', minimumLevel: 'advanced', importance: 'core' },
      { skillName: 'Statistics', minimumLevel: 'advanced', importance: 'core' },
      { skillName: 'Machine Learning', minimumLevel: 'intermediate', importance: 'core' },
      { skillName: 'SQL', minimumLevel: 'intermediate', importance: 'secondary' },
    ],
  },
];

function rotateOptions(options, correctIndex, shift) {
  const normalizedShift = ((shift % options.length) + options.length) % options.length;
  const rotated = options.map((_, idx) => options[(idx - normalizedShift + options.length) % options.length]);
  const newCorrectIndex = (correctIndex + normalizedShift) % options.length;

  return { options: rotated, correctAnswer: newCorrectIndex };
}

function buildQuestionVariant({ skillName, level, topic, variantIndex }) {
  const levelContext = {
    beginner: 'while keeping the solution simple and safe',
    intermediate: 'while balancing correctness and maintainability',
    advanced: 'while optimizing for reliability under production constraints',
  }[level];

  const variantBuilders = [
    () => ({
      text: `During a ${skillName} task on ${topic}, a change causes intermittent failures. Which first step is most effective ${levelContext}?`,
      options: [
        `Reproduce the issue with a minimal ${topic} case and inspect assumptions before broad refactors.`,
        'Increase global timeouts so tests stop failing temporarily.',
        'Skip failing checks and continue shipping to gather more complaints.',
        'Rewrite unrelated modules to standardize style first.',
      ],
      correctAnswer: 0,
    }),
    () => ({
      text: `Two implementations for ${topic} in ${skillName} both work today. Which choice best reduces future defects at ${level} level?`,
      options: [
        'Choose the version with explicit constraints, targeted tests, and clear failure behavior.',
        'Choose the shortest version and avoid documenting assumptions.',
        'Choose the version with the fewest logs so output is cleaner.',
        'Choose whichever version was merged first to avoid re-review.',
      ],
      correctAnswer: 0,
    }),
    () => ({
      text: `A review finds that ${topic} logic in ${skillName} fails on edge-case input ordering. What is the strongest fix?`,
      options: [
        'Define deterministic input handling, add edge-case tests, and validate invariant checks.',
        'Randomize input order in production until incidents disappear.',
        'Remove validation and rely on downstream retries.',
        'Catch every exception and always return success.',
      ],
      correctAnswer: 0,
    }),
    () => ({
      text: `After optimizing ${topic} in ${skillName}, which signal most reliably confirms a real improvement?`,
      options: [
        'A measurable improvement in the key workload metric with no regression in correctness tests.',
        'A longer commit message describing the optimization strategy.',
        'A temporary drop in warning count during one local run.',
        'A teammate saying the code looks cleaner without benchmark data.',
      ],
      correctAnswer: 0,
    }),
    () => ({
      text: `A production incident traces back to assumptions in ${topic} for ${skillName}. What prevention approach is best next?`,
      options: [
        'Add contract checks at boundaries and scenario tests that reproduce the incident path.',
        'Document the incident but keep behavior unchanged to avoid churn.',
        'Silence error logs to reduce alert fatigue.',
        'Increase hardware resources and skip root-cause analysis.',
      ],
      correctAnswer: 0,
    }),
  ];

  const baseQuestion = variantBuilders[variantIndex]();
  const shift = `${skillName}:${level}:${topic}:${variantIndex}`.length % 4;
  const rotated = rotateOptions(baseQuestion.options, baseQuestion.correctAnswer, shift);

  return {
    text: baseQuestion.text,
    ...rotated,
  };
}

function getTopicsForSkillLevel(skillName, level) {
  if (SKILL_TOPICS[skillName] && SKILL_TOPICS[skillName][level]) {
    return SKILL_TOPICS[skillName][level];
  }

  return FALLBACK_TOPICS[level];
}

function generateQuestionsForSkill(skillDoc) {
  const generated = [];

  for (const level of LEVELS) {
    const topics = getTopicsForSkillLevel(skillDoc.name, level);
    const topicCount = QUESTIONS_PER_LEVEL / VARIANTS_PER_TOPIC;

    for (let topicIndex = 0; topicIndex < topicCount; topicIndex += 1) {
      const topic = topics[topicIndex % topics.length];

      for (let variantIndex = 0; variantIndex < VARIANTS_PER_TOPIC; variantIndex += 1) {
        const variant = buildQuestionVariant({
          skillName: skillDoc.name,
          level,
          topic,
          variantIndex,
        });

        generated.push({
          skillId: skillDoc._id,
          level,
          topic,
          text: variant.text,
          options: variant.options,
          correctAnswer: variant.correctAnswer,
        });
      }
    }
  }

  return generated;
}

async function ensureBaseSkillsExist() {
  for (const skillDef of BASE_SKILLS) {
    const duplicates = await Skill.find({ name: skillDef.name }).sort({ _id: 1 });
    if (duplicates.length > 1) {
      const idsToRemove = duplicates.slice(1).map((d) => d._id);
      await Skill.deleteMany({ _id: { $in: idsToRemove } });
    }
    if (duplicates.length === 0) {
      await Skill.create(skillDef);
    }
  }
}

async function getCanonicalSkillMap() {
  const allSkills = await Skill.find({}).sort({ _id: 1 });
  const byName = new Map();

  for (const skill of allSkills) {
    if (!byName.has(skill.name)) {
      byName.set(skill.name, skill);
    }
  }

  return byName;
}

async function upsertJobRoles(skillMap) {
  for (const role of JOB_ROLE_DEFINITIONS) {
    const requiredSkills = role.requiredSkills.map((req) => {
      const skillDoc = skillMap.get(req.skillName);
      if (!skillDoc) {
        throw new Error(`Missing skill for job role mapping: ${req.skillName}`);
      }

      return {
        skillId: skillDoc._id,
        minimumLevel: req.minimumLevel,
        importance: req.importance,
      };
    });

    await JobRole.findOneAndUpdate(
      { roleName: role.roleName },
      {
        roleName: role.roleName,
        requiredSkills,
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );
  }
}

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    await ensureBaseSkillsExist();
    const skillMap = await getCanonicalSkillMap();

    const deleted = await Question.deleteMany({});
    console.log(`Cleared existing questions: ${deleted.deletedCount}`);

    const allQuestions = [];
    const questionCountBySkillAndLevel = {};

    for (const skillDoc of skillMap.values()) {
      const generated = generateQuestionsForSkill(skillDoc);
      allQuestions.push(...generated);

      questionCountBySkillAndLevel[skillDoc.name] = {
        beginner: generated.filter((q) => q.level === 'beginner').length,
        intermediate: generated.filter((q) => q.level === 'intermediate').length,
        advanced: generated.filter((q) => q.level === 'advanced').length,
      };
    }

    const insertedQuestions = await Question.insertMany(allQuestions, { ordered: true });
    console.log(`Seeded ${insertedQuestions.length} questions`);

    for (const [skillName, counts] of Object.entries(questionCountBySkillAndLevel)) {
      console.log(
        `[Questions] ${skillName} -> beginner: ${counts.beginner}, intermediate: ${counts.intermediate}, advanced: ${counts.advanced}`
      );
    }

    await upsertJobRoles(skillMap);

    const managedRoles = await JobRole.countDocuments({
      roleName: { $in: JOB_ROLE_DEFINITIONS.map((r) => r.roleName) },
    });
    console.log(`Upserted/updated ${managedRoles} required job roles`);

    console.log('Seeding complete');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
