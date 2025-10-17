const bcrypt = require('bcryptjs');
const pool = require('./db');

async function crearUsuario(usuario, contrasena) {
  try {
    const hash = await bcrypt.hash(contrasena, 10); // 🔐 Encriptar con 10 rondas
    await pool.query(
      'INSERT INTO login (usuario, contrasena) VALUES ($1, $2)',
      [usuario, hash]
    );
    console.log(`✅ Usuario "${usuario}" creado correctamente.`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error al crear usuario:', err.message);
    process.exit(1);
  }
}

// 📌 Cambia estos valores por los que quieras registrar
crearUsuario('admin', '123456');
