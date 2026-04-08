import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:5000/api' });

export const triageTicket    = (data)   => api.post('/triage', data);
export const getTickets      = ()       => api.get('/tickets');
export const getAgents       = ()       => api.get('/agents');
export const getAnalytics    = ()       => api.get('/analytics');
export const suggestReply    = (ticket) => api.post('/suggest-reply', { ticket });
export const bulkTriage      = (tickets)=> api.post('/bulk-triage', { tickets });
export const resolveTicket   = (id)     => api.patch(`/tickets/${id}/resolve`);
