const API_URL = "http://localhost:3000/api";
let paginaActual = 1;
const registrosPorPagina = 10;
let datosOriginales = [];
let datosFiltrados = [];
let realtimeCharts = {};
let realtimeData = [];

/* =========================================================
💬 Mostrar mensajes de estado
========================================================= */
function mostrarMensaje(mensaje, tipo = "info") {
  const mensajeDiv = document.getElementById("mensaje-estado") || crearMensajeDiv();
  mensajeDiv.textContent = mensaje;
  mensajeDiv.className = `mensaje mensaje-${tipo}`;
  setTimeout(() => {
    mensajeDiv.textContent = "";
    mensajeDiv.className = "mensaje";
  }, 5000);
}

function crearMensajeDiv() {
  const div = document.createElement("div");
  div.id = "mensaje-estado";
  div.className = "mensaje";
  document.querySelector(".main-content").insertBefore(div, document.querySelector(".filters"));
  return div;
}

function crearInfoPaginacion() {
  const div = document.createElement("div");
  div.id = "info-paginacion";
  div.className = "info-paginacion";
  document.querySelector(".paginacion").appendChild(div);
  return div;
}

/* =========================================================
🔐 LOGIN / LOGOUT
========================================================= */
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const usuario = document.getElementById("usuario").value;
  const contrasena = document.getElementById("contrasena").value;

  try {
    const resp = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuario, contrasena }),
    });

    if (resp.ok) {
      document.getElementById("login-section").classList.add("hidden");
      document.getElementById("app").classList.remove("hidden");
      mostrarMensaje("✅ Login exitoso", "success");
      cargarDatos();
      iniciarTiempoReal();
    } else {
      document.getElementById("login-error").textContent = "Credenciales incorrectas";
    }
  } catch (error) {
    document.getElementById("login-error").textContent = "Error de conexión";
  }
});

document.getElementById("logout-btn").addEventListener("click", () => {
  document.getElementById("app").classList.add("hidden");
  document.getElementById("login-section").classList.remove("hidden");
  document.getElementById("usuario").value = "";
  document.getElementById("contrasena").value = "";
  document.getElementById("login-error").textContent = "";
  datosOriginales = [];
  datosFiltrados = [];
  realtimeData = [];
  Object.values(realtimeCharts).forEach((c) => c.destroy());
  realtimeCharts = {};
});

/* =========================================================
📱 NAVEGACIÓN
========================================================= */
document.querySelectorAll(".sidebar li[data-section]").forEach((li) => {
  li.addEventListener("click", () => {
    document.querySelectorAll(".sidebar li").forEach((l) => l.classList.remove("active"));
    li.classList.add("active");

    document.querySelectorAll(".section").forEach((s) => s.classList.remove("visible"));
    const section = li.getAttribute("data-section");
    document.getElementById(section).classList.add("visible");

    if (section === "visualizacion") {
      if (datosOriginales.length === 0) cargarDatos();
      else mostrarTabla();
    } else if (section === "tiempo-real") {
      actualizarTiempoReal();
    }
  });
});

/* =========================================================
📊 CARGAR DATOS
========================================================= */
async function cargarDatos() {
  mostrarMensaje("📊 Cargando datos...", "info");
  try {
    const resp = await fetch(`${API_URL}/datos`);
    const data = await resp.json();

    if (!data || data.length === 0) {
      mostrarMensaje("⚠️ No hay datos disponibles. Verifica el ESP32.", "warning");
      datosOriginales = [];
      datosFiltrados = [];
    } else {
      mostrarMensaje(`✅ ${data.length} registros cargados`, "success");
      datosOriginales = data;
      datosFiltrados = data;
    }

    mostrarTabla();
    renderizarGrafico(datosFiltrados, ["temp"]);
  } catch (error) {
    mostrarMensaje(`❌ Error al cargar datos: ${error.message}`, "error");
  }
}

// =============================
// 📅 Menú desplegable de columnas
// =============================
const dropdownBtn = document.getElementById('dropdown-btn');
const dropdownMenu = document.getElementById('dropdown-menu');


// Abrir/cerrar menú desplegable
dropdownBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  dropdownMenu.style.display = dropdownMenu.style.display === 'block' ? 'none' : 'block';
});


// Cerrar menú si se hace clic afuera
document.addEventListener('click', () => {
  dropdownMenu.style.display = 'none';
});


// Obtener columnas seleccionadas
function getSelectedColumns() {
  const checkboxes = document.querySelectorAll('#dropdown-menu input[type="checkbox"]:checked');
  const values = Array.from(checkboxes).map(chk => chk.value);


  // Si selecciona la opción "*" → devuelve todas las columnas
  if (values.includes('*')) {
    return [
      'temp', 'humedad', 'presion', 'luz',
      'dirvmin', 'dirvmax', 'dirvavg',
      'velvmin', 'velvmax', 'velvavg',
      'lluviaac', 'lluviain', 'tempheat', 'created_at'
    ];
  }
  return values;
}


