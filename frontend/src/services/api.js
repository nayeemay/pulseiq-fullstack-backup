// frontend/src/services/api.js
import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
});

export const getDatasets = () => API.get('/datasets');

export const uploadDataset = (file, name = '', description = '', onUploadProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  if (name) formData.append('name', name);
  if (description) formData.append('description', description);

  return API.post('/datasets/upload', formData, {
    onUploadProgress,
  });
};

export const getDataset = (id) => API.get(`/datasets/${id}`);
export const deleteDataset = (id) => API.delete(`/datasets/${id}`);
export const getAnalysis = (id, config = {}) => API.get(`/analysis/${id}`, config);
export const sendChatMessage = (payload) => API.post('/chat', payload);

export default API;