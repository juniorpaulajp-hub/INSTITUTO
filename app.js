// ─── STATE ───────────────────────────────────────────────────────────────────

const state = {
  projetos: [],
  registros: [],
  insights: [],
};

function salvarState() {
  localStorage.setItem('instituto_projetos',  JSON.stringify(state.projetos));
  localStorage.setItem('instituto_registros', JSON.stringify(state.registros));
  localStorage.setItem('instituto_insights',  JSON.stringify(state.insights));
}

function carregarState() {
  state.projetos  = JSON.parse(localStorage.getItem('instituto_projetos')  || '[]');
  state.registros = JSON.parse(localStorage.getItem('instituto_registros') || '[]');
  state.insights  = JSON.parse(localStorage.getItem('instituto_insights')  || '[]');
}

// ─── NAVEGAÇÃO ────────────────────────────────────────────────────────────────

const NAV_SECTIONS = ['visao-geral', 'projetos', 'registro', 'insights'];

function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  const el = document.getElementById(id);
  if (el) el.classList.add('active');

  const idx = NAV_SECTIONS.indexOf(id);
  if (idx !== -1) document.querySelectorAll('.nav-btn')[idx].classList.add('active');

  if (id === 'projetos')  renderProjetos();
  if (id === 'registro')  atualizarSelectProjetos();
  if (id === 'insights')  renderInsights();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── STATS ────────────────────────────────────────────────────────────────────

function atualizarStats() {
  document.getElementById('total-projetos').textContent = state.projetos.length;
  document.getElementById('total-entregas').textContent = state.registros.length;
  document.getElementById('total-insights').textContent = state.insights.length;
}

// ─── PROJETOS ────────────────────────────────────────────────────────────────

function renderProjetos() {
  const el = document.getElementById('lista-projetos');
  if (!el) return;

  if (!state.projetos.length) {
    el.innerHTML = `
      <div class="empty-state">
        <span class="icon">📁</span>
        <p>Nenhum projeto ainda.<br>Crie o primeiro no botão abaixo.</p>
      </div>`;
    return;
  }

  el.innerHTML = state.projetos.map(p => {
    const regs = state.registros.filter(r => r.projId === p.id).length;
    const tagMap = {
      'em-andamento': ['tag-em-andamento', 'Em andamento'],
      'concluido':    ['tag-concluido',    'Concluído'],
      'planejado':    ['tag-planejado',    'Planejado'],
    };
    const [tagClass, tagLabel] = tagMap[p.status] || tagMap['planejado'];

    return `
      <div class="projeto-item" onclick="verProjeto(${p.id})">
        <div>
          <div class="projeto-nome">${escapeHtml(p.nome)}</div>
          <div class="projeto-meta">${regs} registro${regs !== 1 ? 's' : ''} · ${p.data}</div>
        </div>
        <span class="tag ${tagClass}">${tagLabel}</span>
      </div>`;
  }).join('');
}

function verProjeto(id) {
  const proj = state.projetos.find(p => p.id === id);
  if (!proj) return;

  const regs = state.registros.filter(r => r.projId === id);

  const registrosHtml = regs.length
    ? regs.map(r => `
        <div class="registro-card">
          <div class="registro-data">${r.data}</div>
          ${r.entrega ? `
            <div class="registro-bloco">
              <div class="registro-campo">O que foi feito</div>
              <div class="registro-valor">${escapeHtml(r.entrega)}</div>
            </div>` : ''}
          ${r.decisao ? `
            <div class="registro-bloco">
              <div class="registro-campo">Por quê</div>
              <div class="registro-valor">${escapeHtml(r.decisao)}</div>
            </div>` : ''}
          ${r.resultado ? `
            <div class="registro-bloco">
              <div class="registro-campo">Resultado</div>
              <div class="registro-valor">${escapeHtml(r.resultado)}</div>
            </div>` : ''}
        </div>`).join('')
    : '<p style="font-size:13px;color:#8a8078;">Nenhum registro ainda neste projeto.</p>';

  document.getElementById('detalhe-conteudo').innerHTML = `
    <h2 class="section-title">${escapeHtml(proj.nome)}</h2>
    <p class="section-desc">Projeto criado em ${proj.data}</p>

    ${proj.antes ? `
      <div class="card detalhe-section">
        <div class="card-label">Situação anterior</div>
        <p class="detalhe-texto">${escapeHtml(proj.antes)}</p>
      </div>` : ''}

    ${proj.papel ? `
      <div class="card detalhe-section">
        <div class="card-label">Seu papel</div>
        <p class="detalhe-texto">${escapeHtml(proj.papel)}</p>
      </div>` : ''}

    <hr class="divider">
    <div class="card-label" style="margin-bottom:.75rem;">Registros (${regs.length})</div>
    ${registrosHtml}

    <button class="btn-primary mt" id="btn-add-registro-detalhe">+ Adicionar registro</button>
  `;

  document.getElementById('btn-add-registro-detalhe').addEventListener('click', () => {
    atualizarSelectProjetos(id);
    showSection('registro');
  });

  showSection('detalhe-projeto');
}

