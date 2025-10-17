const { Pool } = require('pg');  // ✅ Importa Pool correctamente

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'estacion_meteorologica', // asegúrate que esta BD exista
  password: 'POSTGRES',              // reemplaza con tu contraseña real
  port: 5432,
});

module.exports = pool;
