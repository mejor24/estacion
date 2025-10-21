// ==========================
// 🧪 SCRIPT DE PRUEBA DE CONEXIÓN
// ==========================


const API_URL = "http://localhost:3000/api";


async function testConnection() {
  console.log('🧪 Iniciando pruebas de conexión...\n');
 
  // Test 1: Verificar que el backend esté funcionando
  try {
    console.log('1️⃣ Probando conexión al backend...');
    const response = await fetch('http://localhost:3000/');
    if (response.ok) {
      const text = await response.text();
      console.log('✅ Backend funcionando:', text);
    } else {
      console.log('❌ Backend no responde correctamente:', response.status);
    }
  } catch (error) {
    console.log('❌ Error conectando al backend:', error.message);
    console.log('💡 Asegúrate de que el backend esté ejecutándose en el puerto 3000');
    return;
  }
 
  // Test 2: Verificar endpoint de datos
  try {
    console.log('\n2️⃣ Probando endpoint /api/datos...');
    const response = await fetch(`${API_URL}/datos`);
    if (response.ok) {
      const data = await response.json();
      console.log(`✅ Datos obtenidos: ${data.length} registros`);
      if (data.length > 0) {
        console.log('📊 Primer registro:', data[0]);
        console.log('📊 Columnas disponibles:', Object.keys(data[0]));
      } else {
        console.log('⚠️ No hay datos en la base de datos');
        console.log('💡 Verifica que el ESP32 esté enviando datos o inserta datos de prueba');
      }
    } else {
      console.log('❌ Error en endpoint de datos:', response.status);
    }
  } catch (error) {
    console.log('❌ Error obteniendo datos:', error.message);
  }
 
  // Test 3: Verificar endpoint de login
  try {
    console.log('\n3️⃣ Probando endpoint /api/login...');
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario: 'test', contrasena: 'test' })
    });
    console.log(`📊 Respuesta de login: ${response.status}`);
  } catch (error) {
    console.log('❌ Error en login:', error.message);
  }
 
  console.log('\n🏁 Pruebas completadas');
}


// Ejecutar si se llama directamente
if (typeof window === 'undefined') {
  // Node.js
  const fetch = require('node-fetch');
  testConnection();
} else {
  // Browser
  testConnection();
}