function salvarProjeto() {
  const nome = document.getElementById('proj-nome').value.trim();
  if (!nome) { alert('Dê um nome ao projeto.'); return; }

  const proj = {
    id:     Date.now(),
    nome,
    antes:  document.getElementById('proj-antes').value.trim(),
    papel:  document.getElementById('proj-papel').value.trim(),
    status: document.getElementById('proj-status').value,
    data:   hoje(),
  };

  state.projetos.push(proj);
  salvarState();
  atualizarStats();

  document.getElementById('proj-nome').value  = '';
  document.getElementById('proj-antes').value = '';
  document.getElementById('proj-papel').value = '';

  showSection('projetos');
}

// ─── REGISTROS ───────────────────────────────────────────────────────────────

function atualizarSelectProjetos(preselect) {
  const sel = document.getElementById('reg-projeto');
  sel.innerHTML = '<option value="">— Selecione um projeto —</option>';
  state.projetos.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.nome;
    if (preselect && p.id === preselect) opt.selected = true;
    sel.appendChild(opt);
  });
}

function salvarRegistro() {
  const projId  = document.getElementById('reg-projeto').value;
  const entrega = document.getElementById('reg-entrega').value.trim();

  if (!projId)  { alert('Selecione um projeto.'); return; }
  if (!entrega) { alert('Descreva o que foi entregue ou decidido.'); return; }

  const reg = {
    id:       Date.now(),
    projId:   parseInt(projId),
    entrega,
    decisao:  document.getElementById('reg-decisao').value.trim(),
    resultado: document.getElementById('reg-resultado').value.trim(),
    data:     hoje(),
  };

  state.registros.push(reg);
  salvarState();
  atualizarStats();

  document.getElementById('reg-entrega').value   = '';
  document.getElementById('reg-decisao').value   = '';
  document.getElementById('reg-resultado').value = '';

  showSection('projetos');
}

// ─── INSIGHTS ────────────────────────────────────────────────────────────────

function salvarInsight() {
  const texto = document.getElementById('insight-texto').value.trim();
  if (!texto) return;

  state.insights.push({ id: Date.now(), texto, data: hoje() });
  salvarState();
  atualizarStats();

  document.getElementById('insight-texto').value = '';
  renderInsights();
}

function renderInsights() {
  const el = document.getElementById('lista-insights');
  if (!el) return;

  if (!state.insights.length) {
    el.innerHTML = `
      <div class="empty-state">
        <span class="icon">💡</span>
        <p>Seus insights vão aparecer aqui.<br>Comece com o que está na cabeça agora.</p>
      </div>`;
    return;
  }

  el.innerHTML = [...state.insights].reverse().map(i => `
    <div class="insight-item">
      <p class="insight-text">"${escapeHtml(i.texto)}"</p>
      <p class="insight-date">${i.data}</p>
    </div>
  `).join('');
}

// ─── UTILS ───────────────────────────────────────────────────────────────────

function hoje() {
  return new Date().toLocaleDateString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── EVENTS ──────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  carregarState();
  atualizarStats();
  renderInsights();

  // Nav buttons
  document.querySelectorAll('.nav-btn').forEach((btn, i) => {
    btn.addEventListener('click', () => showSection(NAV_SECTIONS[i]));
  });

  // Botões de ação
  document.getElementById('btn-novo-projeto').addEventListener('click', () => showSection('novo-projeto'));
  document.getElementById('btn-salvar-projeto').addEventListener('click', salvarProjeto);
  document.getElementById('btn-salvar-registro').addEventListener('click', salvarRegistro);
  document.getElementById('btn-salvar-insight').addEventListener('click', salvarInsight);
  document.getElementById('btn-voltar-projetos').addEventListener('click', () => showSection('projetos'));

  // Enter no insight
  document.getElementById('insight-texto').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.ctrlKey) salvarInsight();
  });
});
