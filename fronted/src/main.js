
const API_URL = "http://localhost:3000/api";
let paginaActual = 1;
const registrosPorPagina = 10;
let datosFiltrados = [];

// ==========================
// 🔐 LOGIN
// ==========================
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const usuario = document.getElementById("usuario").value;
  const contrasena = document.getElementById("contrasena").value;

  const resp = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usuario, contrasena }),
  });

  if (resp.ok) {
    document.getElementById("login-section").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    cargarDatos();
  } else {
    document.getElementById("login-error").textContent = "Usuario o contraseña incorrectos";
  }
});

document.getElementById("logout-btn").addEventListener("click", () => {
  document.getElementById("login-section").classList.remove("hidden");
  document.getElementById("app").classList.add("hidden");
});

// ==========================
// 🧭 Navegación
// ==========================
document.querySelectorAll(".sidebar li[data-section]").forEach(li => {
  li.addEventListener("click", () => {
    document.querySelectorAll(".section").forEach(sec => sec.classList.remove("visible"));
    document.querySelectorAll(".sidebar li").forEach(item => item.classList.remove("active"));
    document.getElementById(li.dataset.section).classList.add("visible");
    li.classList.add("active");
  });
});

// ==========================
// 📊 Cargar datos y gráfico
// ==========================
async function cargarDatos() {
  const resp = await fetch(`${API_URL}/datos`);
  const data = await resp.json();
  datosFiltrados = data;
  mostrarTabla();
  renderizarGrafico(data);
}

// ==========================
// 🔎 Filtrar datos
// ==========================
document.getElementById("btn-filtrar").addEventListener("click", () => {
  const desde = document.getElementById("filtro-desde").value;
  const hasta = document.getElementById("filtro-hasta").value;
  const horaInicio = document.getElementById("filtro-hora-inicio").value;
  const horaFin = document.getElementById("filtro-hora-fin").value;
  const variable = document.getElementById("filtro-variable").value;

  datosFiltrados = datosFiltrados.filter(reg => {
    const fecha = new Date(reg.created_at);
    const fechaISO = fecha.toISOString().split("T")[0];
    const hora = fecha.toTimeString().split(" ")[0];

    const cumpleFecha = (!desde || fechaISO >= desde) && (!hasta || fechaISO <= hasta);
    const cumpleHora = (!horaInicio || hora >= horaInicio) && (!horaFin || hora <= horaFin);

    return cumpleFecha && cumpleHora;
  });

  paginaActual = 1;
  mostrarTabla();
  renderizarGrafico(datosFiltrados, variable);
});

// ==========================
// 📅 Tabla con paginación
// ==========================
function mostrarTabla() {
  const inicio = (paginaActual - 1) * registrosPorPagina;
  const fin = inicio + registrosPorPagina;
  const datosPagina = datosFiltrados.slice(inicio, fin);

  const tbody = document.getElementById("tabla-datos");
  tbody.innerHTML = "";

  datosPagina.forEach(d => {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${new Date(d.created_at).toLocaleString()}</td>
      <td>${d.temp}</td>
      <td>${d.humedad}</td>
      <td>${d.presion}</td>
      <td>${d.luz}</td>
      <td>${d.velvavg}</td>
      <td>${d.lluviaac}</td>
    `;
    tbody.appendChild(fila);
  });

  document.getElementById("pagina-actual").textContent = paginaActual;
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

// ==========================
// 📈 Gráfico dinámico
// ==========================
let chart;
function renderizarGrafico(data, variable = "temp") {
  const etiquetas = data.map(d => new Date(d.created_at).toLocaleTimeString());
  const valores = data.map(d => d[variable] || d.temp);

  if (chart) chart.destroy();
  const ctx = document.getElementById("grafico").getContext("2d");
  chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: etiquetas,
      datasets: [{
        label: variable || 'Temperatura',
        data: valores,
        borderColor: '#4a90e2',
        fill: false
      }]
    },
    options: {
      responsive: true,
      scales: {
        x: { display: true },
        y: { beginAtZero: false }
      }
    }
  });
}

// ==========================
// 📤 Exportar CSV
// ==========================
document.getElementById("btn-exportar").addEventListener("click", () => {
  const desde = document.getElementById("filtro-desde").value;
  const hasta = document.getElementById("filtro-hasta").value;
  const variable = document.getElementById("filtro-variable").value;

  if (!desde || !hasta) {
    document.getElementById("mensaje-exportacion").textContent = "Debe seleccionar fechas para exportar";
    return;
  }

  const url = `${API_URL}/exportar?desde=${desde}&hasta=${hasta}${variable ? `&variable=${variable}` : ""}`;
  window.open(url, "_blank");
});


