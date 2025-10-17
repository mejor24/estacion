// ==========================
// ⚙️ CONFIGURACIÓN DE DESARROLLO
// ==========================

module.exports = {
  // Configuración del servidor
  server: {
    port: process.env.PORT || 8080,
    host: 'localhost',
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      headers: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization']
    }
  },

  // Configuración de archivos estáticos
  static: {
    maxAge: '1d',
    etag: true,
    lastModified: true,
    dotfiles: 'ignore',
    index: ['index.html', 'index.htm']
  },

  // Configuración de logging
  logging: {
    enabled: true,
    level: 'info', // debug, info, warn, error
    format: 'detailed', // simple, detailed, json
    colors: true
  },

  // Configuración de desarrollo
  development: {
    hotReload: false, // Para futuras implementaciones
    autoRestart: false,
    watchFiles: ['*.html', '*.css', '*.js'],
    openBrowser: true
  },

  // Configuración de la API backend
  backend: {
    url: 'http://localhost:3000',
    timeout: 5000,
    retries: 3
  }
};