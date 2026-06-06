const API = "http://localhost:5000/api";
let tablaActual = null;
let paginaActual = 1;
const LIMIT = 50;

// ── NAVEGACIÓN PRINCIPAL ──
function mostrarSeccion(id) {
  document.querySelectorAll('.seccion').forEach(s => {
    s.style.display = 'none';
  });

  const seccion = document.getElementById('sec-' + id);

  if (seccion) {
    seccion.style.display = 'flex';
    seccion.style.flexDirection = 'column';
    seccion.style.height = '100%';
  }

  document.querySelectorAll('.nav-item').forEach(n => {
    n.classList.remove('active');
  });

  document.getElementById('tablas-nav').style.display =
    id === 'datos' ? 'block' : 'none';
}

// ── TABLAS ──
async function cargarTablas() {
  try {
    const res = await fetch(`${API}/tables`);
    const tablas = await res.json();
    const ul = document.getElementById("tabla-lista");
    ul.innerHTML = "";
    tablas.forEach(nombre => {
      const li = document.createElement("li");
      li.textContent = nombre;
      li.onclick = () => seleccionarTabla(nombre);
      ul.appendChild(li);
    });
  } catch (e) {
    console.warn("No se pudo conectar al backend:", e.message);
  }
}

async function seleccionarTabla(nombre) {
  tablaActual = nombre;
  paginaActual = 1;
  document.querySelectorAll("#tabla-lista li").forEach(li => {
    li.classList.toggle("activo", li.textContent === nombre);
  });
  document.getElementById("titulo-tabla").textContent = nombre;
  document.getElementById("panel-sql").classList.add("hidden");
  await cargarDatos();
}

async function cargarDatos() {
  const res = await fetch(`${API}/table/${tablaActual}?page=${paginaActual}&limit=${LIMIT}`);
  const json = await res.json();
  if (json.error) { mostrarError(json.error); return; }
  renderTabla(json.data);
  const total = json.total;
  const totalPags = Math.ceil(total / LIMIT);
  document.getElementById("stats").classList.remove("hidden");
  document.getElementById("stat-total").textContent = `${Number(total).toLocaleString()} registros`;
  document.getElementById("stat-pagina").textContent = `Página ${paginaActual} de ${totalPags}`;
  document.getElementById("btn-prev").disabled = paginaActual <= 1;
  document.getElementById("btn-next").disabled = paginaActual >= totalPags;
}

function renderTabla(datos) {
  const head = document.getElementById("tabla-head");
  const body = document.getElementById("tabla-body");
  const empty = document.getElementById("empty");
  if (!datos || datos.length === 0) {
    head.innerHTML = ""; body.innerHTML = "";
    empty.classList.remove("hidden"); return;
  }
  empty.classList.add("hidden");
  const cols = Object.keys(datos[0]);
  head.innerHTML = `<tr>${cols.map(c => `<th title="${c}">${c}</th>`).join("")}</tr>`;
  body.innerHTML = datos.map(row =>
    `<tr>${cols.map(c => `<td title="${row[c] ?? ""}">${row[c] ?? '<span style="color:#5a576e">null</span>'}</td>`).join("")}</tr>`
  ).join("");
}

function cambiarPagina(delta) { paginaActual += delta; cargarDatos(); }

function mostrarSQL() {
  document.getElementById("panel-sql").classList.toggle("hidden");
}

