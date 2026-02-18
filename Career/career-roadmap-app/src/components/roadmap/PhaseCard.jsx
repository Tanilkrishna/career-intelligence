import { useState } from 'react';
import { ChevronDown, ChevronRight, Clock, BookOpen, FolderKanban } from 'lucide-react';
import MilestoneItem from './MilestoneItem';

export default function PhaseCard({ phase, phaseIndex, isActive, isCompleted, isLocked, onMilestoneToggle }) {
  const [expanded, setExpanded] = useState(isActive);

  const statusClass = isCompleted ? 'phase-completed' : isActive ? 'phase-active' : isLocked ? 'phase-locked' : '';
  const statusLabel = isCompleted ? 'Completed' : isActive ? 'In Progress' : 'Locked';

  const skills = phase.skills || [];
  const milestones = phase.milestones || [];
  const projects = phase.projects || [];

  return (
    <div className={`phase-card ${statusClass}`}>
      <button className="phase-card-header" onClick={() => setExpanded((v) => !v)}>
        <div className="phase-card-header-left">
          {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          <div>
            <h3 className="phase-card-name">{phase.name || phase.title}</h3>
            {phase.duration && (
              <span className="phase-card-duration">
                <Clock size={13} /> {phase.duration}
              </span>
            )}
          </div>
        </div>
        <span className={`phase-status-badge ${statusClass}`}>{statusLabel}</span>
      </button>

      {expanded && (
        <div className="phase-card-body">
          {skills.length > 0 && (
            <div className="phase-section">
              <div className="phase-section-title">
                <BookOpen size={15} /> Skills
              </div>
              <div className="phase-skills-list">
                {skills.map((skill, i) => (
                  <span key={i} className="phase-skill-tag">
                    {typeof skill === 'string' ? skill : skill.name || skill.skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {milestones.length > 0 && (
            <div className="phase-section">
              <div className="phase-section-title">
                Milestones ({milestones.filter((m) => m.completed).length}/{milestones.length})
              </div>
              <div className="phase-milestones">
                {milestones.map((ms, i) => (
                  <MilestoneItem
                    key={i}
                    milestone={ms}
                    phaseIndex={phaseIndex}
                    milestoneIndex={i}
                    onToggle={onMilestoneToggle}
                  />
                ))}
              </div>
            </div>
          )}

          {projects.length > 0 && (
            <div className="phase-section">
              <div className="phase-section-title">
                <FolderKanban size={15} /> Projects
              </div>
              <ul className="phase-projects-list">
                {projects.map((proj, i) => (
                  <li key={i}>{typeof proj === 'string' ? proj : proj.name || proj.title}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
