import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, Building2, Code2, GraduationCap } from 'lucide-react';
import './tour.css';

const images = ['1497366754035-f200968a6e72', '1498050108023-c5249f4df085', '1523240795612-9a054b0db644'];
const guide = [
  [
    Building2,
    'Know the team',
    'Explore the company and separate must-have skills from the ones that give you an edge.',
  ],
  [Code2, 'Show your work', 'Find examples in your projects that back up the skills on your résumé.'],
  [
    GraduationCap,
    'Practice with a plan',
    'Build a small project, rehearse your answers and track seven days of practice.',
  ],
];
const hiringGuide = [
  [Building2, 'Start with a role', 'Request recruiter access to invite candidates to share their work.'],
  [Code2, 'Explore the evidence', 'Review the code behind each match in a shared project snapshot.'],
  [
    GraduationCap,
    'Ask better questions',
    'Use project decisions and trade-offs to guide a focused interview.',
  ],
];
export default function Tour({ steps, hiring }) {
  const slides = steps || (hiring ? hiringGuide : guide);
  const [index, setIndex] = useState(0);
  const [paused, pause] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (paused || hover) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 6500);
    return () => clearInterval(timer);
  }, [paused, hover, slides.length]);
  const choose = (i) => {
    pause(true);
    setIndex((i + slides.length) % slides.length);
  };
  const [Icon, title, body] = slides[index];
  const image = (
    <aside
      className="scene"
      aria-label="Product tour"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={(e) => {
        if (e.target.matches(':focus-visible')) pause(true);
      }}
    >
      <div className="photos" style={{ transform: 'translateX(-' + index * 100 + '%)' }}>
        {images.map((id) => (
          <img key={id} alt="" src={'/tour/' + id + '.jpg'} />
        ))}
      </div>
      <div className="sceneContent">
        <div className="sceneTag">
          <Icon size={17} /> {steps ? 'How it works' : 'Career guide'} &nbsp; 0{index + 1} / 03
        </div>
        <div className="caption" key={title}>
          <strong>{title}</strong>
          {!steps && <p>{body}</p>}
        </div>
        <div className="controls">
          {slides.map((s, i) => (
            <button
              type="button"
              key={s[1]}
              aria-label={'Show ' + s[1]}
              aria-pressed={index === i}
              onClick={() => choose(i)}
            />
          ))}
          <button
            type="button"
            aria-label={paused ? 'Play slides' : 'Pause slides'}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <button type="button" aria-label="Previous slide" onClick={() => choose(index - 1)}>
            <ArrowLeft />
          </button>
          <button type="button" aria-label="Next slide" onClick={() => choose(index + 1)}>
            <ArrowRight />
          </button>
        </div>
      </div>
    </aside>
  );
  if (!steps) return image;
  return (
    <div className="walkthrough">
      {image}
      <div>
        {steps.map(([Symbol, name, text], i) => (
          <button className="walkStep" key={name} aria-pressed={i === index} onClick={() => choose(i)}>
            <Symbol />
            <span>
              <b>{name}</b>
              {text}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
