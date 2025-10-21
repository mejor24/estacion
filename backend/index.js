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

// 📥 Obtener todos los datos
app.get('/api/datos', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM datos_climaticos ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('❌ Error en GET /api/datos:', err.message);
    res.status(500).json({ error: 'Error al obtener datos', detalle: err.message });
  }
});

// 📤 Exportar datos en CSV por rango de fechas y variable opcional
app.get('/api/exportar', async (req, res) => {
  try {
    const { desde, hasta, variable } = req.query;

    if (!desde || !hasta) {
      return res.status(400).json({
        error: 'Debe proporcionar parámetros "desde" y "hasta" (YYYY-MM-DD)'
      });
    }

    let columnas = '*';
    if (variable && VARIABLES.includes(variable)) {
      columnas = `created_at, ${variable}`;
    }

    const result = await pool.query(
      `SELECT ${columnas} FROM datos_climaticos
       WHERE created_at::date BETWEEN $1 AND $2
       ORDER BY created_at ASC`,
      [desde, hasta]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No se encontraron datos en ese rango' });
    }

    const parser = new Parser();
    const csv = parser.parse(result.rows);

    const nombreArchivo = variable
      ? `datos_${variable}_${desde}_a_${hasta}.csv`
      : `datos_${desde}_a_${hasta}.csv`;

    res.header('Content-Type', 'text/csv');
    res.attachment(nombreArchivo);
    res.send(csv);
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