// =============================
// 📊 Filtrado de datos
// =============================
document.getElementById("btn-filtrar").addEventListener("click", () => {
  const desde = document.getElementById("filtro-desde").value;
  const hasta = document.getElementById("filtro-hasta").value;
  const variables = getSelectedColumns();
  const orden = document.getElementById("orden").value;

  if (!desde || !hasta) return mostrarMensaje("⚠️ Selecciona fecha de inicio y fin", "warning");
  if (variables.length === 0) return mostrarMensaje("⚠️ Selecciona al menos una variable", "warning");

  const desdeDate = new Date(desde);
  const hastaDate = new Date(hasta);

  // 📅 Filtrar por fecha
  let datosFiltradosPorFecha = datosOriginales.filter((reg) => {
    const fecha = new Date(reg.created_at);
    return fecha >= desdeDate && fecha <= hastaDate;
  });

  // ⬆️⬇️ Ordenar por fecha según selección
  datosFiltradosPorFecha.sort((a, b) => {
    const diff = new Date(a.created_at) - new Date(b.created_at);
    return orden === "asc" ? diff : -diff;
  });

  // 📊 Filtrar por variables
  const datosConVariables = datosFiltradosPorFecha.map((reg) => {
    const nuevo = { created_at: reg.created_at };
    variables.forEach((v) => (nuevo[v] = reg[v]));
    return nuevo;
  });

  datosFiltrados = datosConVariables;
  paginaActual = 1;
  mostrarTabla();
  renderizarGrafico(datosFiltrados, variables);
  mostrarMensaje(`✅ ${datosFiltrados.length} registros filtrados (${orden === 'asc' ? 'Ascendente' : 'Descendente'})`, "success");
});

/* =========================================================
📅 TABLA CON PAGINACIÓN
========================================================= */
function mostrarTabla() {
  const inicio = (paginaActual - 1) * registrosPorPagina;
  const fin = inicio + registrosPorPagina;
  const datosPagina = datosFiltrados.slice(inicio, fin);
  const tbody = document.getElementById("tabla-datos");
  tbody.innerHTML = "";

  if (datosPagina.length === 0) {
    const fila = document.createElement("tr");
    fila.innerHTML = `<td colspan="14" style="text-align:center;padding:20px;">No hay datos disponibles</td>`;
    tbody.appendChild(fila);
  } else {
    datosPagina.forEach((d) => {
      tbody.innerHTML += `
        <tr>
          <td>${new Date(d.created_at).toLocaleString()}</td>
          <td>${d.temp ?? "N/A"}</td>
          <td>${d.humedad ?? "N/A"}</td>
          <td>${d.presion ?? "N/A"}</td>
          <td>${d.luz ?? "N/A"}</td>
          <td>${d.dirvmin ?? "N/A"}</td>
          <td>${d.dirvmax ?? "N/A"}</td>
          <td>${d.dirvavg ?? "N/A"}</td>
          <td>${d.velvmin ?? "N/A"}</td>
          <td>${d.velvmax ?? "N/A"}</td>
          <td>${d.velvavg ?? "N/A"}</td>
          <td>${d.lluviaac ?? "N/A"}</td>
          <td>${d.lluviain ?? "N/A"}</td>
          <td>${d.tempheat ?? "N/A"}</td>
        </tr>`;
    });
  }

  const totalPaginas = Math.ceil(datosFiltrados.length / registrosPorPagina);
  document.getElementById("pagina-actual").textContent = paginaActual;
  const info = document.getElementById("info-paginacion") || crearInfoPaginacion();
  info.textContent = `Página ${paginaActual} de ${totalPaginas} (${datosFiltrados.length} registros)`;
}

document.getElementById("btn-prev").addEventListener("click", () => {
  if (paginaActual > 1) {
    paginaActual--;
    mostrarTabla();
  }
});

document.getElementById("btn-next").addEventListener("click", () => {
  if (paginaActual * registrosPorPagina < datosFiltrados.length) {
    paginaActual++;
    mostrarTabla();
  }
});

/* =========================================================
📈 GRÁFICO DINÁMICO
========================================================= */
let chart;
function renderizarGrafico(data, variables = ["temp"]) {
  if (!data || data.length === 0) {
    if (chart) chart.destroy();
    return;
  }

  const etiquetas = data.map((d) => new Date(d.created_at).toLocaleTimeString());
  const colores = ["#e2874a", "#4a90e2", "#27ae60", "#e74c3c", "#f39c12", "#9b59b6", "#1abc9c", "#34495e"];

  const datasets = variables.map((v, i) => ({
    label: getVariableLabel(v),
    data: data.map((d) => d[v] ?? null),
    borderColor: colores[i % colores.length],
    backgroundColor: colores[i % colores.length] + "33",
    fill: false,
    tension: 0.1,
  }));

  if (chart) chart.destroy();
  const ctx = document.getElementById("grafico").getContext("2d");
  chart = new Chart(ctx, {
    type: "line",
    data: { labels: etiquetas, datasets },
    options: {
      responsive: true,
      plugins: { legend: { position: "top" } },
      scales: {
        x: { title: { display: true, text: "Hora" } },
        y: { title: { display: true, text: "Valor" } },
      },
    },
  });
}

