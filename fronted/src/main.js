const API_URL = "http://localhost:3000/api";
let paginaActual = 1;
const registrosPorPagina = 10;
let datosFiltrados = [];


// ==========================
// 💬 Mostrar mensajes
// ==========================
function mostrarMensaje(mensaje, tipo = 'info') {
  const mensajeDiv = document.getElementById('mensaje-estado') || crearMensajeDiv();
  mensajeDiv.textContent = mensaje;
  mensajeDiv.className = `mensaje mensaje-${tipo}`;
 
  // Auto-ocultar después de 5 segundos
  setTimeout(() => {
    mensajeDiv.textContent = '';
    mensajeDiv.className = 'mensaje';
  }, 5000);
}


function crearMensajeDiv() {
  const div = document.createElement('div');
  div.id = 'mensaje-estado';
  div.className = 'mensaje';
  document.querySelector('.main-content').insertBefore(div, document.querySelector('.filters'));
  return div;
}


function crearInfoPaginacion() {
  const div = document.createElement('div');
  div.id = 'info-paginacion';
  div.className = 'info-paginacion';
  const paginacion = document.querySelector('.paginacion');
  paginacion.appendChild(div);
  return div;
}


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
  try {
    console.log('🔄 Cargando datos...');
    mostrarMensaje('🔄 Cargando datos...', 'info');
   
    const resp = await fetch(`${API_URL}/datos`);
   
    if (!resp.ok) {
      throw new Error(`Error del servidor: ${resp.status}`);
    }
   
    const data = await resp.json();
    console.log('📊 Datos recibidos:', data.length, 'registros');
   
    if (data.length === 0) {
      mostrarMensaje('⚠️ No hay datos disponibles. Verifica que el ESP32 esté enviando datos.', 'warning');
      datosFiltrados = [];
    } else {
      mostrarMensaje(`✅ ${data.length} registros cargados correctamente`, 'success');
      datosFiltrados = data;
    }
   
    mostrarTabla();
    renderizarGrafico(data);
   
  } catch (error) {
    console.error('❌ Error al cargar datos:', error);
    mostrarMensaje(`❌ Error al cargar datos: ${error.message}`, 'error');
    datosFiltrados = [];
    mostrarTabla();
  }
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


  if (datosPagina.length === 0) {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td colspan="10" style="text-align: center; padding: 20px; color: #666;">
        ${datosFiltrados.length === 0 ? 'No hay datos disponibles' : 'No hay datos en esta página'}
      </td>
    `;
    tbody.appendChild(fila);
  } else {
    datosPagina.forEach(d => {
      const fila = document.createElement("tr");
      fila.innerHTML = `
        <td>${new Date(d.created_at).toLocaleString()}</td>
        <td>${d.temp ? d.temp.toFixed(1) + '°C' : 'N/A'}</td>
        <td>${d.humedad ? d.humedad.toFixed(1) + '%' : 'N/A'}</td>
        <td>${d.presion ? d.presion.toFixed(1) + ' hPa' : 'N/A'}</td>
        <td>${d.luz ? d.luz.toFixed(0) + ' lux' : 'N/A'}</td>
        <td>${d.dirvavg ? d.dirvavg.toFixed(1) + '°' : 'N/A'}</td>
        <td>${d.velvavg ? d.velvavg.toFixed(1) + ' m/s' : 'N/A'}</td>
        <td>${d.lluviaac ? d.lluviaac.toFixed(1) + ' mm' : 'N/A'}</td>
        <td>${d.lluviain ? d.lluviain.toFixed(1) + ' mm/h' : 'N/A'}</td>
        <td>${d.tempheat ? d.tempheat.toFixed(1) + '°C' : 'N/A'}</td>
      `;
      tbody.appendChild(fila);
    });
  }


  document.getElementById("pagina-actual").textContent = paginaActual;
 
  // Mostrar información de paginación
  const totalPaginas = Math.ceil(datosFiltrados.length / registrosPorPagina);
  const infoPaginacion = document.getElementById('info-paginacion') || crearInfoPaginacion();
  infoPaginacion.textContent = `Página ${paginaActual} de ${totalPaginas} (${datosFiltrados.length} registros total)`;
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
        borderColor: '#e2874aff',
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


// ==========================
// 🧪 Probar Conexión
// ==========================
document.getElementById("btn-probar-conexion").addEventListener("click", async () => {
  mostrarMensaje('🧪 Probando conexión...', 'info');
 
  try {
    // Test 1: Backend básico
    const backendResp = await fetch('http://localhost:3000/');
    if (!backendResp.ok) {
      throw new Error(`Backend no responde: ${backendResp.status}`);
    }
   
    // Test 2: Endpoint de datos
    const datosResp = await fetch(`${API_URL}/datos`);
    if (!datosResp.ok) {
      throw new Error(`Error en datos: ${datosResp.status}`);
    }
   
    const datos = await datosResp.json();
    mostrarMensaje(`✅ Conexión OK - ${datos.length} registros disponibles`, 'success');
   
    // Recargar datos si la conexión es exitosa
    if (datos.length > 0) {
      cargarDatos();
    }
   
  } catch (error) {
    console.error('❌ Error en prueba de conexión:', error);
    mostrarMensaje(`❌ Error de conexión: ${error.message}`, 'error');
  }
});



