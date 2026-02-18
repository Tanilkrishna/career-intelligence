import api from '../services/api';

export const createCareerProfile = (data) => api.post('/career/profile', data);
export const getCareerProfile = () => api.get('/career/profile');
export const getRoadmap = () => api.get('/career/roadmap');
export const getReadiness = () => api.get('/career/readiness');
export const updateProgress = (data) => api.post('/career/progress', data);
export const getProgress = () => api.get('/career/progress');
export const getJobRoles = () => api.get('/gap-analysis/roles');
export const getUserSkills = () => api.get('/skills/user');
