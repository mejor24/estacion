// ==========================
// 🛠️ UTILIDADES DE DESARROLLO
// ==========================

const fs = require('fs');
const path = require('path');

class DevUtils {
  constructor() {
    this.logs = [];
    this.startTime = Date.now();
  }

  // Log con timestamp y colores
  log(message, type = 'info') {
    const timestamp = new Date().toISOString();
    const colors = {
      info: '\x1b[36m',    // Cyan
      success: '\x1b[32m', // Green
      warn: '\x1b[33m',    // Yellow
      error: '\x1b[31m',   // Red
      reset: '\x1b[0m'     // Reset
    };

    const emoji = {
      info: 'ℹ️',
      success: '✅',
      warn: '⚠️',
      error: '❌'
    };

    const logEntry = {
      timestamp,
      type,
      message,
      uptime: Date.now() - this.startTime
    };

    this.logs.push(logEntry);

    console.log(
      `${colors[type]}${emoji[type]} [${timestamp}] ${message}${colors.reset}`
    );
  }

  // Verificar estado del backend
  async checkBackendStatus(backendUrl = 'http://localhost:3000') {
    try {
      const fetch = require('node-fetch');
      const response = await fetch(`${backendUrl}/`, { timeout: 3000 });
      
      if (response.ok) {
        this.log(`Backend conectado en ${backendUrl}`, 'success');
        return true;
      } else {
        this.log(`Backend respondió con status ${response.status}`, 'warn');
        return false;
      }
    } catch (error) {
      this.log(`Backend no disponible: ${error.message}`, 'error');
      return false;
    }
  }

  // Verificar archivos del proyecto
  checkProjectFiles() {
    const requiredFiles = ['index.html', 'style.css', 'src/main.js'];
    const missingFiles = [];

    requiredFiles.forEach(file => {
      const filePath = path.join(__dirname, file);
      if (!fs.existsSync(filePath)) {
        missingFiles.push(file);
      }
    });

    if (missingFiles.length === 0) {
      this.log('Todos los archivos requeridos están presentes', 'success');
      return true;
    } else {
      this.log(`Archivos faltantes: ${missingFiles.join(', ')}`, 'error');
      return false;
    }
  }

  // Obtener estadísticas del proyecto
  getProjectStats() {
    const stats = {
      files: 0,
      directories: 0,
      totalSize: 0,
      lastModified: null
    };

    const scanDirectory = (dir) => {
      const items = fs.readdirSync(dir);
      
      items.forEach(item => {
        if (item.startsWith('.') || item === 'node_modules') return;
        
        const itemPath = path.join(dir, item);
        const itemStats = fs.statSync(itemPath);
        
        if (itemStats.isDirectory()) {
          stats.directories++;
          scanDirectory(itemPath);
        } else {
          stats.files++;
          stats.totalSize += itemStats.size;
          
          if (!stats.lastModified || itemStats.mtime > stats.lastModified) {
            stats.lastModified = itemStats.mtime;
          }
        }
      });
    };

    scanDirectory(__dirname);

    this.log(`Proyecto: ${stats.files} archivos, ${stats.directories} directorios, ${(stats.totalSize / 1024).toFixed(2)} KB`, 'info');
    return stats;
  }

  // Generar reporte de desarrollo
  generateDevReport() {
    const report = {
      timestamp: new Date().toISOString(),
      uptime: Date.now() - this.startTime,
      logs: this.logs.slice(-10), // Últimos 10 logs
      projectStats: this.getProjectStats(),
      systemInfo: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        memory: process.memoryUsage()
      }
    };

    return report;
  }

  // Limpiar logs antiguos
  cleanOldLogs(maxLogs = 100) {
    if (this.logs.length > maxLogs) {
      this.logs = this.logs.slice(-maxLogs);
      this.log(`Logs limpiados, manteniendo últimos ${maxLogs}`, 'info');
    }
  }
}

module.exports = DevUtils;