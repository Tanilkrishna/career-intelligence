import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { evaluateResume } from '../services/resumeApi';
import { FileText, ArrowLeft, ArrowRight, Loader, Upload, X, FileUp, LogIn, ShieldCheck } from 'lucide-react';

const ANALYSIS_STEPS = [
  'Parsing PDF content...',
  'Analyzing structure & sections...',
  'Checking ATS compatibility...',
  'Scanning skills & keywords...',
  'Evaluating experience quality...',
  'Measuring impact & quantification...',
  'Reviewing project quality...',
  'Checking consistency & hygiene...',
  'Generating final score...',
];

export default function EvaluatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (selectedFile) => {
    setError('');
    if (!selectedFile) return;
    if (selectedFile.type !== 'application/pdf') {
      setError('Please upload a PDF file.');
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('File size must be under 5 MB.');
      return;
    }
    setFile(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFile(droppedFile);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const removeFile = () => {
    setFile(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleEvaluate = async () => {
    if (!file) {
      setError('Please select a PDF file.');
      return;
    }
    setError('');
    setAnalyzing(true);
    setCurrentStep(0);

    try {
      const stepInterval = setInterval(() => {
        setCurrentStep((prev) => Math.min(prev + 1, ANALYSIS_STEPS.length - 1));
      }, 250);
      await evaluateResume(file);
      clearInterval(stepInterval);
      setCurrentStep(ANALYSIS_STEPS.length - 1);
      await new Promise((r) => setTimeout(r, 300));
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Evaluation failed. Please try again.');
      setAnalyzing(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="evaluate-page">
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="landing-nav-brand">
            <div className="sidebar-brand-icon"><FileText size={18} /></div>
            <span>Resume Evaluation</span>
          </Link>
          <div className="landing-nav-actions">
            {user ? (
              <Link to="/dashboard" className="btn btn-secondary">Dashboard</Link>
            ) : (
              <Link to="/login" className="landing-nav-link">Sign in</Link>
            )}
          </div>
        </div>
      </nav>

      <div className="evaluate-container">
        <a href={import.meta.env.VITE_SKILL_APP_URL || 'http://localhost:3000'} className="evaluate-back-link"><ArrowLeft size={16} />Back to Career Analysis</a>

        {!user ? (
          <div className="evaluate-input-card card">
            <div className="analysis-icon"><ShieldCheck size={40} /></div>
            <h1>Sign in to Evaluate Your Resume</h1>
            <p>Create a free account to get accurate, per-resume scoring with actionable feedback.</p>
            <p style={{ fontSize: '0.82rem', color: '#94A3B8', marginTop: 8 }}>
              Note: You'll need to upload your resume again after signing in.
            </p>
            <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
              <Link to="/login" className="btn btn-primary btn-lg" style={{ flex: 1, textAlign: 'center' }}>
                <LogIn size={18} /> Sign In
              </Link>
              <Link to="/register" className="btn btn-secondary btn-lg" style={{ flex: 1, textAlign: 'center' }}>
                Create Account
              </Link>
            </div>
          </div>
        ) : analyzing ? (
          <div className="analysis-progress-card card">
            <div className="analysis-icon"><Loader size={40} className="spin" /></div>
            <h2>Analyzing Your Resume</h2>
            <p>Extracting and evaluating content from your PDF.</p>
            <div className="analysis-steps">
              {ANALYSIS_STEPS.map((step, idx) => (
                <div key={idx} className={`analysis-step ${idx < currentStep ? 'done' : ''} ${idx === currentStep ? 'active' : ''}`}>
                  <div className="analysis-step-dot" />
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="evaluate-input-card card">
            <h1>Evaluate Your Resume</h1>
            <p>Upload your resume as a PDF and get an instant quality score with actionable feedback.</p>

            {error && <div className="alert alert-error">{error}</div>}

            {!file ? (
              <div
                className={`upload-dropzone${dragOver ? ' dragover' : ''}`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="upload-dropzone-icon"><Upload size={32} /></div>
                <p className="upload-dropzone-title">Drop your PDF here or click to browse</p>
                <p className="upload-dropzone-hint">PDF files only • Max 5 MB</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => handleFile(e.target.files[0])}
                  style={{ display: 'none' }}
                />
              </div>
            ) : (
              <div className="upload-file-preview">
                <div className="upload-file-info">
                  <div className="upload-file-icon"><FileUp size={24} /></div>
                  <div className="upload-file-details">
                    <span className="upload-file-name">{file.name}</span>
                    <span className="upload-file-size">{formatFileSize(file.size)}</span>
                  </div>
                </div>
                <button className="upload-file-remove" onClick={removeFile} aria-label="Remove file"><X size={18} /></button>
              </div>
            )}

            <button
              className="btn btn-primary btn-lg"
              onClick={handleEvaluate}
              disabled={!file}
              style={{ width: '100%', marginTop: 20 }}
            >
              Analyze Resume <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
