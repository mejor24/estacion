/*// index.js
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const helmet = require('helmet');
const pool = require('./db'); // tu conexión PostgreSQL

const app = express();

// Middlewares
app.use(cors());
app.use(bodyParser.json());
app.use(helmet());

// Ruta de prueba
app.get('/', (req, res) => {
  res.send('🌤️ API Estación Meteorológica funcionando correctamente');
});

// POST: guardar datos climáticos
app.post('/api/datos', async (req, res) => {
  try {
    const {
      temp, humedad, presion, luz,
      dirVMin, dirVMax, dirVAvg,
      velVMin, velVMax, velVAvg,
      lluviaAc, lluviaInt, tempHeat
    } = req.body;

    // Validación simple de datos
    if (
      temp == null || humedad == null || presion == null || luz == null ||
      dirVMin == null || dirVMax == null || dirVAvg == null ||
      velVMin == null || velVMax == null || velVAvg == null ||
      lluviaAc == null || lluviaInt == null || tempHeat == null
    ) {
      return res.status(400).json({ error: 'Faltan datos requeridos ❌' });
    }

    // Insertar en la base de datos
    await pool.query(
      `INSERT INTO datos_climaticos 
       (temp, humedad, presion, luz, dirvmin, dirvmax, dirvavg, velvmin, velvmax, velvavg, lluviaac, lluviain, tempheat)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [temp, humedad, presion, luz, dirVMin, dirVMax, dirVAvg, velVMin, velVMax, velVAvg, lluviaAc, lluviaInt, tempHeat]
    );

    res.status(200).json({ message: 'Datos guardados correctamente ✅' });
  } catch (err) {
    console.error('❌ Error en POST /api/datos:', err.message);
    res.status(500).json({ error: 'Error al guardar datos', detalle: err.message });
  }
});

// GET: obtener todos los datos climáticos
app.get('/api/datos', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM datos_climaticos ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('❌ Error en GET /api/datos:', err.message);
    res.status(500).json({ error: 'Error al obtener datos', detalle: err.message });
  }
});

// Iniciar servidor
const PORT = 3000;
app.listen(PORT, () => console.log(`🚀 Servidor escuchando en puerto ${PORT}`));*/

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const pool = require('./db');
const axios = require('axios');
const { Parser } = require('json2csv');


const app = express();


// =======================
// 🔹 CONFIGURACIÓN
// =======================
const ESP32_URL = 'http://172.16.201.4/datos'; // URL del ESP32
const INTERVALO_MS = 2000; // 2 segundos entre lecturas


// Variables esperadas desde el ESP32
const VARIABLES = [
  'temp', 'humedad', 'presion', 'luz',
  'dirVMin', 'dirVMax', 'dirVAvg',
  'velVMin', 'velVMax', 'velVAvg',
  'lluviaAc', 'lluviaInt', 'tempHeat'
];


// =======================
// 🧰 MIDDLEWARES
// =======================
app.use(cors());
app.use(bodyParser.json());
app.use(helmet());


// =======================
// 🌐 RUTAS API
// =======================


// ✅ Ruta base
app.get('/', (req, res) => {
  res.send('✅ API Estación Meteorológica funcionando correctamente');
});


// 📥 Obtener todos los datos con filtros opcionales
app.get('/api/datos', async (req, res) => {
  try {
    const { limit, desde, hasta, variables } = req.query;
   
    let query = 'SELECT * FROM datos_climaticos';
    let params = [];
    let paramCount = 0;


    // Filtros de fecha
    if (desde && hasta) {
      paramCount += 2;
      query += ` WHERE created_at BETWEEN $${paramCount - 1} AND $${paramCount}`;
      params.push(desde, hasta);
    }


    query += ' ORDER BY created_at DESC';


    // Límite de registros
    if (limit) {
      paramCount += 1;
      query += ` LIMIT $${paramCount}`;
      params.push(parseInt(limit));
    }


    const result = await pool.query(query, params);
   
    // Filtrar variables si se especifican
    let data = result.rows;
    if (variables) {
      const variablesArray = variables.split(',');
      data = data.map(row => {
        const filteredRow = { created_at: row.created_at };
        variablesArray.forEach(variable => {
          if (row[variable] !== undefined) {
            filteredRow[variable] = row[variable];
          }
        });
        return filteredRow;
      });
    }


    res.json(data);
  } catch (err) {
    console.error('❌ Error en GET /api/datos:', err.message);
    res.status(500).json({ error: 'Error al obtener datos', detalle: err.message });
  }
});


