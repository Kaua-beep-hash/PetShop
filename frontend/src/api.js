// Cliente da API do PetCare. Só chama endpoints que existem em src/PetShop.Api/Controllers.
// Definida e vazia (build do Docker) = mesma origem; indefinida (dev sem .env) = API local na 8080.
const BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/$/, '');
const TOKEN_KEY = 'petshop.session';

// O token fica em sessionStorage (some ao fechar a aba) e nunca em localStorage.
export const session = {
  get: () => {
    try { return JSON.parse(sessionStorage.getItem(TOKEN_KEY)); } catch { return null; }
  },
  set: (s) => sessionStorage.setItem(TOKEN_KEY, JSON.stringify(s)),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};

// Quem usa a API registra aqui o que fazer quando o servidor responde 401 (sessão expirada).
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

// Transforma a resposta de erro da API (ProblemDetails ou erros de validação) em texto para a pessoa.
function messageFor(data, status) {
  if (data?.errors) return Object.values(data.errors).flat().join(' ');
  if (data?.detail) return data.detail;
  if (status === 403) return 'Essa ação é permitida somente ao Admin.';
  if (status === 429) return 'Muitas tentativas. Aguarde um minuto e tente de novo.';
  if (status === 409) return data?.title || 'Conflito: o registro já existe ou o horário está ocupado.';
  return data?.title || `Erro inesperado (${status}).`;
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const s = session.get();
  if (auth && s?.token) headers.Authorization = `Bearer ${s.token}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError('Não foi possível falar com a API. Confira se ela está no ar.', 0);
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);

  // 401 fora do login = token inválido ou expirado: volta para a tela de login.
  if (res.status === 401 && auth) {
    session.clear();
    onUnauthorized();
    throw new ApiError('Sua sessão expirou. Entre novamente.', 401);
  }
  if (!res.ok) throw new ApiError(res.status === 401 ? 'E-mail ou senha incorretos.' : messageFor(data, res.status), res.status);
  return data;
}

export const api = {
  registrationStatus: () => request('/api/auth/status', { auth: false }),
  login: (body) => request('/api/auth/login', { method: 'POST', body, auth: false }),
  // Primeiro Admin (sem token) ou atendente criado por um Admin (com token): a API decide.
  register: (body, { authenticated = false } = {}) => request('/api/auth/register', { method: 'POST', body, auth: authenticated }),

  pets: () => request('/api/pets'),
  createPet: (b) => request('/api/pets', { method: 'POST', body: b }),
  updatePet: (id, b) => request(`/api/pets/${id}`, { method: 'PUT', body: b }),
  deletePet: (id) => request(`/api/pets/${id}`, { method: 'DELETE' }),

  tutors: () => request('/api/tutors'),
  createTutor: (b) => request('/api/tutors', { method: 'POST', body: b }),

  services: () => request('/api/services'),

  appointments: () => request('/api/appointments'),
  createAppointment: (b) => request('/api/appointments', { method: 'POST', body: b }),
  updateAppointment: (id, b) => request(`/api/appointments/${id}`, { method: 'PUT', body: b }),
  cancelAppointment: (id) => request(`/api/appointments/${id}/cancel`, { method: 'POST' }),
  completeAppointment: (id) => request(`/api/appointments/${id}/complete`, { method: 'POST' }),
  deleteAppointment: (id) => request(`/api/appointments/${id}`, { method: 'DELETE' }),
};