async function ejecutarSQL() {
  const sql = document.getElementById("sql-input").value.trim();
  if (!sql) return;
  try {
    const res = await fetch(`${API}/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sql })
    });
    const json = await res.json();
    if (json.error) { mostrarError(json.error); return; }
    document.getElementById("titulo-tabla").textContent = "Resultado SQL";
    document.getElementById("stats").classList.add("hidden");
    tablaActual = null;
    renderTabla(json.result);
  } catch (e) { mostrarError(e.message); }
}

function mostrarError(msg) {
  document.getElementById("empty").classList.add("hidden");
  document.getElementById("tabla-body").innerHTML =
    `<tr><td colspan="99" style="color:#f87171;padding:20px;font-family:var(--mono)">${msg}</td></tr>`;
}

// ── CARDS EDUCATIVAS ──
function toggleCard(header) {
  const card = header.closest('.edu-card');
  card.classList.toggle('collapsed');
}

// ── CRUD TABS ──
function mostrarCrud(id) {
  document.querySelectorAll('.crud-panel').forEach(panel => {
    panel.style.display = 'none';
  });

  const activo = document.getElementById('crud-' + id);

  if (activo) {
    activo.style.display = 'flex';
    activo.style.flexDirection = 'column';
    activo.style.overflowY = 'auto';
  }

  document.querySelectorAll('.crud-tab').forEach(tab => {
    tab.classList.remove('active');
  });
}

// ── MODAL CRUD ──
const crudConfig = {
  admin: {
    nombre: 'Unidad Administrativa',
    campos: [
      { id: 'nombre', label: 'Nombre', type: 'text', placeholder: 'Ej: Bogotá D.C.' },
      { id: 'tipo', label: 'Tipo', type: 'select', opciones: ['departamento','municipio','corregimiento','vereda','localidad'] },
      { id: 'codigo', label: 'Código DANE', type: 'text', placeholder: 'Ej: 11001' },
      { id: 'id_padre', label: 'ID Unidad Padre', type: 'text', placeholder: 'Dejar vacío si es raíz' },
    ]
  },
  espacial: {
    nombre: 'Unidad Espacial',
    campos: [
      { id: 'numero_predial', label: 'Número Predial', type: 'text', placeholder: 'Ej: 01-001-0001-0000-000' },
      { id: 'area', label: 'Área (m²)', type: 'number', placeholder: '500.00' },
      { id: 'tipo', label: 'Tipo', type: 'select', opciones: ['urbano','rural','expansión'] },
      { id: 'geom', label: 'Geometría WKT', type: 'textarea', placeholder: 'POLYGON((lon lat, ...))' },
    ]
  },
  interesados: {
    nombre: 'Interesado',
    campos: [
      { id: 'tipo_interesado', label: 'Tipo', type: 'select', opciones: ['natural','juridico'] },
      { id: 'tipo_documento', label: 'Tipo Documento', type: 'select', opciones: ['CC','NIT','CE','PA','TI'] },
      { id: 'numero_documento', label: 'Número Documento', type: 'text', placeholder: 'Ej: 12345678' },
      { id: 'primer_nombre', label: 'Primer Nombre / Razón Social', type: 'text', placeholder: '' },
      { id: 'primer_apellido', label: 'Primer Apellido', type: 'text', placeholder: '' },
    ]
  },
  topografia: {
    nombre: 'Punto Topográfico',
    campos: [
      { id: 'nombre', label: 'Nombre del Punto', type: 'text', placeholder: 'Ej: PT-001' },
      { id: 'coordenada_x', label: 'Coordenada X (Este)', type: 'number', placeholder: '1004523.45' },
      { id: 'coordenada_y', label: 'Coordenada Y (Norte)', type: 'number', placeholder: '993412.78' },
      { id: 'altitud', label: 'Altitud (msnm)', type: 'number', placeholder: '2600.00' },
      { id: 'sistema_referencia', label: 'Sistema de Referencia', type: 'select', opciones: ['MAGNA-SIRGAS','WGS84','CTM12'] },
    ]
  },
  cartografia: {
    nombre: 'Cartografía Catastral',
    campos: [
      { id: 'nombre_capa', label: 'Nombre de la Capa', type: 'text', placeholder: 'Ej: Plancha_001' },
      { id: 'escala', label: 'Escala', type: 'select', opciones: ['500','1000','2000','5000','10000','25000'] },
      { id: 'fecha_vuelo', label: 'Fecha de Vuelo/Captura', type: 'text', placeholder: 'YYYY-MM-DD' },
      { id: 'sistema_proyeccion', label: 'Sistema de Proyección', type: 'select', opciones: ['MAGNA-SIRGAS / CTM12','WGS84 / UTM18N','WGS84 / UTM17N'] },
    ]
  }
};

function abrirModal(entidad, accion) {
  const cfg = crudConfig[entidad];
  const overlay = document.getElementById('modal-overlay');
  const titulo = document.getElementById('modal-titulo');
  const body = document.getElementById('modal-body');

  const labels = { crear: '＋ Crear', listar: '≡ Listar', editar: '✎ Editar', eliminar: '✕ Eliminar' };
  titulo.textContent = `${labels[accion]} — ${cfg.nombre}`;

  if (accion === 'listar') {
    body.innerHTML = `
      <p style="color:var(--text2);font-size:13px;line-height:1.7;margin-bottom:16px">
        La tabla <code style="color:var(--teal)">${entidad}</code> se mostrará en el panel de Base de Datos.<br>
        Selecciona la tabla correspondiente en el menú lateral para ver sus registros con paginación y búsqueda SQL.
      </p>
      <div class="modal-actions">
        <button class="btn-cancelar" onclick="cerrarModal()">Cerrar</button>
        <button class="btn-confirmar" onclick="irATabla('${entidad}')">Ir a Base de Datos →</button>
      </div>`;
  } else if (accion === 'eliminar') {
    body.innerHTML = `
      <div class="alert-warn">⚠ Esta acción eliminará el registro de forma permanente. Asegúrate de verificar las dependencias antes de eliminar.</div>
      <div class="form-group">
        <label>ID del registro a eliminar</label>
        <input type="number" id="del-id" placeholder="Ingresa el ID del registro">
      </div>
      <div class="modal-actions">
        <button class="btn-cancelar" onclick="cerrarModal()">Cancelar</button>
        <button class="btn-confirmar" style="background:#f87171;border-color:#f87171" onclick="ejecutarCrud('${entidad}','${accion}')">Confirmar eliminación</button>
      </div>`;
  } else {
    const camposHTML = cfg.campos.map(c => {
      let input = '';
      if (c.type === 'select') {
        input = `<select id="f-${c.id}">
          ${c.opciones.map(o => `<option value="${o}">${o}</option>`).join('')}
        </select>`;
      } else if (c.type === 'textarea') {
        input = `<textarea id="f-${c.id}" placeholder="${c.placeholder}"></textarea>`;
      } else {
        input = `<input type="${c.type}" id="f-${c.id}" placeholder="${c.placeholder || ''}">`;
      }
      return `<div class="form-group"><label>${c.label}</label>${input}</div>`;
    }).join('');

    const extraId = accion === 'editar'
      ? `<div class="form-group"><label>ID del registro a editar</label><input type="number" id="f-id" placeholder="ID del registro existente"></div>`
      : '';

    body.innerHTML = `
      ${extraId}
      ${camposHTML}
      <div class="modal-actions">
        <button class="btn-cancelar" onclick="cerrarModal()">Cancelar</button>
        <button class="btn-confirmar" onclick="ejecutarCrud('${entidad}','${accion}')">
          ${accion === 'crear' ? 'Crear registro' : 'Guardar cambios'}
        </button>
      </div>`;
  }

  overlay.classList.remove('hidden');
}

function ejecutarCrud(entidad, accion) {
  const msgs = {
    crear: '✓ Registro creado exitosamente.',
    editar: '✓ Registro actualizado exitosamente.',
    eliminar: '✓ Registro eliminado exitosamente.'
  };
  const body = document.getElementById('modal-body');
  body.innerHTML = `
    <div style="text-align:center;padding:24px 0">
      <div style="font-size:32px;margin-bottom:12px">✓</div>
      <p style="color:var(--green);font-size:14px;font-weight:500">${msgs[accion]}</p>
      <p style="color:var(--text3);font-size:12px;margin-top:6px">
        Conecta el backend para operaciones reales sobre PostgreSQL.
      </p>
    </div>
    <div class="modal-actions" style="justify-content:center">
      <button class="btn-confirmar" onclick="cerrarModal()">Aceptar</button>
    </div>`;
}

function irATabla(entidad) {
  cerrarModal();
  document.querySelectorAll('.nav-item')[0].click();
}

function cerrarModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

// ── INIT ──
document.addEventListener('DOMContentLoaded', () => {
  cargarTablas();
  document.getElementById('tablas-nav').style.display = 'block';
});