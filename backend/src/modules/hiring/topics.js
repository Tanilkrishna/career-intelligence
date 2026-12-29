// Use only patterns emitted by the binding-aware scanner. Ask for a demonstration
// rather than inferring behavior or ownership from a single syntactic match.
const topics = {
  useState: ['What initializes this state, and what will the next render see after two updates?',
    'Initial value, state snapshots and whether functional updates are needed.',
    'Can you demonstrate the result with two updates in one event?',
    'Write a test for two rapid interactions and explain the expected state.'],
  useEffect: ['Which changes cause this effect to run, and what has to be cleaned up?',
    'Dependency values, timing and any cleanup on rerun or unmount.',
    'What if a dependency changes before the previous work completes?',
    'Show how you would test unmounting and mounting this component again.'],
  React: ['Which values does this hook capture, and which changes should cause a render?',
    'Hook inputs, render behavior and a concrete example from this component.',
    'Show how you would check for stale values.',
    'Change one input in a test and assert the user-visible result.'],
  Express: ['Trace the middleware chain leading here. How is the response completed?',
    'Registration order, next calls, response termination and error handling.',
    'How would an invalid request travel through this chain?',
    'Add a request test that checks an invalid input and the response status.'],
  Mongoose: ['What information flows between the application and the database at this point?',
    'Concrete fields, validation boundaries and where failures surface.',
    'What happens when two updates arrive together?',
    'Demonstrate a test using an isolated database for a missing or malformed field.'],
  Aggregation: ['Walk through the shape of a record before and after each pipeline stage.',
    'Stage order, filtering and one sample result.',
    'Which stage would you measure on a large collection?',
    'Add a fixture for an empty result and test its shape.'],
  'Node.js': ['Trace completion and failure of this Node operation. What work can happen while it runs?',
    'Actual synchronous or asynchronous behavior, resource lifetime and error propagation.',
    'What happens if the operation stops midway?',
    'Use a test double to simulate failure and demonstrate the expected cleanup.']
};

module.exports = function specialize(source, topic, fallback) {
  const detail = topics[source.pattern] || topics[source.skill];
  if (!Array.isArray(detail)) return fallback;
  const [question, rubric, follow, live] = detail;
  if (topic === 'Implementation') return [question, rubric, follow];
  if (topic === 'Live change') return [live, fallback[1], follow];
  if (topic === 'Reliability') return [follow, 'Trace the behavior in this revision and show how to verify it.', fallback[2]];
  return fallback;
};
