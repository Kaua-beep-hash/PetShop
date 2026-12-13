'use strict';
// ---------- utilidades ----------
const $ = (s) => document.querySelector(s);
const el = (t, p = {}, ...k) => {
  const e = document.createElement(t);
  for (const [a, v] of Object.entries(p)) a === 'class' ? (e.className = v) : a.startsWith('on') ? e.addEventListener(a.slice(2), v) : e.setAttribute(a, v);
  for (const x of k.flat(Infinity)) e.append(x instanceof Node ? x : document.createTextNode(x ?? '')); // textContent: sem XSS
  return e;
};
let S = JSON.parse(sessionStorage.getItem('s') || 'null'), page = 'home', tt;
const admin = () => S?.role === 'Admin';
const toast = (m, ok) => { const t = $('#toast'); t.textContent = m; t.className = (ok ? 'ok' : 'err') + ' show'; clearTimeout(tt); tt = setTimeout(() => (t.className = ''), 3800); };
const msg = (d, s) => d?.errors ? Object.values(d.errors).flat().join(' ') : d?.detail || d?.title ||
  (s === 403 ? 'Ação permitida somente ao Admin.' : s === 429 ? 'Muitas tentativas. Aguarde um minuto.' : 'Erro inesperado (' + s + ').');
async function api(path, { method = 'GET', body } = {}) {
  const h = {}; if (body) h['Content-Type'] = 'application/json'; if (S) h.Authorization = 'Bearer ' + S.token;
  const r = await fetch('/api' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 204) return null;
  const d = await r.json().catch(() => null);
  if (!r.ok) { if (r.status === 401 && S) { out(); throw new Error('Sessão expirada. Entre novamente.'); } throw new Error(msg(d, r.status)); }
  return d;
}
const go = async (f) => { try { await f(); } catch (e) { toast(e.message); } };
const D = (i) => new Date(/Z$|[+-]\d\d:\d\d$/.test(i) ? i : i + 'Z');
const dt = (i) => D(i).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const loc = (i) => { const d = D(i); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const brl = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const SP = { Dog: 'Cachorro', Cat: 'Gato', Bird: 'Ave', Rodent: 'Roedor', Other: 'Outro' };
const ST = { Scheduled: 'Agendado', Completed: 'Concluído', Cancelled: 'Cancelado' };

// ---------- componentes ----------
const fld = (l, n, o = {}) => { const { opts, type = 'text', ...a } = o;
  const i = opts ? el('select', { name: n, ...a }, opts.map(([v, t]) => el('option', { value: v }, t))) : el('input', { name: n, type, ...a });
  return el('label', { class: 'f' }, el('span', {}, l), i); };
const frm = (fields, label, fn, init = {}) => {
  const f = el('form', { class: 'grid', onsubmit: (e) => { e.preventDefault(); go(() => fn(Object.fromEntries(new FormData(e.target)))); } }, fields, el('button', { class: 'btn', type: 'submit' }, label));
  for (const [k, v] of Object.entries(init)) if (f.elements[k]) f.elements[k].value = v ?? '';
  return f; };
const tbl = (h, r) => el('div', { class: 'tw' }, el('table', {}, el('thead', {}, el('tr', {}, h.map((x) => el('th', {}, x)))),
  el('tbody', {}, r.length ? r : el('tr', {}, el('td', { colspan: h.length, class: 'mut' }, 'Nenhum registro.')))));
const card = (t, ...k) => el('section', { class: 'card' }, t ? el('h2', {}, t) : '', k);
const btn = (t, c, f) => el('button', { class: 'btn sm ' + c, type: 'button', onclick: () => go(f) }, t);
const badge = (s) => el('span', { class: 'badge ' + s }, ST[s] || s);
const stat = (i, n, l) => el('div', { class: 'stat' }, el('i', {}, i), el('div', {}, el('b', {}, n), el('span', {}, l)));
const del = (path, what) => confirm('Excluir ' + what + '?') && go(async () => { await api(path, { method: 'DELETE' }); toast('Registro excluído.', 1); render(); });
const modal = (title, fields, label, fn, init) => { const d = $('#dlg');
  d.replaceChildren(el('h2', {}, title), frm(fields, label, async (v) => { await fn(v); d.close(); toast('Salvo com sucesso.', 1); render(); }, init),
    el('button', { class: 'btn ghost', type: 'button', onclick: () => d.close() }, 'Cancelar')); d.showModal(); };
const petO = (p) => p.map((x) => [x.id, x.name + ' (' + (x.tutorName || '') + ')']);
const svcO = (s) => s.filter((x) => x.active).map((x) => [x.id, x.name + ' · ' + x.durationMinutes + ' min']);
const apptF = (p, s) => [fld('Pet', 'petId', { opts: petO(p), required: '' }), fld('Serviço', 'serviceItemId', { opts: svcO(s), required: '' }),
  fld('Data e hora', 'when', { type: 'datetime-local', required: '' }), fld('Observações', 'notes', { maxlength: 500 })];
const apptB = (v) => ({ petId: v.petId, serviceItemId: v.serviceItemId, scheduledAtUtc: new Date(v.when).toISOString(), notes: v.notes || null });
const tutorF = () => [fld('Nome', 'name', { required: '' }), fld('Telefone', 'phone', { required: '', minlength: 8 }), fld('E-mail (opcional)', 'email', { type: 'email' })];
const tutorB = (v) => ({ name: v.name, phone: v.phone, email: v.email || null });
const hoje = () => new Date().toISOString().slice(0, 10);
const petF = (tutors) => [fld('Nome', 'name', { required: '', maxlength: 100 }), fld('Espécie', 'species', { opts: Object.entries(SP) }), fld('Raça (opcional)', 'breed', { maxlength: 80 }),
  fld('Nascimento (opcional)', 'birthDate', { type: 'date', max: hoje() }), fld('Tutor', 'tutorId', { opts: tutors.map((x) => [x.id, x.name]), required: '' })];
const petB = (v) => ({ name: v.name, species: v.species, breed: v.breed || null, birthDate: v.birthDate || null, tutorId: v.tutorId });
const svcF = () => [fld('Nome', 'name', { required: '', minlength: 2, maxlength: 100 }), fld('Descrição', 'description', { maxlength: 300 }),
  fld('Preço (R$)', 'price', { type: 'number', step: '0.01', min: '0.01', required: '' }), fld('Duração (min)', 'dur', { type: 'number', min: 5, max: 480, required: '' }),
  fld('Situação', 'active', { opts: [['true', 'Ativo'], ['false', 'Inativo']] })];
const svcB = (v) => ({ name: v.name, description: v.description || null, price: +v.price, durationMinutes: +v.dur, active: v.active === 'true' });
const rowActs = (a) => a.status === 'Scheduled' ? [D(a.scheduledAtUtc) <= new Date() ? btn('Concluir', '', async () => { await api('/appointments/' + a.id + '/complete', { method: 'POST' }); toast('Atendimento concluído.', 1); render(); }) : '', // só depois do início do horário (regra da API)
  btn('Cancelar', 'amber', async () => { await api('/appointments/' + a.id + '/cancel', { method: 'POST' }); toast('Atendimento cancelado.', 1); render(); })] : [];

// ---------- páginas ----------
const pages = {
  async home() {
    const [a, t, p, s] = await Promise.all([api('/appointments'), api('/tutors'), api('/pets'), api('/services')]);
    const up = a.filter((x) => x.status === 'Scheduled' && D(x.scheduledAtUtc) > new Date()).slice(0, 6);
    return [el('div', { class: 'welcome' }, el('h2', {}, 'Olá, ' + S.name + '! 👋'), el('p', {}, admin() ? 'Você tem acesso à Área do Admin para gerenciar agendamentos e tutores.' : 'Cadastre tutores e pets e organize a agenda do dia.')),
      el('div', { class: 'stats' }, stat('📅', a.filter((x) => x.status === 'Scheduled').length, 'Agendamentos ativos'), stat('👥', t.length, 'Tutores'), stat('🐶', p.length, 'Pets'), stat('✂️', s.filter((x) => x.active).length, 'Serviços ativos')),
      card('Próximos atendimentos', tbl(['Quando', 'Pet', 'Serviço'], up.map((x) => el('tr', {}, el('td', {}, dt(x.scheduledAtUtc)), el('td', {}, x.petName), el('td', {}, x.serviceName)))))];
  },
  async appts() {
    const [a, p, s] = await Promise.all([api('/appointments'), api('/pets'), api('/services')]);
    return [card('Novo agendamento', p.length && svcO(s).length ? frm(apptF(p, s), 'Agendar', async (v) => { await api('/appointments', { method: 'POST', body: apptB(v) }); toast('Agendamento criado.', 1); render(); })
        : el('p', { class: 'mut' }, 'Cadastre um pet e mantenha ao menos um serviço ativo.')),
      card('Agenda', tbl(['Quando', 'Pet', 'Serviço', 'Status', ''], a.map((x) => el('tr', {}, el('td', {}, dt(x.scheduledAtUtc)), el('td', {}, x.petName), el('td', {}, x.serviceName), el('td', {}, badge(x.status)), el('td', {}, el('div', { class: 'row' }, rowActs(x)))))))];
  },
  async cad() {
    const [t, p] = await Promise.all([api('/tutors'), api('/pets')]);
    const petActs = (x) => el('div', { class: 'row' },
      btn('Editar', 'ghost', async () => modal('Editar pet', petF(t), 'Salvar', (v) => api('/pets/' + x.id, { method: 'PUT', body: petB(v) }), x)),
      admin() ? btn('Excluir', 'red', async () => del('/pets/' + x.id, 'este pet')) : '');
    return [card('Novo tutor', frm(tutorF(), 'Cadastrar tutor', async (v) => { await api('/tutors', { method: 'POST', body: tutorB(v) }); toast('Tutor cadastrado.', 1); render(); })),
      card('Novo pet', t.length ? frm(petF(t), 'Cadastrar pet', async (v) => { await api('/pets', { method: 'POST', body: petB(v) }); toast('Pet cadastrado.', 1); render(); })
        : el('p', { class: 'mut' }, 'Cadastre um tutor primeiro.')),
      card('Pets cadastrados', tbl(['Pet', 'Espécie', 'Raça', 'Tutor', ''], p.map((x) => el('tr', {}, el('td', {}, x.name), el('td', {}, SP[x.species] || x.species),
        el('td', {}, x.breed || '-'), el('td', {}, x.tutorName || '-'), el('td', {}, petActs(x))))))];
  },
  async serv() {
    const s = await api('/services');
    const svcActs = (x) => el('div', { class: 'row' },
      admin() ? btn('Editar', 'ghost', async () => modal('Editar serviço', svcF(), 'Salvar', (v) => api('/services/' + x.id, { method: 'PUT', body: svcB(v) }),
        { name: x.name, description: x.description, price: x.price, dur: x.durationMinutes, active: String(x.active) })) : '',
      admin() ? btn(x.active ? 'Desativar' : 'Ativar', 'amber', async () => { await api('/services/' + x.id, { method: 'PUT', body: { ...x, durationMinutes: x.durationMinutes, active: !x.active } }); toast(x.active ? 'Serviço desativado.' : 'Serviço ativado.', 1); render(); }) : '',
      admin() ? btn('Excluir', 'red', async () => del('/services/' + x.id, 'este serviço')) : '');
    return [admin() ? card('Novo serviço', frm(svcF(), 'Adicionar', async (v) => { await api('/services', { method: 'POST', body: svcB(v) }); toast('Serviço cadastrado.', 1); render(); })) : '',
      card('Catálogo de serviços', el('div', { class: 'svcs' }, s.map((x) => el('div', { class: 'svc' }, el('b', {}, x.name), el('span', { class: 'mut' }, x.description || 'Sem descrição'),
        el('span', { class: 'pr' }, brl(x.price)), el('span', { class: 'mut' }, '⏱ ' + x.durationMinutes + ' min · ' + (x.active ? 'Ativo' : 'Inativo')), svcActs(x)))))];
  },
  // ---------- ÁREA DO ADMIN ----------
  async admAppts() {
    const [a, p, s] = await Promise.all([api('/appointments'), api('/pets'), api('/services')]);
    const q = el('input', { placeholder: '🔍 Buscar por pet ou serviço' }), f = el('select', {}, [['', 'Todos os status'], ...Object.entries(ST)].map(([v, t]) => el('option', { value: v }, t)));
    const body = el('tbody'), draw = () => body.replaceChildren(...a.filter((x) => (!f.value || x.status === f.value) && (x.petName + ' ' + x.serviceName).toLowerCase().includes(q.value.toLowerCase())).map((x) => el('tr', {},
      el('td', {}, dt(x.scheduledAtUtc)), el('td', {}, x.petName), el('td', {}, x.serviceName), el('td', {}, badge(x.status)),
      el('td', {}, el('div', { class: 'row' }, x.status === 'Scheduled' ? btn('Editar', 'ghost', async () => modal('Editar agendamento', apptF(p, s), 'Salvar', (v) => api('/appointments/' + x.id, { method: 'PUT', body: apptB(v) }),
        { petId: x.petId, serviceItemId: x.serviceItemId, when: loc(x.scheduledAtUtc), notes: x.notes })) : '', rowActs(x), btn('Excluir', 'red', async () => del('/appointments/' + x.id, 'este agendamento')))))));
    q.oninput = f.onchange = draw; draw();
    return [card('Gerenciar agendamentos', el('div', { class: 'bar' }, q, f), el('div', { class: 'tw' }, el('table', {}, el('thead', {}, el('tr', {}, ['Quando', 'Pet', 'Serviço', 'Status', 'Ações'].map((h) => el('th', {}, h)))), body))),
      el('p', { class: 'mut' }, 'Apenas agendamentos com status Agendado podem ser editados, cancelados ou concluídos.')];
  },
  async admTutors() {
    const [t, p] = await Promise.all([api('/tutors'), api('/pets')]);
    const q = el('input', { placeholder: '🔍 Buscar por nome, telefone ou e-mail' }), body = el('tbody');
    const draw = () => body.replaceChildren(...t.filter((x) => (x.name + x.phone + (x.email || '')).toLowerCase().includes(q.value.toLowerCase())).map((x) => el('tr', {},
      el('td', {}, x.name), el('td', {}, x.phone), el('td', {}, x.email || '-'), el('td', {}, String(p.filter((y) => y.tutorId === x.id).length)),
      el('td', {}, el('div', { class: 'row' }, btn('Editar', 'ghost', async () => modal('Editar tutor', tutorF(), 'Salvar', (v) => api('/tutors/' + x.id, { method: 'PUT', body: tutorB(v) }), x)),
        btn('Excluir', 'red', async () => del('/tutors/' + x.id, 'este tutor')))))));
    q.oninput = draw; draw();
    return [card('Gerenciar tutores', el('div', { class: 'bar' }, q), el('div', { class: 'tw' }, el('table', {}, el('thead', {}, el('tr', {}, ['Nome', 'Telefone', 'E-mail', 'Pets', 'Ações'].map((h) => el('th', {}, h)))), body))),
      el('p', { class: 'mut' }, 'Um tutor só pode ser excluído depois que seus pets forem removidos.')];
  },
};
const NAV = [['home', '🏠', 'Início'], ['appts', '📅', 'Agendamentos'], ['cad', '👥', 'Tutores e Pets'], ['serv', '✂️', 'Serviços']];
const ADM = [['admAppts', '🛡️', 'Gerenciar agendamentos'], ['admTutors', '🛡️', 'Gerenciar tutores']];
const TITLE = Object.fromEntries([...NAV, ...ADM].map((n) => [n[0], n[2]]));

// ---------- telas ----------
function out() { S = null; sessionStorage.removeItem('s'); render(); }
function auth(mode = 'login') {
  const login = mode === 'login';
  $('#root').replaceChildren(el('div', { class: 'auth' },
    el('div', { class: 'hero' }, el('div', { class: 'big' }, '🐾'), el('h1', {}, 'PetShop: agenda sem confusão'),
      el('p', {}, 'Cadastre tutores e pets, organize os serviços e agende atendimentos sem horários conflitantes.'),
      el('ul', {}, ['Agenda única e atualizada', 'Catálogo de serviços com preço e duração', 'Controle de acesso por perfil'].map((x) => el('li', {}, x)))),
    el('div', { class: 'authbox' }, el('section', { class: 'card' }, el('h2', {}, login ? 'Entrar' : 'Criar conta'), el('p', { class: 'mut' }, login ? 'Acesse com seu e-mail e senha.' : 'O primeiro usuário cadastrado é o Admin.'),
      frm([login ? '' : fld('Nome', 'name', { required: '', minlength: 2 }), fld('E-mail', 'email', { type: 'email', required: '', autocomplete: 'username' }),
        fld('Senha', 'password', { type: 'password', required: '', autocomplete: login ? 'current-password' : 'new-password' }), login ? '' : el('p', { class: 'mut' }, 'Mínimo de 8 caracteres, com letra e número.')],
        login ? 'Entrar' : 'Cadastrar', async (v) => { const r = await api(login ? '/auth/login' : '/auth/register', { method: 'POST', body: login ? { email: v.email, password: v.password } : v });
          S = { token: r.token, name: r.name, role: r.role }; sessionStorage.setItem('s', JSON.stringify(S)); page = 'home'; render(); }),
      el('p', { class: 'mut', style: 'margin-top:16px' }, login ? 'Não tem conta? ' : 'Já tem conta? ', el('button', { class: 'link', type: 'button', onclick: () => auth(login ? 'register' : 'login') }, login ? 'Cadastre-se' : 'Entrar'))))));
}
async function render() {
  if (!S) return auth();
  if (page.startsWith('adm') && !admin()) page = 'home'; // área exclusiva do Admin
  const nav = (n) => el('button', { class: 'nv' + (n[0] === page ? ' on' : ''), onclick: () => { page = n[0]; render(); } }, n[1] + ' ', n[2]);
  const main = el('main', { class: 'main' }, el('div', { class: 'top' }, el('h1', {}, TITLE[page])), el('p', { class: 'mut' }, 'Carregando...'));
  $('#root').replaceChildren(el('div', { class: 'app' }, el('aside', { class: 'side' }, el('div', { class: 'brand' }, '🐾 PetShop'), NAV.map(nav),
    admin() ? [el('div', { class: 'grp' }, 'ÁREA DO ADMIN'), ADM.map(nav)] : '',
    el('div', { class: 'me' }, el('b', {}, S.name), el('span', { class: 'badge ' + S.role }, S.role === 'Admin' ? 'Administrador' : 'Atendente'), el('button', { class: 'btn ghost sm', onclick: out }, 'Sair'))), main));
  try { main.querySelector('.mut').replaceWith(...(await pages[page]())); } catch (e) { toast(e.message); }
}
render();
