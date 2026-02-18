const resources = {
  React: [
    { title: 'React Official Tutorial', url: 'https://react.dev/learn', type: 'course', platform: 'React.dev', difficulty: 'beginner', estimatedHours: 8 },
    { title: 'Full Modern React Course', url: 'https://www.udemy.com/course/react-the-complete-guide/', type: 'course', platform: 'Udemy', difficulty: 'intermediate', estimatedHours: 40 },
  ],
  JavaScript: [
    { title: 'JavaScript.info', url: 'https://javascript.info/', type: 'course', platform: 'javascript.info', difficulty: 'beginner', estimatedHours: 30 },
    { title: 'You Don\'t Know JS (Book Series)', url: 'https://github.com/getify/You-Dont-Know-JS', type: 'book', platform: 'GitHub', difficulty: 'intermediate', estimatedHours: 50 },
  ],
  CSS: [
    { title: 'CSS Complete Guide', url: 'https://web.dev/learn/css', type: 'course', platform: 'web.dev', difficulty: 'beginner', estimatedHours: 15 },
    { title: 'Advanced CSS and Sass', url: 'https://www.udemy.com/course/advanced-css-and-sass/', type: 'course', platform: 'Udemy', difficulty: 'advanced', estimatedHours: 28 },
  ],
  'Node.js': [
    { title: 'Node.js Official Docs', url: 'https://nodejs.org/en/learn', type: 'article', platform: 'nodejs.org', difficulty: 'beginner', estimatedHours: 10 },
    { title: 'Node.js Complete Course', url: 'https://www.udemy.com/course/the-complete-nodejs-developer-course/', type: 'course', platform: 'Udemy', difficulty: 'intermediate', estimatedHours: 35 },
  ],
  TypeScript: [
    { title: 'TypeScript Handbook', url: 'https://www.typescriptlang.org/docs/handbook/', type: 'article', platform: 'typescriptlang.org', difficulty: 'beginner', estimatedHours: 12 },
    { title: 'Total TypeScript', url: 'https://www.totaltypescript.com/', type: 'course', platform: 'Total TypeScript', difficulty: 'intermediate', estimatedHours: 25 },
  ],
  Git: [
    { title: 'Git Official Book (Pro Git)', url: 'https://git-scm.com/book/en/v2', type: 'book', platform: 'git-scm.com', difficulty: 'beginner', estimatedHours: 10 },
    { title: 'Learn Git Branching', url: 'https://learngitbranching.js.org/', type: 'course', platform: 'Interactive', difficulty: 'beginner', estimatedHours: 5 },
  ],
  SQL: [
    { title: 'SQLBolt Interactive Tutorial', url: 'https://sqlbolt.com/', type: 'course', platform: 'SQLBolt', difficulty: 'beginner', estimatedHours: 8 },
    { title: 'SQL for Data Analysis', url: 'https://mode.com/sql-tutorial/', type: 'course', platform: 'Mode', difficulty: 'intermediate', estimatedHours: 15 },
  ],
  Python: [
    { title: 'Python Official Tutorial', url: 'https://docs.python.org/3/tutorial/', type: 'article', platform: 'python.org', difficulty: 'beginner', estimatedHours: 15 },
    { title: 'Automate the Boring Stuff', url: 'https://automatetheboringstuff.com/', type: 'book', platform: 'Online Book', difficulty: 'beginner', estimatedHours: 20 },
  ],
  Statistics: [
    { title: 'Khan Academy Statistics', url: 'https://www.khanacademy.org/math/statistics-probability', type: 'course', platform: 'Khan Academy', difficulty: 'beginner', estimatedHours: 20 },
    { title: 'Statistics with Python Specialization', url: 'https://www.coursera.org/specializations/statistics-with-python', type: 'course', platform: 'Coursera', difficulty: 'intermediate', estimatedHours: 40 },
  ],
  'Data Wrangling': [
    { title: 'Pandas Documentation', url: 'https://pandas.pydata.org/docs/getting_started/', type: 'article', platform: 'pandas.pydata.org', difficulty: 'beginner', estimatedHours: 10 },
    { title: 'Data Wrangling with Python', url: 'https://www.coursera.org/learn/data-wrangling', type: 'course', platform: 'Coursera', difficulty: 'intermediate', estimatedHours: 25 },
  ],
  'Machine Learning': [
    { title: 'Andrew Ng ML Specialization', url: 'https://www.coursera.org/specializations/machine-learning-introduction', type: 'course', platform: 'Coursera', difficulty: 'beginner', estimatedHours: 50 },
    { title: 'Hands-On ML with Scikit-Learn', url: 'https://www.oreilly.com/library/view/hands-on-machine-learning/9781098125301/', type: 'book', platform: "O'Reilly", difficulty: 'intermediate', estimatedHours: 60 },
  ],
  'Interview Prep': [
    { title: 'LeetCode', url: 'https://leetcode.com/', type: 'course', platform: 'LeetCode', difficulty: 'intermediate', estimatedHours: 50 },
    { title: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer', type: 'article', platform: 'GitHub', difficulty: 'advanced', estimatedHours: 30 },
  ],
};

module.exports = resources;
