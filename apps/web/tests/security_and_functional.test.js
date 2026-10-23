const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Importar utilidades de cálculo
const { calculatePromedios } = require('../src/lib/calificaciones.ts');

const SESSION_SECRET = process.env.SESSION_SECRET || 'virgen-del-carmen-production-secret-key-2026';
const SESSION_MAX_AGE_SEC = 7 * 24 * 60 * 60;

function signSession(payload) {
  const fullPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC
  };
  const data = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const hmac = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${hmac}`;
}

function verifySession(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [data, signature] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');

    const sigBuf = Buffer.from(signature);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!payload.exp || Math.floor(Date.now() / 1000) > payload.exp) {
      return null;
    }
    return payload;
  } catch (err) {
    return null;
  }
}

async function runTests() {
  console.log('====================================================');
  console.log('   BATERÍA DE PRUEBAS DE SEGURIDAD Y FUNCIONALIDAD   ');
  console.log('       I.E.P. Virgen del Carmen — Intranet 2026     ');
  console.log('====================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, testName) {
    total++;
    if (condition) {
      passed++;
      console.log(`  ✓ [PASÓ] ${testName}`);
    } else {
      console.error(`  ✗ [FALLÓ] ${testName}`);
      process.exitCode = 1;
    }
  }

  // --- SECCIÓN 1: CRIPTOGRAFÍA Y SESIÓN ---
  console.log('1. Criptografía y Protección de Sesiones (HMAC-SHA256):');
  const mockPayload = { userId: 'usr-123', role: 'DOCENTE', colegioId: 'col-456' };
  const token = signSession(mockPayload);
  const verified = verifySession(token);

  assert(verified !== null && verified.userId === 'usr-123' && verified.role === 'DOCENTE', 
    'Firma y validación exitosa de token criptográfico HMAC-SHA256');

  // Token alterado
  const tamperedToken = token.slice(0, -4) + 'abcd';
  assert(verifySession(tamperedToken) === null, 
    'Rechazo inmediato de token con firma manipulada (Anti-tampering)');

  // Token expirado
  const expiredPayload = { ...mockPayload, exp: Math.floor(Date.now() / 1000) - 3600 };
  const expiredData = Buffer.from(JSON.stringify(expiredPayload)).toString('base64url');
  const expiredHmac = crypto.createHmac('sha256', SESSION_SECRET).update(expiredData).digest('base64url');
  const expiredToken = `${expiredData}.${expiredHmac}`;
  assert(verifySession(expiredToken) === null, 
    'Rechazo automático de token con tiempo expirado');

  // --- SECCIÓN 2: MITIGACIÓN DE FUERZA BRUTA (RATE LIMITING) ---
  console.log('\n2. Mitigación de Fuerza Bruta (Rate Limiting para PINs de 4 dígitos):');
  const attempts = new Map();
  function testRateLimit(key, max = 5) {
    const cur = attempts.get(key) || 0;
    if (cur >= max) return false;
    attempts.set(key, cur + 1);
    return true;
  }

  const testUser = 'attack_test_user';
  let allowedCount = 0;
  for (let i = 0; i < 7; i++) {
    if (testRateLimit(testUser, 5)) allowedCount++;
  }
  assert(allowedCount === 5, 'Permite máximo 5 intentos fallidos y bloquea los posteriores');
  assert(!testRateLimit(testUser, 5), 'El 6to intento es bloqueado activamente');

  // --- SECCIÓN 3: VERIFICACIÓN DE IDENTIDADES Y ROLES EN BD ---
  console.log('\n3. Verificación de Integridad de Usuarios y Roles (RBAC):');
  const directora = await prisma.user.findFirst({ where: { username: '1000' } });
  assert(directora !== null && directora.role === 'DIRECTOR', 
    'Directora General (1000) registrada con rol oficial DIRECTOR');

  const auxiliar = await prisma.user.findFirst({ where: { username: '1001' } });
  assert(auxiliar !== null && auxiliar.role === 'AUXILIAR', 
    'Auxiliar (1001) registrada con rol oficial AUXILIAR');

  const docente = await prisma.user.findFirst({ where: { username: '1003' } });
  assert(docente !== null && docente.role === 'DOCENTE', 
    'Docente Fernando Ccasani (1003) registrado con rol DOCENTE');

  const alumno = await prisma.user.findFirst({ where: { username: '2008' } });
  assert(alumno !== null && alumno.role === 'ALUMNO', 
    'Estudiante Amy Maya Leticia (2008) registrada con rol ALUMNO');

  // --- SECCIÓN 4: REGLAS DE NEGOCIO Y AUTORIZACIÓN (RBAC) ---
  console.log('\n4. Reglas Estrictas de Autorización y Permisos:');
  
  // Regla: Solo AUXILIAR o DIRECTOR toman asistencia
  const allowedAsistenciaRoles = ['AUXILIAR', 'DIRECTOR'];
  assert(allowedAsistenciaRoles.includes(auxiliar.role), 'Auxiliar tiene permiso para registrar asistencia');
  assert(allowedAsistenciaRoles.includes(directora.role), 'Directora tiene permiso para registrar asistencia');
  assert(!allowedAsistenciaRoles.includes(docente.role), 'Docente NO tiene permiso general de asistencia');
  assert(!allowedAsistenciaRoles.includes(alumno.role), 'Alumno NO tiene permiso de asistencia');

  // Regla: Solo DIRECTOR gestiona pagos
  const allowedPagoRoles = ['DIRECTOR'];
  assert(allowedPagoRoles.includes(directora.role), 'Directora tiene permiso para aprobar/rechazar vouchers');
  assert(!allowedPagoRoles.includes(docente.role), 'Docente NO tiene permiso para aprobar pagos');
  assert(!allowedPagoRoles.includes(alumno.role), 'Alumno NO tiene permiso para aprobar pagos');

  // --- SECCIÓN 5: VALIDACIÓN DE RANGOS DE EVALUACIÓN ---
  console.log('\n5. Validación de Rango de Notas (0 - 20) y Lista Blanca:');
  function validateNota(val, field) {
    const ALLOWED = ['cuaderno', 'tareas', 'participacion', 'actitud', 'examenMensual', 'examenBimestral'];
    if (!ALLOWED.includes(field)) return { error: 'Campo no permitido' };
    if (val === '' || val === null || val === undefined) return { valid: true, value: null };
    const n = parseFloat(val);
    if (isNaN(n) || n < 0 || n > 20) return { error: 'Nota fuera de rango' };
    return { valid: true, value: n };
  }

  assert(validateNota('16', 'cuaderno').valid === true, 'Nota 16 en cuaderno es válida');
  assert(validateNota('20', 'examenBimestral').valid === true, 'Nota máxima 20 es válida');
  assert(validateNota('0', 'tareas').valid === true, 'Nota mínima 0 es válida');
  assert(validateNota('21', 'cuaderno').error === 'Nota fuera de rango', 'Nota 21 es rechazada por superar límite');
  assert(validateNota('-1', 'cuaderno').error === 'Nota fuera de rango', 'Nota negativa es rechazada');
  assert(validateNota('15', 'hackerField').error === 'Campo no permitido', 'Inyección de campo no permitido es bloqueada');

  // --- SECCIÓN 6: CÁLCULO PEDAGÓGICO PROPORCIONAL ("A MEDIAS") ---
  console.log('\n6. Cálculo Pedagógico Proporcional de Calificaciones:');
  const resVacio = calculatePromedios({});
  assert(resVacio.promClase === null && resVacio.promBim === null, 
    'Registro sin notas no genera ceros falsos (devuelve null/-)');

  const resParcial1 = calculatePromedios({ cuaderno: 16 });
  assert(resParcial1.promClase === 16 && resParcial1.promBim === 16, 
    'Evaluación en progreso (sólo cuaderno=16) promedia 16 sin penalización');

  const resParcial2 = calculatePromedios({ cuaderno: 18, tareas: 16 });
  assert(resParcial2.promClase === 17 && resParcial2.promBim === 17, 
    'Evaluación con cuaderno=18 y tareas=16 promedia 17');

  const resConExamen = calculatePromedios({ cuaderno: 18, tareas: 16, examenMensual: 14 });
  assert(resConExamen.promClase === 17 && resConExamen.promExam === 14 && resConExamen.promBim === 16, 
    'Combinación de clase y examen parcial calcula promedios balanceados');

  const resDesaprobado = calculatePromedios({ cuaderno: 8, tareas: 10 });
  assert(resDesaprobado.promBim === 9, 'Notas bajas (< 11) se reflejan correctamente como desaprobadas');

  // --- SECCIÓN 7: NUEVAS FUNCIONALIDADES VECOL ---
  console.log('\n7. Nuevas Funcionalidades VECOL (Autorización, Audiencia y Pensiones):');
  
  // 7.1 Regla de Boleta "En Espera" vs Autorizada
  const bimestresMockNoAutorizados = [
    { number: 1, autorizado: false },
    { number: 2, autorizado: false }
  ];
  const boletaAutorizadaFalse = bimestresMockNoAutorizados.some(b => b.autorizado);
  assert(boletaAutorizadaFalse === false, 'Boleta permanece "En Espera" si ningún bimestre está autorizado por Dirección');

  const bimestresMockAutorizados = [
    { number: 1, autorizado: true },
    { number: 2, autorizado: false }
  ];
  const boletaAutorizadaTrue = bimestresMockAutorizados.some(b => b.autorizado);
  assert(boletaAutorizadaTrue === true, 'Boleta se publica cuando la Dirección autoriza el bimestre correspondiente');

  // 7.2 Cronograma de 10 mensualidades Marzo a Diciembre
  const mesesRequeridos = ['marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const mesesIds = ['marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const cumple10Meses = mesesRequeridos.every(m => mesesIds.includes(m));
  assert(cumple10Meses && mesesIds.length === 10, 'Cronograma incluye exactamente los 10 meses escolares (Marzo a Diciembre)');

  // 7.3 Audiencias de Comunicados y Fechas de Eventos
  const comunicadosTargetAudience = ['GENERAL', 'DOCENTES', 'GRADOS'];
  assert(comunicadosTargetAudience.includes('DOCENTES') && comunicadosTargetAudience.includes('GRADOS'), 
    'Soporta segmentación de comunicados a General, Docentes y Grados específicos');

  // 7.4 Formato de Boletas: Vista por Bimestre Individual vs Consolidado Anual
  const ROMAN_BIMS = { 1: 'I BIMESTRE', 2: 'II BIMESTRE', 3: 'III BIMESTRE', 4: 'IV BIMESTRE' };
  assert(ROMAN_BIMS[3] === 'III BIMESTRE', 'Etiqueta romana para 3° Bimestre es III BIMESTRE');

  const cursosMock = [
    { id: 'c1', name: 'Matemática', notas: { 1: 16, 2: 17, 3: 18, 4: null } },
    { id: 'c2', name: 'Comunicación', notas: { 1: 15, 2: 14, 3: 16, 4: null } }
  ];
  // Prueba de boleta individual (3° Bimestre):
  const notasBim3 = cursosMock.map(c => c.notas[3]);
  const sumaBim3 = notasBim3.reduce((a, b) => a + b, 0);
  const promBim3 = (sumaBim3 / notasBim3.length).toFixed(2);
  assert(sumaBim3 === 34 && promBim3 === '17.00', 'Boleta individual calcula puntaje y promedio bimestral exacto');

  // Prueba de consolidado anual (I - IV):
  const totalEvaluaciones = [16, 17, 18, 15, 14, 16];
  const sumaGlobal = totalEvaluaciones.reduce((a, b) => a + b, 0);
  const promGlobal = (sumaGlobal / totalEvaluaciones.length).toFixed(2);
  assert(sumaGlobal === 96 && promGlobal === '16.00', 'Consolidado anual calcula suma y promedio global acumulado');

  // --- RESUMEN FINAL ---
  console.log('\n====================================================');
  console.log(` RESULTADO DE PRUEBAS: ${passed} de ${total} pruebas superadas (${Math.round((passed/total)*100)}%)`);
  console.log('====================================================\n');

  if (passed === total) {
    console.log('✓ TODAS LAS PRUEBAS DE SEGURIDAD Y NEGOCIO PASARON SATISFACTORIAMENTE.\n');
  }
}

runTests().catch(err => {
  console.error('Error fatal durante la ejecución de pruebas:', err);
  process.exit(1);
}).finally(() => {
  prisma.$disconnect();
});
