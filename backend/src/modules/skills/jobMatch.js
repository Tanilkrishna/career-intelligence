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
  Python: /\bpython\b/i,
  Java: /\bjava\b/i,
  Jest: /\bjest\b/i,
  Vitest: /\bvitest\b/i,
  GraphQL: /\bgraphql\b/i,
  REST: /\brest(?:ful)?\b/i,
  'CI/CD': /\bci\s*\/\s*cd\b/i
};

function extract(text) {
  const normalized = text.replace(/\b(node|next|react|express)\.js\b/gi, '$1js');
  return Object.keys(vocabulary).filter(name => vocabulary[name].test(normalized))
    .sort((a, b) => normalized.search(vocabulary[a]) - normalized.search(vocabulary[b]));
}

const optional = /\b(preferred|bonus|nice[- ]to[- ]haves?|optional|a plus|desirable)\b/i;
const required = /\b(required|requirements|must[- ]haves?|essential|minimum qualifications|mandatory)\b/i;

function requirements(text) {
  const found = new Map();
  let section = 'Unspecified';
  for (const line of text.split(/\n|;|\.\s+|,\s*(?=(?:preferred|optional|bonus|required|nice to have)\b)/i)) {
    const clean = line.replace(/^[\s#*•-]+/, '').trim();
    if (!clean) continue;
    const heading = clean.split(':')[0];
    if ((clean.includes(':') || !extract(clean).length) && heading.length < 50) {
      if (optional.test(heading)) section = 'Preferred';
      else if (required.test(heading)) section = 'Required';
      else if (/^(benefits|about us|responsibilities|what we offer)$/i.test(heading)) section = 'Unspecified';
    }
    const priority = optional.test(clean) ? 'Preferred' : required.test(clean) ? 'Required' : section;
    for (const name of extract(clean)) {
      const previous = found.get(name);
      if (!previous || priority === 'Required' || previous === 'Unspecified') found.set(name, priority);
    }
  }
  return [...found].map(([name, priority]) => ({ name, priority }));
}

function compare(text, resume, quizzes, skills) {
  const rows = requirements(text).map(({ name, priority }) => {
    const record = skills.find(s => s.skillId?.name === name);
    const patterns = record?.evidence?.find(e => e.source === 'code_patterns');
    const code = patterns?.rawScore > 0;
    const quiz = quizzes[name] ?? null;
    const mentioned = resume?.skills?.includes(name) ?? null;
    const supported = code || quiz >= 67;
    return { name, priority, mentioned, quiz, code, supported,
      github: record?.score ?? null,
      action: supported
        ? (mentioned === false ? 'Describe your work with ' + name + ' in a resume bullet.' : 'Prepare a project example for your interview.')
        : quiz !== null ? 'Review missed questions and retake the skill check.'
        : 'Add a small project using ' + name + ' and document how to run it.' };
  });
  return { rows, covered: rows.filter(r => r.supported).length };
}

module.exports = { extract, requirements, compare };
