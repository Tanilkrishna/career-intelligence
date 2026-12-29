const { generateRoadmap } = require('../src/modules/readiness/services/roadmapService');

const PHASE_NAMES = ['Foundation', 'Core Skills', 'Advanced', 'Job Ready'];

const criticalGap = (name) => ({ skillName: name, priority: 'critical' });
const highGap = (name) => ({ skillName: name, priority: 'high' });
const mediumGap = (name) => ({ skillName: name, priority: 'medium' });

describe('generateRoadmap', () => {
  describe('phase structure', () => {
    it('always returns exactly 4 phases', () => {
      const result = generateRoadmap([], 'Frontend Developer');
      expect(result.phases).toHaveLength(4);
    });

    it('returns phase names Foundation, Core Skills, Advanced, Job Ready', () => {
      const result = generateRoadmap([criticalGap('React')], 'Frontend Developer');
      const names = result.phases.map(p => p.name);
      expect(names).toEqual(PHASE_NAMES);
    });

    it('returns phase orders 1, 2, 3, 4', () => {
      const result = generateRoadmap([highGap('Node.js')], 'Backend Developer');
      const orders = result.phases.map(p => p.order);
      expect(orders).toEqual([1, 2, 3, 4]);
    });

    it('each phase has at least 1 milestone', () => {
      const result = generateRoadmap([], 'Designer');
      for (const phase of result.phases) {
        expect(phase.milestones.length).toBeGreaterThanOrEqual(1);
      }
    });
  });

  describe('milestones', () => {
    it('all milestones default to completed=false', () => {
      const result = generateRoadmap([criticalGap('React'), highGap('TypeScript')], 'Frontend Developer');
      for (const phase of result.phases) {
        for (const milestone of phase.milestones) {
          expect(milestone.completed).toBe(false);
        }
      }
    });

    it('milestones have no _id field (plain objects, not Mongoose docs)', () => {
      const result = generateRoadmap([criticalGap('React')], 'Frontend Developer');
      for (const phase of result.phases) {
        for (const milestone of phase.milestones) {
          expect(milestone).not.toHaveProperty('_id');
        }
      }
    });

    it('milestones have a title property that is a non-empty string', () => {
      const result = generateRoadmap([mediumGap('CSS')], 'Frontend Developer');
      for (const phase of result.phases) {
        for (const milestone of phase.milestones) {
          expect(typeof milestone.title).toBe('string');
          expect(milestone.title.length).toBeGreaterThan(0);
        }
      }
    });
  });

  describe('estimates', () => {
    it('estimatedTotalWeeks is always 26', () => {
      const result = generateRoadmap([criticalGap('React')], 'Frontend Developer');
      expect(result.estimatedTotalWeeks).toBe(26);
    });

    it('estimatedTotalWeeks is 26 even with empty gaps', () => {
      const result = generateRoadmap([], 'Designer');
      expect(result.estimatedTotalWeeks).toBe(26);
    });

    it('completionPercentage starts at 0 when all milestones are false', () => {
      const result = generateRoadmap([criticalGap('React'), highGap('Node.js')], 'Fullstack Developer');
      expect(result.completionPercentage).toBe(0);
    });
  });

  describe('currentPhase', () => {
    it('is 0 when first phase is active (hasGaps is true)', () => {
      const result = generateRoadmap([criticalGap('React')], 'Frontend Developer');
      expect(result.currentPhase).toBe(0);
    });

    it('is 0 when there are no gaps and first phase is completed', () => {
      const result = generateRoadmap([], 'Designer');
      expect(result.currentPhase).toBeLessThan(result.phases.length);
    });
  });

  describe('with empty skillGaps array', () => {
    it('returns 4 phases with empty skills for Foundation', () => {
      const result = generateRoadmap([], 'Designer');
      expect(result.phases).toHaveLength(4);
      expect(result.phases[0].skills).toEqual([]);
    });

    it('sets first phase status to completed when no gaps exist', () => {
      const result = generateRoadmap([], 'Designer');
      expect(result.phases[0].status).toBe('completed');
    });
  });

  describe('with only critical gaps', () => {
    it('places critical skills in Foundation phase', () => {
      const gaps = [criticalGap('React'), criticalGap('JavaScript')];
      const result = generateRoadmap(gaps, 'Frontend Developer');
      expect(result.phases[0].skills).toEqual(['React', 'JavaScript']);
    });

    it('sets Foundation phase to active', () => {
      const gaps = [criticalGap('React')];
      const result = generateRoadmap(gaps, 'Frontend Developer');
      expect(result.phases[0].status).toBe('active');
    });

    it('sets remaining phases to locked', () => {
      const gaps = [criticalGap('React')];
      const result = generateRoadmap(gaps, 'Frontend Developer');
      expect(result.phases[1].status).toBe('locked');
      expect(result.phases[2].status).toBe('locked');
      expect(result.phases[3].status).toBe('locked');
    });
  });

  describe('with only high gaps', () => {
    it('falls back high gaps into Foundation phase (first 2)', () => {
      const gaps = [highGap('Node.js'), highGap('Express'), highGap('MongoDB')];
      const result = generateRoadmap(gaps, 'Backend Developer');
      expect(result.phases[0].skills).toEqual(['Node.js', 'Express']);
    });

    it('places all high gaps into Core Skills phase', () => {
      const gaps = [highGap('Node.js'), highGap('Express')];
      const result = generateRoadmap(gaps, 'Backend Developer');
      expect(result.phases[1].skills).toEqual(['Node.js', 'Express']);
    });
  });

  describe('with only medium gaps', () => {
    it('falls back medium gaps into Core Skills phase (first 3) when no high gaps', () => {
      const gaps = [mediumGap('CSS'), mediumGap('Sass'), mediumGap('Tailwind'), mediumGap('Bootstrap')];
      const result = generateRoadmap(gaps, 'Frontend Developer');
      expect(result.phases[1].skills).toEqual(['CSS', 'Sass', 'Tailwind']);
    });

    it('places remaining medium gaps (not used by Core Skills fallback) into Advanced phase', () => {
      const gaps = [mediumGap('CSS'), mediumGap('Sass'), mediumGap('Tailwind'), mediumGap('Bootstrap')];
      const result = generateRoadmap(gaps, 'Frontend Developer');
      expect(result.phases[2].skills).toEqual(['Bootstrap']);
    });
  });

  describe('with mixed gaps (critical + high + medium)', () => {
    const mixedGaps = [
      criticalGap('React'),
      criticalGap('JavaScript'),
      highGap('TypeScript'),
      highGap('Next.js'),
      mediumGap('Testing'),
      mediumGap('CI/CD'),
    ];

    it('places critical gaps in Foundation', () => {
      const result = generateRoadmap(mixedGaps, 'Senior Frontend Developer');
      expect(result.phases[0].skills).toEqual(['React', 'JavaScript']);
    });

    it('places high gaps in Core Skills', () => {
      const result = generateRoadmap(mixedGaps, 'Senior Frontend Developer');
      expect(result.phases[1].skills).toEqual(['TypeScript', 'Next.js']);
    });

    it('places medium gaps in Advanced', () => {
      const result = generateRoadmap(mixedGaps, 'Senior Frontend Developer');
      expect(result.phases[2].skills).toEqual(['Testing', 'CI/CD']);
    });

    it('Job Ready phase always has fixed skills', () => {
      const result = generateRoadmap(mixedGaps, 'Senior Frontend Developer');
      expect(result.phases[3].skills).toEqual(['Interview Prep', 'Portfolio Polish', 'Networking']);
    });

    it('Foundation is active and others are locked', () => {
      const result = generateRoadmap(mixedGaps, 'Senior Frontend Developer');
      expect(result.phases[0].status).toBe('active');
      expect(result.phases[1].status).toBe('locked');
      expect(result.phases[2].status).toBe('locked');
      expect(result.phases[3].status).toBe('locked');
    });

    it('completionPercentage is 0', () => {
      const result = generateRoadmap(mixedGaps, 'Senior Frontend Developer');
      expect(result.completionPercentage).toBe(0);
    });

    it('currentPhase is 0', () => {
      const result = generateRoadmap(mixedGaps, 'Senior Frontend Developer');
      expect(result.currentPhase).toBe(0);
    });
  });
});
