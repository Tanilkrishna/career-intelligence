const { supported: scanners, VERSION } = require('../../services/evidence');
// Keep resume and job extraction on the same canonical vocabulary.
const vocabulary = {
  React: /\breact(?:\.?js)?\b/i,
  'Node.js': /\bnode(?:\.?js)?\b/i,
  Express: /\bexpress(?:\.?js)?\b/i,
  MongoDB: /\bmongo(?:db)?\b/i,
  Mongoose: /\bmongoose\b/i,
  'Tailwind CSS': /\btailwind(?:\s?css)?\b/i,
  JavaScript: /\b(?:javascript|js)\b/i,
  TypeScript: /\b(?:typescript|ts)\b/i,
  HTML: /\bhtml5?\b/i,
  CSS: /\bcss3?\b/i,
  SQL: /\bsql\b/i,
  PostgreSQL: /\bpostgres(?:ql)?\b/i,
  Git: /\bgit\b/i,
  Docker: /\bdocker\b/i,
  AWS: /\b(?:aws|amazon web services)\b/i,
  'Next.js': /\bnext\.?js\b/i,
  'C++': /(?<![\w+])c\+\+(?![\w+])/i,
  'C#': /(?<![\w#])c#(?![\w#])/i,
  Rust: /\brust\b/i,
  Go: /\b(?:golang|go programming|go modules)\b/i,
  Kafka: /\bkafka\b/i,
  Kubernetes: /\b(?:kubernetes|k8s)\b/i,
  'Spring Boot': /\bspring\s*boot\b/i,
  Azure: /\bazure\b/i,
  Redis: /\bredis\b/i,
  MySQL: /\bmysql\b/i,
  '.NET': /(?<!\w)\.net\b/i,
  Angular: /\bangular(?:js)?\b/i,
  Django: /\bdjango\b/i,
  Python: /\bpython\b/i,
  Java: /\bjava\b/i,
  Jest: /\bjest\b/i,
  Vitest: /\bvitest\b/i,
  GraphQL: /\bgraphql\b/i,
  REST: /\brest(?:ful)?\b/i,
  'CI/CD': /\bci\s*\/\s*cd\b/i
};

function extract(text) {
  // Common English phrases should not create framework claims.
  const normalized = text
    .replace(/(?:^|[:,;•\n])\s*Go(?=\s*[,;\n]|\s*$)/g, ' Golang ')
    .replace(/\b(?:react (?:to|quickly|promptly)|express (?:your|our|ideas|interest|yourself)|rest (?:of|assured|periods?))\b/gi, ' ')
    .replace(/\b(node|next|react|express)\.js\b/gi, '$1js');
  return Object.keys(vocabulary).filter(name => vocabulary[name].test(normalized))
    .sort((a, b) => normalized.search(vocabulary[a]) - normalized.search(vocabulary[b]));
}

const optional = /\b(preferred|bonus|nice[- ]to[- ]haves?|optional|a plus|desirable)\b/i;
const required = /\b(required|requirements|must[- ]haves?|essential|minimum qualifications|mandatory)\b/i;

function requirements(text) {
  const found = new Map();
  let section = 'Unspecified';
  // Split independent clauses without splitting ordinary skill lists.
  const clauses = text.split(/\n|;|\.\s+|\s+but\s+|,\s*(?=(?:preferred|optional|bonus|required|nice to have)\b)/i);
  for (const line of clauses) {
    const clean = line.replace(/^[\s#*•-]+/, '').trim();
    if (!clean) continue;
    if (/^(?:company|employer|role|title|job title|location)\s*:/i.test(clean)) continue;
    if (/^(?:benefits|about us|about the company|company overview|what we offer|perks)\s*:?$/i.test(clean)) {
      section = 'Ignore';
      continue;
    }
    if (/^(?:responsibilities|qualifications|skills|tech stack)\s*:?$/i.test(clean)) {
      section = 'Unspecified';
      continue;
    }
    if (/\bnot (?:required|needed|necessary|mandatory)\b|\bno (?:prior )?.{0,80}\b(?:required|needed|necessary)\b/i.test(clean)
        && !optional.test(clean)) continue;
    const heading = clean.split(':')[0];
    if ((clean.includes(':') || !extract(clean).length) && heading.length < 50) {
      if (optional.test(heading)) section = 'Preferred';
      else if (required.test(heading)) section = 'Required';
      else if (/^(benefits|about us|responsibilities|what we offer)$/i.test(heading)) section = 'Unspecified';
    }
    if (section === 'Ignore' && !optional.test(clean) && !required.test(clean)) continue;
    const priority = optional.test(clean) ? 'Preferred' : required.test(clean) ? 'Required' : section;
    if (priority === 'Ignore') continue;
    for (const name of extract(clean)) {
      const previous = found.get(name);
      if (!previous || priority === 'Required' || previous === 'Unspecified') found.set(name, priority);
    }
  }
  return [...found].map(([name, priority]) => ({ name, priority }));
}

function compare(text, resume, quizzes, skills, exclusions = []) {
  const rows = requirements(text).map(({ name, priority }) => {
    const record = skills.find(s => s.skillId?.name === name);
    const patterns = record?.evidence?.find(e => e.source === 'code_patterns');
    const outdated = ['React', 'Express', 'Mongoose'].includes(name) && patterns?.rawScore > 0 && !patterns.metadata?.bindingChecked;
    const excluded = exclusions.includes(name);
    const scannable = scanners.has(name);
    const code = scannable && !excluded && !outdated && patterns?.rawScore > 0;
    const files = code ? patterns.metadata?.locations ?? [] : [];
    const quiz = quizzes[name] ?? null;
    const mentioned = resume?.skills?.includes(name) ?? null;
    const passed = quiz >= 67;
    const conflict = code && quiz !== null && !passed;
    const supported = !conflict && (code || passed);
    let status = 'No evidence yet';
    let action = 'Document a small ' + name + ' example you can explain.';
    if (conflict) {
      status = 'Mixed evidence';
      action = 'Walk through your ' + name + ' code and revisit missed quiz questions before relying on this match.';
    } else if (code && passed) {
      status = 'Code and quiz';
      action = 'Prepare a project example and explain one trade-off.';
    } else if (code) {
      status = 'Code pattern only';
      action = 'Check that you authored the matched code and can explain it.';
    } else if (passed) {
      status = 'Practice quiz only';
      action = 'Show a working ' + name + ' example before claiming practical experience.';
    } else if (outdated) {
      status = 'Rescan needed';
      action = 'Run GitHub analysis again to check ' + name + ' imports.';
    } else if (quiz !== null) {
      status = 'Practice needed';
      action = 'Review missed questions and retake the skill check.';
    } else if (mentioned) {
      status = 'Resume mention only';
      action = 'Link your ' + name + ' claim to a concrete example you worked on.';
    } else if (record?.evidence?.some(e => e.source === 'dependency' && e.rawScore > 0)) {
      status = 'Dependency only';
    }
    if (code && !conflict && mentioned === false) {
      action = 'If this is your work, describe the ' + name + ' contribution in a resume bullet.';
    }
    const scanStatus = excluded ? 'Excluded by you' : !scannable ? 'Outside scanner coverage'
      : outdated ? 'Rescan needed' : code ? 'Matched code'
      : record ? 'No matching code in sample' : 'No sample available';
    if (!scannable && status === 'No evidence yet') {
      status = 'Not assessed';
      action = 'Review a ' + name + ' example manually. The scanner cannot judge this requirement.';
    }
    return { name, priority, mentioned, assessed: record?.verifiedLevel || null, quiz, code, supported, status, action, files,
      scanStatus, excluded, scannable, github: code ? record.score : null };
  });
  return { rows, version: VERSION, covered: rows.filter(r => r.supported).length };
}

module.exports = { extract, requirements, compare, supportedSkills: Object.keys(vocabulary) };
