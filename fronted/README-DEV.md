# 🌐 Frontend - Estación Meteorológica

## 🚀 Desarrollo con Express

Este frontend utiliza un servidor Express personalizado para desarrollo con logs detallados y control avanzado.

## 📋 Comandos Disponibles

### Desarrollo
```bash
# Servidor básico
npm run dev

# Servidor con auto-reload (requiere nodemon)
npm run dev:watch

# Servidor con debug
npm run dev:debug

# Verificar instalación
npm run check

# Tests básicos
npm run test
```

### Producción
```bash
# Servidor Python simple
npm start

# Servidor http-server
npm run serve
```

## 🔧 Características del Servidor de Desarrollo

### ✅ Logs Detallados
- Timestamp en cada request
- User-Agent tracking
- Método HTTP y URL
- Estado de respuestas

### ✅ Rutas de Monitoreo
- `GET /status` - Estado del servidor
- `GET /files` - Lista de archivos del proyecto
- `GET /logs` - Logs en tiempo real (SSE)

### ✅ CORS Configurado
- Permite requests desde cualquier origen
- Headers apropiados para desarrollo

### ✅ Cache Control
- Archivos estáticos con cache de 1 día
- ETags habilitados
- Last-Modified headers

### ✅ Manejo de Errores
- Captura de señales SIGINT/SIGTERM
- Manejo de errores no capturados
- Cierre graceful del servidor

## 📊 Monitoreo

### Estado del Servidor
```bash
curl http://localhost:8080/status
```

### Archivos del Proyecto
```bash
curl http://localhost:8080/files
```

### Logs en Tiempo Real
```bash
curl http://localhost:8080/logs
```

## 🛠️ Configuración

### Variables de Entorno
- `PORT` - Puerto del servidor (default: 8080)

### Archivos de Configuración
- `dev-config.js` - Configuración de desarrollo
- `dev-utils.js` - Utilidades de desarrollo

## 🔍 Debugging

### Con Node Inspector
```bash
npm run dev:debug
```
Luego abre Chrome en `chrome://inspect`

### Logs Detallados
El servidor muestra logs con emojis y colores para fácil identificación:
- 🔵 Info
- ✅ Success  
- ⚠️ Warning
- ❌ Error

## 📁 Estructura
```
fronted/
├── index.html          # Página principal
├── style.css           # Estilos
├── src/main.js         # JavaScript del frontend
├── server.js           # Servidor Express
├── dev-config.js       # Configuración
├── dev-utils.js        # Utilidades
├── package.json        # Dependencias y scripts
└── README-DEV.md       # Esta documentación
```

## 🌐 URLs de Desarrollo

- **Frontend**: http://localhost:8080
- **Estado**: http://localhost:8080/status
- **Archivos**: http://localhost:8080/files
- **Logs**: http://localhost:8080/logs

## 🔗 Integración con Backend

El frontend está configurado para conectarse al backend en:
- **Backend URL**: http://localhost:3000
- **API Endpoints**: /api/datos, /api/login, /api/exportar

## 💡 Tips de Desarrollo

1. **Usa `npm run dev:watch`** para auto-reload
2. **Monitorea `/status`** para verificar rendimiento
3. **Revisa `/files`** para verificar estructura
4. **Usa `/logs`** para debugging en tiempo real
5. **Ctrl+C** para cerrar el servidor gracefulmente