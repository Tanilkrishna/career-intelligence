module.exports = function weeklyPlan(rows, dailyTime) {
  if (!rows.length) return [];
  const minutes = dailyTime > 0 ? Math.min(120, Math.floor(dailyTime)) : 30;
  const order = ['Required', 'Unspecified', 'Preferred'];
  const gaps = rows.filter(r => !r.supported)
    .sort((a, b) => order.indexOf(a.priority) - order.indexOf(b.priority));
  const first = gaps[0]?.name ?? rows[0].name;
  const second = gaps[1]?.name ?? first;
  const focus = gaps[0];
  const start = {
    'Mixed evidence': 'Trace one ' + first + ' example in your project and explain the missed quiz topic.',
    'Resume mention only': 'Find one ' + first + ' example behind your resume claim and document your contribution.',
    'Practice needed': 'Revisit your missed ' + first + ' questions and reproduce one example.',
    'Rescan needed': 'Rescan your ' + first + ' repository before deciding what to practice.',
    'Dependency only': 'Trace where the ' + first + ' dependency is used in your source files.'
  };
  const tasks = [
    focus ? (start[focus.status] ?? 'Read the ' + first + ' quickstart and run one example.')
      : 'Pick your strongest ' + first + ' project and write down a design decision.',
    'Build a small feature with ' + first + ' and commit it.',
    'Test an edge case in your ' + first + ' feature.',
    second === first ? 'Refactor the feature and explain the trade-off.'
      : 'Run a ' + second + ' example and identify where it fits in the project.',
    'Document your ' + second + ' work with setup steps and a sample result.',
    'Write a resume bullet about what you built, using only results you can demonstrate.',
    'Rescan your project, review your resume and compare the posting again.'
  ];
  return tasks.map((task, i) => ({ day: i + 1, minutes, task }));
};
