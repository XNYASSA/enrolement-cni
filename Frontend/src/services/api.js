import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Avant chaque requête, on ajoute automatiquement le jeton JWT s'il existe.
// C'est ce qui prouve au backend que l'utilisateur est connecté.

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['X-Lang'] = localStorage.getItem('langue') || 'fr';
  return config;
});
export default api;