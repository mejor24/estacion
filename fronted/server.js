const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 8080;

// ==========================
// 🛠️ MIDDLEWARES
// ==========================

// Logging personalizado
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.url;
  const userAgent = req.get('User-Agent') || 'Unknown';
  
  console.log(`📝 [${timestamp}] ${method} ${url} - ${userAgent}`);
  next();
});

// CORS para desarrollo
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Servir archivos estáticos con cache control
app.use(express.static('.', {
  maxAge: '1d', // Cache por 1 día
  etag: true,
  lastModified: true
}));

// ==========================
// 🌐 RUTAS
// ==========================

// Ruta principal
app.get('/', (req, res) => {
  console.log('🏠 Sirviendo página principal');
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Ruta de estado del servidor
app.get('/status', (req, res) => {
  const status = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: process.version,
    platform: process.platform
  };
  
  console.log('📊 Estado del servidor consultado');
  res.json(status);
});

// Ruta para verificar archivos del proyecto
app.get('/files', (req, res) => {
  try {
    const files = fs.readdirSync(__dirname)
      .filter(file => !file.startsWith('.') && file !== 'node_modules')
      .map(file => {
        const filePath = path.join(__dirname, file);
        const stats = fs.statSync(filePath);
        return {
          name: file,
          type: stats.isDirectory() ? 'directory' : 'file',
          size: stats.size,
          modified: stats.mtime
        };
      });
    
    console.log('📁 Lista de archivos consultada');
    res.json({ files, count: files.length });
  } catch (error) {
    console.error('❌ Error al leer archivos:', error.message);
    res.status(500).json({ error: 'Error al leer archivos' });
  }
});

// Ruta para logs en tiempo real
app.get('/logs', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  
  console.log('📡 Cliente conectado a logs en tiempo real');
  
  const sendLog = (message) => {
    res.write(`data: ${JSON.stringify({ message, timestamp: new Date().toISOString() })}\n\n`);
  };
  
  // Enviar log inicial
  sendLog('🔗 Conectado a logs del servidor');
  
  // Mantener conexión viva
  const keepAlive = setInterval(() => {
    res.write('data: {"type":"ping"}\n\n');
  }, 30000);
  
  req.on('close', () => {
    console.log('📡 Cliente desconectado de logs');
    clearInterval(keepAlive);
  });
});

// ==========================
// 🚀 INICIAR SERVIDOR
// ==========================

const server = app.listen(PORT, () => {
  console.log('\n' + '='.repeat(50));
  console.log('🌐 SERVIDOR FRONTEND INICIADO');
  console.log('='.repeat(50));
  console.log(`🚀 URL: http://localhost:${PORT}`);
  console.log(`📁 Directorio: ${__dirname}`);
  console.log(`⏰ Iniciado: ${new Date().toLocaleString()}`);
  console.log(`🖥️  Plataforma: ${process.platform}`);
  console.log(`📦 Node.js: ${process.version}`);
  console.log('='.repeat(50));
  console.log('📋 Rutas disponibles:');
  console.log(`   🏠 Principal: http://localhost:${PORT}/`);
  console.log(`   📊 Estado: http://localhost:${PORT}/status`);
  console.log(`   📁 Archivos: http://localhost:${PORT}/files`);
  console.log(`   📡 Logs: http://localhost:${PORT}/logs`);
  console.log('='.repeat(50) + '\n');
});

// ==========================
// 🛡️ MANEJO DE ERRORES
// ==========================

process.on('SIGINT', () => {
  console.log('\n🛑 Recibida señal SIGINT, cerrando servidor...');
  server.close(() => {
    console.log('✅ Servidor cerrado correctamente');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Recibida señal SIGTERM, cerrando servidor...');
  server.close(() => {
    console.log('✅ Servidor cerrado correctamente');
    process.exit(0);
  });
});

// Manejo de errores no capturados
process.on('uncaughtException', (error) => {
  console.error('❌ Error no capturado:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promesa rechazada no manejada:', reason);
  process.exit(1);
});