function getVariableLabel(v) {
  const labels = {
    temp: "Temperatura (°C)",
    humedad: "Humedad (%)",
    presion: "Presión (hPa)",
    luz: "Luz (lux)",
    dirvmin: "Dir. Viento Mín (°)",
    dirvmax: "Dir. Viento Máx (°)",
    dirvavg: "Dir. Viento Prom (°)",
    velvmin: "Vel. Viento Mín (m/s)",
    velvmax: "Vel. Viento Máx (m/s)",
    velvavg: "Vel. Viento Prom (m/s)",
    lluviaac: "Lluvia Acumulada (mm)",
    lluviain: "Lluvia Int. (mm/h)",
    tempheat: "Sensación Térmica (°C)",
  };
  return labels[v] || v;
}

/* =========================================================
🌡️ TIEMPO REAL
========================================================= */
function iniciarTiempoReal() {
  actualizarTiempoReal();
  setInterval(actualizarTiempoReal, 30000);
  document.getElementById("btn-refresh-realtime").addEventListener("click", actualizarTiempoReal);
}

async function actualizarTiempoReal() {
  try {
    const resp = await fetch(`${API_URL}/datos?limit=20`);
    const data = await resp.json();
    if (data?.length) {
      realtimeData = data;
      actualizarMetricas(data[0]);
      actualizarMiniGraficos(data);
      actualizarTimestamp();
    }
  } catch (e) {
    console.error("Error tiempo real:", e);
  }
}

function actualizarMetricas(d) {
  const metricas = [
    { id: "temp", val: d.temp, unit: "°C" },
    { id: "humedad", val: d.humedad, unit: "%" },
    { id: "presion", val: d.presion, unit: " hPa" },
    { id: "luz", val: d.luz, unit: " lux" },
    { id: "viento", val: d.velvavg, unit: " m/s" },
    { id: "lluvia", val: d.lluviaac, unit: " mm" },
  ];
  metricas.forEach((m) => {
    const el = document.getElementById(`${m.id}-value`);
    if (el && m.val !== undefined) el.textContent = m.val.toFixed(1) + m.unit;
  });
}

function actualizarMiniGraficos(data) {
  const configs = [
    { id: "temp", var: "temp", color: "#e74c3c" },
    { id: "humedad", var: "humedad", color: "#3498db" },
    { id: "presion", var: "presion", color: "#2ecc71" },
    { id: "luz", var: "luz", color: "#f39c12" },
    { id: "viento", var: "velvavg", color: "#9b59b6" },
    { id: "lluvia", var: "lluviaac", color: "#1abc9c" },
  ];

  configs.forEach((c) => {
    const canvas = document.getElementById(`${c.id}-chart`);
    if (!canvas) return;
    const valores = data.map((d) => d[c.var] || 0);
    if (realtimeCharts[c.id]) realtimeCharts[c.id].destroy();
    realtimeCharts[c.id] = new Chart(canvas, {
      type: "line",
      data: { labels: data.map((_, i) => i), datasets: [{ data: valores, borderColor: c.color, fill: true, backgroundColor: c.color + "33", borderWidth: 2, tension: 0.4, pointRadius: 0 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { display: false }, y: { display: false } } },
    });
  });
}

function actualizarTimestamp() {
  document.getElementById("last-update-time").textContent = "Última actualización: " + new Date().toLocaleTimeString();
}

/* =========================================================
📤 EXPORTAR CSV
========================================================= */
document.getElementById("btn-exportar").addEventListener("click", () => {
  const desde = document.getElementById("filtro-desde").value;
  const hasta = document.getElementById("filtro-hasta").value;
  const variables = getSelectedColumns(); // 👈 checkboxes
  const orden = document.getElementById("orden").value; // 👈 asc o desc

  if (!desde || !hasta) {
    return mostrarMensaje("⚠️ Selecciona fechas para exportar", "warning");
  }

  if (variables.length === 0) {
    return mostrarMensaje("⚠️ Selecciona al menos una variable", "warning");
  }

  // Siempre incluir created_at aunque no se seleccione
  if (!variables.includes('created_at') && !variables.includes('*')) {
    variables.push('created_at');
  }

  // Si seleccionas * se exportan todas las columnas
  const variablesParam = variables.includes('*') ? '*' : variables.join(',');

  // Construir la URL de exportación
  const url = `${API_URL}/exportar?inicio=${desde}&fin=${hasta}&columnas=${variablesParam}&orden=${orden}`;

  // Abrir en nueva pestaña
  window.open(url, "_blank");
  mostrarMensaje("📤 Exportación iniciada", "info");
});
/* =========================================================
🧪 PROBAR CONEXIÓN
========================================================= */
document.getElementById("btn-probar-conexion").addEventListener("click", async () => {
  mostrarMensaje("🧪 Probando conexión...", "info");
  try {
    const r = await fetch(`${API_URL}/datos`);
    if (!r.ok) throw new Error("Backend no responde");
    const datos = await r.json();
    mostrarMensaje(`✅ Conexión OK - ${datos.length} registros`, "success");
    if (datos.length) cargarDatos();
  } catch (err) {
    mostrarMensaje(`❌ Error: ${err.message}`, "error");
  }
});





