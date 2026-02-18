import api from './api';

export const evaluateResume = (file, targetRoleId) => {
  const formData = new FormData();
  formData.append('resume', file);
  if (targetRoleId) formData.append('targetRoleId', targetRoleId);
  return api.post('/resume-evaluation/evaluate', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const getLatestEvaluation = () => api.get('/resume-evaluation/latest');
export const getEvaluationHistory = (page = 1, limit = 10) =>
  api.get(`/resume-evaluation/history?page=${page}&limit=${limit}`);
export const getEvaluationById = (id) => api.get(`/resume-evaluation/${id}`);
