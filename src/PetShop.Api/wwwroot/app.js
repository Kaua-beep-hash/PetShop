'use strict';

// Front-end do Pawfect Care (HTML + JavaScript puro, sem build). Fala com a API REST em /api usando o
// token JWT guardado em sessionStorage. Todo texto vindo da API entra na página como texto
// (nunca como HTML), o que evita XSS.
// ---------- utilidades ----------
const selectOne = (s) => document.querySelector(s);
const createElement = (t, p = {}, ...k) => {
  const e = document.createElement(t);
  for (const [a, v] of Object.entries(p))
    a === 'class'
      ? (e.className = v)
      : a.startsWith('on')
        ? e.addEventListener(a.slice(2), v)
        : e.setAttribute(a, v);
  for (const x of k.flat(Infinity)) e.append(x instanceof Node ? x : document.createTextNode(x ?? ''));
  return e;
};
let session = JSON.parse(sessionStorage.getItem('s') || 'null'),
  currentPage = 'home',
  toastTimer;
const isAdmin = () => session?.role === 'Admin';
const showToast = (m, ok) => {
  const t = selectOne('#toast');
  t.textContent = m;
  t.className = (ok ? 'ok' : 'err') + ' show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = ''), 3800);
};
const errorMessage = (d, s) =>
  d?.errors
    ? Object.values(d.errors).flat().join(' ')
    : d?.detail ||
      d?.title ||
      (s === 403
        ? 'Ação permitida somente ao Admin.'
        : s === 429
          ? 'Muitas tentativas. Aguarde um minuto.'
          : 'Erro inesperado (' + s + ').');
