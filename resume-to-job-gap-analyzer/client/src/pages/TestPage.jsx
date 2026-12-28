import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { Zap, ChevronLeft, ChevronRight, Send } from 'lucide-react';

const TestPage = () => {
  const navigate = useNavigate();
  const { skillId } = useParams();

  const [questions, setQuestions] = useState([]);
  const [skillName, setSkillName] = useState('');
  const [level, setLevel] = useState('');
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchTest = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/tests/${skillId}`);
        setQuestions(res.data.questions || []);
        setSkillName(res.data.skillName || 'Skill');
        setLevel(res.data.level || 'beginner');
      } catch (err) {
        setError('Failed to load test. Please check your connection and try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchTest();
  }, [skillId]);

  const handleSelectOption = (questionId, optionIndex) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handlePrevious = () => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1));
  };

  const allAnswered = questions.length > 0 && Object.keys(answers).length === questions.length;

  const handleSubmit = async () => {
    if (!allAnswered || submitted) return;
    setSubmitted(true);
    setError('');

    try {
      const formattedAnswers = Object.entries(answers).map(([questionId, selectedAnswer]) => ({
        questionId,
        selectedAnswer,
      }));

      const res = await api.post('/tests/submit', {
        skillId,
        answers: formattedAnswers,
      });

      sessionStorage.setItem('lastTestResult', JSON.stringify(res.data));
      navigate('/results');
    } catch (err) {
      setSubmitted(false);
      setError(err.response?.data?.message || 'Failed to submit test. Please try again.');
    }
  };

  const currentQuestion = questions[currentIndex];
  const progress = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;
  const letters = ['A', 'B', 'C', 'D'];

  return (
    <div className="container">
      {loading && <p>Loading test...</p>}

      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && questions.length === 0 && (
        <div className="card text-center">
          <p>No test questions available for this skill.</p>
          <Link to="/skills" className="btn btn-secondary mt-2 cta-with-arrow">Back to Skills</Link>
        </div>
      )}

      {!loading && !error && questions.length > 0 && (
        <>
          <div className="section-title-row">
            <h1 className="section-title">
              <Zap size={22} />
              {skillName} Assessment
            </h1>
            <span className="badge badge-intermediate">
              {level.charAt(0).toUpperCase() + level.slice(1)}
            </span>
          </div>
          <p className="helper-text mb-2">This is not a certification. It is practical guidance for your learning path.</p>

          <div className="card">
            <div className="skill-test-header">
              <span className="test-subtitle question-status">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span className="test-subtitle question-status">
                {Object.keys(answers).length} / {questions.length} answered
              </span>
            </div>

            <div className="progress-bar-container mt-2" aria-label="Progress">
              <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
            </div>

            <div className="question-card mt-2">
              <p className="question-topic">Topic: {currentQuestion.topic}</p>
              <h3 className="question-text">{currentQuestion.text}</h3>

              {currentQuestion.options.map((option, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`option${answers[currentQuestion._id] === idx ? ' selected' : ''}`}
                  onClick={() => handleSelectOption(currentQuestion._id, idx)}
                >
                  <span className="option-letter">{letters[idx]}</span>
                  <span>{option}</span>
                </button>
              ))}
            </div>

            <div className="test-nav-row">
              <button
                className="btn btn-secondary"
                onClick={handlePrevious}
                disabled={currentIndex === 0}
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              {currentIndex < questions.length - 1 ? (
                <button className="btn btn-primary cta-with-arrow" onClick={handleNext}>
                  Next Question
                  <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  className="btn btn-primary cta-with-arrow"
                  onClick={handleSubmit}
                  disabled={!allAnswered || submitted}
                >
                  <Send size={16} />
                  {submitted ? 'Submitting...' : 'Submit Test'}
                </button>
              )}
            </div>
            <p className="helper-text mt-2">Retaking tests is allowed. New attempts can improve your verified level.</p>
          </div>
        </>
      )}
    </div>
  );
};

export default TestPage;