// 📤 Exportar datos en CSV por rango de fechas y variables múltiples
app.get('/api/exportar', async (req, res) => {
  try {
    const { columnas, inicio, fin, variables, desde, hasta, orden } = req.query;

    // Aceptar tanto nombres antiguos como nuevos en los parámetros
    const fechaInicio = inicio || desde;
    const fechaFin = fin || hasta;
    const columnasSeleccionadas = columnas || variables;

    if (!fechaInicio || !fechaFin) {
      return res.status(400).json({
        error: 'Debe proporcionar parámetros "inicio" y "fin" (YYYY-MM-DDTHH:MM)'
      });
    }

    // Construir consulta SQL dinámica
    const columnasSQL =
      !columnasSeleccionadas || columnasSeleccionadas === '*'
        ? '*'
        : columnasSeleccionadas.split(',').map(c => c.trim()).join(',');

    const ordenSQL = orden === 'desc' ? 'DESC' : 'ASC';

    const query = `
      SELECT ${columnasSQL}
      FROM datos_climaticos
      WHERE created_at BETWEEN $1 AND $2
      ORDER BY created_at ${ordenSQL}
    `;

    const result = await pool.query(query, [fechaInicio, fechaFin]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No se encontraron datos en ese rango' });
    }

    // ✅ Generar CSV manualmente para evitar problemas de columnas
    const headers = Object.keys(result.rows[0]);
    let csv = headers.join(';') + '\n';

    for (const row of result.rows) {
      const values = headers.map(h => {
        let val = row[h] ?? '';
        // Escapar comas en cadenas
        if (typeof val === 'string' && val.includes(';')) {
          val = `"${val}"`;
        }
        return val;
      });
      csv += values.join(';') + '\n';
    }

    // 👉 BOM para Excel (acentos y columnas correctas)
    res.header('Content-Type', 'text/csv; charset=utf-8');
    const nombreArchivo = `datos_${(columnasSeleccionadas || 'todas').replace(/,/g, '_')}_${fechaInicio}_a_${fechaFin}.csv`;
    res.attachment(nombreArchivo);
    res.send('\uFEFF' + csv);

  } catch (err) {
    console.error('❌ Error en GET /api/exportar:', err.message);
    res.status(500).json({ error: 'Error al exportar datos', detalle: err.message });
  }
});

// =======================
// 🔐 LOGIN
// =======================
app.post('/api/login', async (req, res) => {
  const { usuario, contrasena } = req.body;


  try {
    const result = await pool.query(
      'SELECT * FROM login WHERE usuario = $1',
      [usuario]
    );


    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }


    const user = result.rows[0];
    const coincide = await bcrypt.compare(contrasena, user.contrasena);


    if (!coincide) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }


    res.json({ ok: true, usuario: user.usuario });
  } catch (err) {
    console.error('❌ Error en login:', err.message);
    res.status(500).json({ error: 'Error en login', detalle: err.message });
  }
});


// =======================
// 🤖 FUNCIÓN DE LECTURA AUTOMÁTICA
// =======================
async function leerYGuardarDatos() {
  try {
    const response = await axios.get(ESP32_URL, { timeout: 2000 });


    if (response.status === 200 && response.data) {
      const data = response.data;


      // Validar y mapear valores
      const valores = VARIABLES.map(varName => {
        const valor = parseFloat(data[varName]);
        if (isNaN(valor)) throw new Error(`Valor inválido para ${varName}`);
        return valor;
      });


      // Guardar en base de datos
      await pool.query(
        `INSERT INTO datos_climaticos
        (temp, humedad, presion, luz, dirvmin, dirvmax, dirvavg,
         velvmin, velvmax, velvavg, lluviaac, lluviain, tempheat)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        valores
      );


      const hora = new Date().toLocaleTimeString();
      console.log(`✅ Registro guardado correctamente (${hora})`);
    }
  } catch (err) {
    console.warn(`⚠️ No se pudo obtener datos del ESP32: ${err.message}`);
  }
}


// =======================
// ⏳ BUCLE AUTOMÁTICO
// =======================
setInterval(leerYGuardarDatos, INTERVALO_MS);


// =======================
// 🚀 INICIAR SERVIDOR
// =======================
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor escuchando en puerto ${PORT}`);
  console.log(`📡 Iniciando adquisición automática cada ${INTERVALO_MS / 1000}s`);
});