async function api(path, { method = 'GET', body } = {}) {
  const h = {};
  if (body) h['Content-Type'] = 'application/json';
  if (session) h.Authorization = 'Bearer ' + session.token;
  const r = await fetch('/api' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 204) return null;
  const d = await r.json().catch(() => null);
  if (!r.ok) {
    if (r.status === 401 && session) {
      logout();
      throw new Error('Sessão expirada. Entre novamente.');
    }
    throw new Error(errorMessage(d, r.status));
  }
  return d;
}
const runWithToast = async (f) => {
  try {
    await f();
  } catch (e) {
    showToast(e.message);
  }
};
const parseUtcDate = (i) => new Date(/Z$|[+-]\d\d:\d\d$/.test(i) ? i : i + 'Z');
const formatDateTime = (i) =>
  parseUtcDate(i).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const toLocalInputValue = (i) => {
  const d = parseUtcDate(i);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
const formatCurrency = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const SPECIES_LABELS = { Dog: 'Cachorro', Cat: 'Gato', Bird: 'Ave', Rodent: 'Roedor', Other: 'Outro' };
const STATUS_LABELS = { Scheduled: 'Agendado', Completed: 'Concluído', Cancelled: 'Cancelado' };
// ---------- componentes ----------
const buildField = (l, n, o = {}) => {
  const { opts, type = 'text', ...a } = o;
  const i = opts
    ? createElement(
        'select',
        { name: n, ...a },
        opts.map(([v, t]) => createElement('option', { value: v }, t)),
      )
    : createElement('input', { name: n, type, ...a });
  return createElement('label', { class: 'f' }, createElement('span', {}, l), i);
};
const buildForm = (fields, label, fn, init = {}) => {
  const f = createElement(
    'form',
    {
      class: 'grid',
      onsubmit: (e) => {
        e.preventDefault();
        runWithToast(() => fn(Object.fromEntries(new FormData(e.target))));
      },
    },
    fields,
    createElement('button', { class: 'btn', type: 'submit' }, label),
  );
  for (const [k, v] of Object.entries(init)) if (f.elements[k]) f.elements[k].value = v ?? '';
  return f;
};
const buildTable = (h, r) =>
  createElement(
    'div',
    { class: 'tw' },
    createElement(
      'table',
      {},
      createElement(
        'thead',
        {},
        createElement(
          'tr',
          {},
          h.map((x) => createElement('th', {}, x)),
        ),
      ),
      createElement(
        'tbody',
        {},
        r.length
          ? r
          : createElement(
              'tr',
              {},
              createElement('td', { colspan: h.length, class: 'mut' }, 'Nenhum registro.'),
            ),
      ),
    ),
  );
const buildCard = (t, ...k) =>
  createElement('section', { class: 'card' }, t ? createElement('h2', {}, t) : '', k);
const buildButton = (t, c, f) =>
  createElement('button', { class: 'btn sm ' + c, type: 'button', onclick: () => runWithToast(f) }, t);
const statusBadge = (s) => createElement('span', { class: 'badge ' + s }, STATUS_LABELS[s] || s);
const statTile = (i, n, l) =>
  createElement(
    'div',
    { class: 'stat' },
    createElement('i', {}, i),
    createElement('div', {}, createElement('b', {}, n), createElement('span', {}, l)),
  );
const confirmDelete = (path, what) =>
  confirm('Excluir ' + what + '?') &&
  runWithToast(async () => {
    await api(path, { method: 'DELETE' });
    showToast('Registro excluído.', 1);
    render();
  });
const openModal = (title, fields, label, fn, init) => {
  const d = selectOne('#dlg');
  d.replaceChildren(
    createElement('h2', {}, title),
    buildForm(
      fields,
      label,
      async (v) => {
        await fn(v);
        d.close();
        showToast('Salvo com sucesso.', 1);
        render();
      },
      init,
    ),
    createElement('button', { class: 'btn ghost', type: 'button', onclick: () => d.close() }, 'Cancelar'),
  );
  d.showModal();
};
const petOptions = (p) => p.map((x) => [x.id, x.name + ' (' + (x.tutorName || '') + ')']);
const serviceOptions = (s) =>
  s.filter((x) => x.active).map((x) => [x.id, x.name + ' · ' + x.durationMinutes + ' min']);
const appointmentFields = (p, s) => [
  buildField('Pet', 'petId', { opts: petOptions(p), required: '' }),
  buildField('Serviço', 'serviceItemId', { opts: serviceOptions(s), required: '' }),
  buildField('Data e hora', 'when', { type: 'datetime-local', required: '' }),
  buildField('Observações', 'notes', { maxlength: 500 }),
];
const appointmentBody = (v) => ({
  petId: v.petId,
  serviceItemId: v.serviceItemId,
  scheduledAtUtc: new Date(v.when).toISOString(),
  notes: v.notes || null,
});
const tutorFields = () => [
  buildField('Nome', 'name', { required: '' }),
  buildField('Telefone', 'phone', { required: '', minlength: 8 }),
  buildField('E-mail (opcional)', 'email', { type: 'email' }),
];
const tutorBody = (v) => ({ name: v.name, phone: v.phone, email: v.email || null });
const today = () => new Date().toISOString().slice(0, 10);
const petFields = (tutors) => [
  buildField('Nome', 'name', { required: '', maxlength: 100 }),
  buildField('Espécie', 'species', { opts: Object.entries(SPECIES_LABELS) }),
  buildField('Raça (opcional)', 'breed', { maxlength: 80 }),
  buildField('Nascimento (opcional)', 'birthDate', { type: 'date', max: today() }),
  buildField('Tutor', 'tutorId', { opts: tutors.map((x) => [x.id, x.name]), required: '' }),
];
const petBody = (v) => ({
  name: v.name,
  species: v.species,
  breed: v.breed || null,
  birthDate: v.birthDate || null,
  tutorId: v.tutorId,
});
const serviceFields = () => [
  buildField('Nome', 'name', { required: '', minlength: 2, maxlength: 100 }),
  buildField('Descrição', 'description', { maxlength: 300 }),
  buildField('Preço (R$)', 'price', { type: 'number', step: '0.01', min: '0.01', required: '' }),
  buildField('Duração (min)', 'dur', { type: 'number', min: 5, max: 480, required: '' }),
  buildField('Situação', 'active', {
    opts: [
      ['true', 'Ativo'],
      ['false', 'Inativo'],
    ],
  }),
];
const serviceBody = (v) => ({
  name: v.name,
  description: v.description || null,
  price: +v.price,
  durationMinutes: +v.dur,
  active: v.active === 'true',
});
const appointmentActions = (a) =>
  a.status === 'Scheduled'
    ? [
        parseUtcDate(a.scheduledAtUtc) <= new Date()
          ? buildButton('Concluir', '', async () => {
              await api('/appointments/' + a.id + '/complete', { method: 'POST' });
              showToast('Atendimento concluído.', 1);
              render();
            })
          : '',
        buildButton('Cancelar', 'amber', async () => {
          await api('/appointments/' + a.id + '/cancel', { method: 'POST' });
          showToast('Atendimento cancelado.', 1);
          render();
        }),
      ]
    : [];
// ---------- páginas ----------
const pages = {
  async home() {
    const [a, t, p, s] = await Promise.all([
      api('/appointments'),
      api('/tutors'),
      api('/pets'),
      api('/services'),
    ]);
    const up = a
      .filter((x) => x.status === 'Scheduled' && parseUtcDate(x.scheduledAtUtc) > new Date())
      .slice(0, 6);
    return [
      createElement(
        'div',
        { class: 'welcome' },
        createElement('h2', {}, 'Olá, ' + session.name + '! 👋'),
        createElement(
          'p',
          {},
          isAdmin()
            ? 'Você tem acesso à Área do Admin para gerenciar agendamentos e tutores.'
            : 'Cadastre tutores e pets e organize a agenda do dia.',
        ),
      ),
      createElement(
        'div',
        { class: 'stats' },
        statTile('📅', a.filter((x) => x.status === 'Scheduled').length, 'Agendamentos ativos'),
        statTile('👥', t.length, 'Tutores'),
        statTile('🐶', p.length, 'Pets'),
        statTile('✂️', s.filter((x) => x.active).length, 'Serviços ativos'),
      ),
      buildCard(
        'Próximos atendimentos',
        buildTable(
          ['Quando', 'Pet', 'Serviço'],
          up.map((x) =>
            createElement(
              'tr',
              {},
              createElement('td', {}, formatDateTime(x.scheduledAtUtc)),
              createElement('td', {}, x.petName),
              createElement('td', {}, x.serviceName),
            ),
          ),
        ),
      ),
    ];
  },
  async appointments() {
    const [a, p, s] = await Promise.all([api('/appointments'), api('/pets'), api('/services')]);
    return [
      buildCard(
        'Novo agendamento',
        p.length && serviceOptions(s).length
          ? buildForm(appointmentFields(p, s), 'Agendar', async (v) => {
              await api('/appointments', { method: 'POST', body: appointmentBody(v) });
              showToast('Agendamento criado.', 1);
              render();
            })
          : createElement('p', { class: 'mut' }, 'Cadastre um pet e mantenha ao menos um serviço ativo.'),
      ),
      buildCard(
        'Agenda',
        buildTable(
          ['Quando', 'Pet', 'Serviço', 'Status', ''],
          a.map((x) =>
            createElement(
              'tr',
              {},
              createElement('td', {}, formatDateTime(x.scheduledAtUtc)),
              createElement('td', {}, x.petName),
              createElement('td', {}, x.serviceName),
              createElement('td', {}, statusBadge(x.status)),
              createElement('td', {}, createElement('div', { class: 'row' }, appointmentActions(x))),
            ),
          ),
        ),
      ),
    ];
  },
  async tutorsAndPets() {
    const [t, p] = await Promise.all([api('/tutors'), api('/pets')]);
    const petActs = (x) =>
      createElement(
        'div',
        { class: 'row' },
        buildButton('Editar', 'ghost', async () =>
          openModal(
            'Editar pet',
            petFields(t),
            'Salvar',
            (v) => api('/pets/' + x.id, { method: 'PUT', body: petBody(v) }),
            x,
          ),
        ),
        isAdmin()
          ? buildButton('Excluir', 'red', async () => confirmDelete('/pets/' + x.id, 'este pet'))
          : '',
      );
    return [
      buildCard(
        'Novo tutor',
        buildForm(tutorFields(), 'Cadastrar tutor', async (v) => {
          await api('/tutors', { method: 'POST', body: tutorBody(v) });
          showToast('Tutor cadastrado.', 1);
          render();
        }),
      ),
      buildCard(
        'Novo pet',
        t.length
          ? buildForm(petFields(t), 'Cadastrar pet', async (v) => {
              await api('/pets', { method: 'POST', body: petBody(v) });
              showToast('Pet cadastrado.', 1);
              render();
            })
          : createElement('p', { class: 'mut' }, 'Cadastre um tutor primeiro.'),
      ),
      buildCard(
        'Pets cadastrados',
        buildTable(
          ['Pet', 'Espécie', 'Raça', 'Tutor', ''],
          p.map((x) =>
            createElement(
              'tr',
              {},
              createElement('td', {}, x.name),
              createElement('td', {}, SPECIES_LABELS[x.species] || x.species),
              createElement('td', {}, x.breed || '-'),
              createElement('td', {}, x.tutorName || '-'),
              createElement('td', {}, petActs(x)),
            ),
          ),
        ),
      ),
    ];
  },
  async services() {
    const s = await api('/services');
    const svcActs = (x) =>
      createElement(
        'div',
        { class: 'row' },
        isAdmin()
          ? buildButton('Editar', 'ghost', async () =>
              openModal(
                'Editar serviço',
                serviceFields(),
                'Salvar',
                (v) => api('/services/' + x.id, { method: 'PUT', body: serviceBody(v) }),
                {
                  name: x.name,
                  description: x.description,
                  price: x.price,
                  dur: x.durationMinutes,
                  active: String(x.active),
                },
              ),
            )
          : '',
        isAdmin()
          ? buildButton(x.active ? 'Desativar' : 'Ativar', 'amber', async () => {
              await api('/services/' + x.id, {
                method: 'PUT',
                body: { ...x, durationMinutes: x.durationMinutes, active: !x.active },
              });
              showToast(x.active ? 'Serviço desativado.' : 'Serviço ativado.', 1);
              render();
            })
          : '',
        isAdmin()
          ? buildButton('Excluir', 'red', async () => confirmDelete('/services/' + x.id, 'este serviço'))
          : '',
      );
    return [
      isAdmin()
        ? buildCard(
            'Novo serviço',
            buildForm(serviceFields(), 'Adicionar', async (v) => {
              await api('/services', { method: 'POST', body: serviceBody(v) });
              showToast('Serviço cadastrado.', 1);
              render();
            }),
          )
        : '',
      buildCard(
        'Catálogo de serviços',
        createElement(
          'div',
          { class: 'svcs' },
          s.map((x) =>
            createElement(
              'div',
              { class: 'svc' },
              createElement('b', {}, x.name),
              createElement('span', { class: 'mut' }, x.description || 'Sem descrição'),
              createElement('span', { class: 'pr' }, formatCurrency(x.price)),
              createElement(
                'span',
                { class: 'mut' },
                '⏱ ' + x.durationMinutes + ' min · ' + (x.active ? 'Ativo' : 'Inativo'),
              ),
              svcActs(x),
            ),
          ),
        ),
      ),
    ];
  },
  // ---------- área do admin ----------
  async adminAppointments() {
    const [a, p, s] = await Promise.all([api('/appointments'), api('/pets'), api('/services')]);
    const q = createElement('input', { placeholder: '🔍 Buscar por pet ou serviço' }),
      f = createElement(
        'select',
        {},
        [['', 'Todos os status'], ...Object.entries(STATUS_LABELS)].map(([v, t]) =>
          createElement('option', { value: v }, t),
        ),
      );
    const body = createElement('tbody'),
      draw = () =>
        body.replaceChildren(
          ...a
            .filter(
              (x) =>
                (!f.value || x.status === f.value) &&
                (x.petName + ' ' + x.serviceName).toLowerCase().includes(q.value.toLowerCase()),
            )
            .map((x) =>
              createElement(
                'tr',
                {},
                createElement('td', {}, formatDateTime(x.scheduledAtUtc)),
                createElement('td', {}, x.petName),
                createElement('td', {}, x.serviceName),
                createElement('td', {}, statusBadge(x.status)),
                createElement(
                  'td',
                  {},
                  createElement(
                    'div',
                    { class: 'row' },
                    x.status === 'Scheduled'
                      ? buildButton('Editar', 'ghost', async () =>
                          openModal(
                            'Editar agendamento',
                            appointmentFields(p, s),
                            'Salvar',
                            (v) => api('/appointments/' + x.id, { method: 'PUT', body: appointmentBody(v) }),
                            {
                              petId: x.petId,
                              serviceItemId: x.serviceItemId,
                              when: toLocalInputValue(x.scheduledAtUtc),
                              notes: x.notes,
                            },
                          ),
                        )
                      : '',
                    appointmentActions(x),
                    buildButton('Excluir', 'red', async () =>
                      confirmDelete('/appointments/' + x.id, 'este agendamento'),
                    ),
                  ),
                ),
              ),
            ),
        );
    q.oninput = f.onchange = draw;
    draw();
    return [
      buildCard(
        'Gerenciar agendamentos',
        createElement('div', { class: 'bar' }, q, f),
        createElement(
          'div',
          { class: 'tw' },
          createElement(
            'table',
            {},
            createElement(
              'thead',
              {},
              createElement(
                'tr',
                {},
                ['Quando', 'Pet', 'Serviço', 'Status', 'Ações'].map((h) => createElement('th', {}, h)),
              ),
            ),
            body,
          ),
        ),
      ),
      createElement(
        'p',
        { class: 'mut' },
        'Apenas agendamentos com status Agendado podem ser editados, cancelados ou concluídos.',
      ),
    ];
  },
  async adminTutors() {
    const [t, p] = await Promise.all([api('/tutors'), api('/pets')]);
    const q = createElement('input', { placeholder: '🔍 Buscar por nome, telefone ou e-mail' }),
      body = createElement('tbody');
    const draw = () =>
      body.replaceChildren(
        ...t
          .filter((x) => (x.name + x.phone + (x.email || '')).toLowerCase().includes(q.value.toLowerCase()))
          .map((x) =>
            createElement(
              'tr',
              {},
              createElement('td', {}, x.name),
              createElement('td', {}, x.phone),
              createElement('td', {}, x.email || '-'),
              createElement('td', {}, String(p.filter((y) => y.tutorId === x.id).length)),
              createElement(
                'td',
                {},
                createElement(
                  'div',
                  { class: 'row' },
                  buildButton('Editar', 'ghost', async () =>
                    openModal(
                      'Editar tutor',
                      tutorFields(),
                      'Salvar',
                      (v) => api('/tutors/' + x.id, { method: 'PUT', body: tutorBody(v) }),
                      x,
                    ),
                  ),
                  buildButton('Excluir', 'red', async () => confirmDelete('/tutors/' + x.id, 'este tutor')),
                ),
              ),
            ),
          ),
      );
    q.oninput = draw;
    draw();
    return [
      buildCard(
        'Gerenciar tutores',
        createElement('div', { class: 'bar' }, q),
        createElement(
          'div',
          { class: 'tw' },
          createElement(
            'table',
            {},
            createElement(
              'thead',
              {},
              createElement(
                'tr',
                {},
                ['Nome', 'Telefone', 'E-mail', 'Pets', 'Ações'].map((h) => createElement('th', {}, h)),
              ),
            ),
            body,
          ),
        ),
      ),
      createElement(
        'p',
        { class: 'mut' },
        'Um tutor só pode ser excluído depois que seus pets forem removidos.',
      ),
    ];
  },
  async adminUsers() {
    return [
      buildCard(
        'Novo atendente',
        buildForm(
          [
            buildField('Nome', 'name', { required: '', minlength: 2, maxlength: 100 }),
            buildField('E-mail', 'email', { type: 'email', required: '', autocomplete: 'off' }),
            buildField('Senha provisória', 'password', {
              type: 'password',
              required: '',
              autocomplete: 'new-password',
            }),
            createElement('p', { class: 'mut' }, 'Mínimo de 8 caracteres, com letra e número.'),
          ],
          'Criar atendente',
          async (v) => {
            await api('/auth/register', { method: 'POST', body: v });
            showToast('Atendente criado. Ele já pode entrar com este e-mail e senha.', 1);
            render();
          },
        ),
      ),
      createElement(
        'p',
        { class: 'mut' },
        'Somente o Admin cria usuários. Quem é criado aqui tem o perfil Atendente: não exclui registros nem altera o catálogo de serviços.',
      ),
    ];
  },
};
const NAV_ITEMS = [
  ['home', '🏠', 'Início'],
  ['appointments', '📅', 'Agendamentos'],
  ['tutorsAndPets', '👥', 'Tutores e Pets'],
  ['services', '✂️', 'Serviços'],
];
const ADMIN_NAV_ITEMS = [
  ['adminAppointments', '🛡️', 'Gerenciar agendamentos'],
  ['adminTutors', '🛡️', 'Gerenciar tutores'],
  ['adminUsers', '🛡️', 'Criar atendentes'],
];
const PAGE_TITLES = Object.fromEntries([...NAV_ITEMS, ...ADMIN_NAV_ITEMS].map((n) => [n[0], n[2]]));
// ---------- telas ----------
function logout() {
  session = null;
  sessionStorage.removeItem('s');
  render();
}
async function showAuthScreen(mode = 'login') {
  const login = mode === 'login';
  // O cadastro público só existe para criar o primeiro Admin; depois disso, quem cria usuários é o Admin.
  const { registrationOpen } = await api('/auth/status').catch(() => ({ registrationOpen: false }));
  if (!registrationOpen && !login) return showAuthScreen('login');
  selectOne('#root').replaceChildren(
    createElement(
      'div',
      { class: 'auth' },
      createElement(
        'div',
        { class: 'hero' },
        createElement('div', { class: 'big' }, '🐾'),
        createElement('h1', {}, 'Pawfect Care: agenda sem confusão'),
        createElement(
          'p',
          {},
          'Cadastre tutores e pets, organize os serviços e agende atendimentos sem horários conflitantes.',
        ),
        createElement(
          'ul',
          {},
          [
            'Agenda única e atualizada',
            'Catálogo de serviços com preço e duração',
            'Controle de acesso por perfil',
          ].map((x) => createElement('li', {}, x)),
        ),
      ),
      createElement(
        'div',
        { class: 'authbox' },
        createElement(
          'section',
          { class: 'card' },
          createElement('h2', {}, login ? 'Entrar' : 'Criar conta'),
          createElement(
            'p',
            { class: 'mut' },
            login
              ? registrationOpen
                ? 'Acesse com seu e-mail e senha.'
                : 'Acesse com seu e-mail e senha. Novos usuários são criados pelo Admin.'
              : 'Nenhum usuário existe ainda: quem se cadastrar agora será o Admin.',
          ),
          buildForm(
            [
              login ? '' : buildField('Nome', 'name', { required: '', minlength: 2 }),
              buildField('E-mail', 'email', { type: 'email', required: '', autocomplete: 'username' }),
              buildField('Senha', 'password', {
                type: 'password',
                required: '',
                autocomplete: login ? 'current-password' : 'new-password',
              }),
              login
                ? ''
                : createElement('p', { class: 'mut' }, 'Mínimo de 8 caracteres, com letra e número.'),
            ],
            login ? 'Entrar' : 'Cadastrar',
            async (v) => {
              const r = await api(login ? '/auth/login' : '/auth/register', {
                method: 'POST',
                body: login ? { email: v.email, password: v.password } : v,
              });
              session = { token: r.token, name: r.name, role: r.role };
              sessionStorage.setItem('s', JSON.stringify(session));
              currentPage = 'home';
              render();
            },
          ),
          registrationOpen
            ? createElement(
                'p',
                { class: 'mut', style: 'margin-top:16px' },
                login ? 'Não tem conta? ' : 'Já tem conta? ',
                createElement(
                  'button',
                  {
                    class: 'link',
                    type: 'button',
                    onclick: () => showAuthScreen(login ? 'register' : 'login'),
                  },
                  login ? 'Cadastre-se' : 'Entrar',
                ),
              )
            : '',
        ),
      ),
    ),
  );
}
async function render() {
  if (!session) return showAuthScreen();
  if (currentPage.startsWith('admin') && !isAdmin()) currentPage = 'home';
  const nav = (n) =>
    createElement(
      'button',
      {
        class: 'nv' + (n[0] === currentPage ? ' on' : ''),
        onclick: () => {
          currentPage = n[0];
          render();
        },
      },
      n[1] + ' ',
      n[2],
    );
  const main = createElement(
    'main',
    { class: 'main' },
    createElement('div', { class: 'top' }, createElement('h1', {}, PAGE_TITLES[currentPage])),
    createElement('p', { class: 'mut' }, 'Carregando...'),
  );
  selectOne('#root').replaceChildren(
    createElement(
      'div',
      { class: 'app' },
      createElement(
        'aside',
        { class: 'side' },
        createElement('div', { class: 'brand' }, '🐾 Pawfect Care'),
        NAV_ITEMS.map(nav),
        isAdmin() ? [createElement('div', { class: 'grp' }, 'ÁREA DO ADMIN'), ADMIN_NAV_ITEMS.map(nav)] : '',
        createElement(
          'div',
          { class: 'me' },
          createElement('b', {}, session.name),
          createElement(
            'span',
            { class: 'badge ' + session.role },
            session.role === 'Admin' ? 'Administrador' : 'Atendente',
          ),
          createElement('button', { class: 'btn ghost sm', onclick: logout }, 'Sair'),
        ),
      ),
      main,
    ),
  );
  try {
    main.querySelector('.mut').replaceWith(...(await pages[currentPage]()));
  } catch (e) {
    showToast(e.message);
  }
}
render();
