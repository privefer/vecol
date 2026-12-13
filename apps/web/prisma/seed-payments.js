const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Iniciando seed de configuración de pagos...");

  // Obtener el colegio
  const colegio = await prisma.colegio.findFirst({
    where: { slug: 'virgen-del-carmen' }
  });

  if (!colegio) {
    console.error("❌ No se encontró el colegio");
    return;
  }

  console.log(`✅ Colegio encontrado: ${colegio.nombre}`);

  // Obtener el periodo activo
  const periodoActivo = await prisma.periodo.findFirst({
    where: { colegioId: colegio.id, active: true }
  });

  if (!periodoActivo) {
    console.error("❌ No hay periodo activo");
    return;
  }

  console.log(`✅ Periodo activo: ${periodoActivo.year}`);

  // Configuración de mensualidades 2026 (Marzo a Diciembre)
  const mensualidades = [
    { mes: 3, anio: 2026, concepto: 'Pensión Marzo 2026', monto: 280.00 },
    { mes: 4, anio: 2026, concepto: 'Pensión Abril 2026', monto: 280.00 },
    { mes: 5, anio: 2026, concepto: 'Pensión Mayo 2026', monto: 280.00 },
    { mes: 6, anio: 2026, concepto: 'Pensión Junio 2026', monto: 280.00 },
    { mes: 7, anio: 2026, concepto: 'Pensión Julio 2026', monto: 280.00 },
    { mes: 8, anio: 2026, concepto: 'Pensión Agosto 2026', monto: 280.00 },
    { mes: 9, anio: 2026, concepto: 'Pensión Setiembre 2026', monto: 280.00 },
    { mes: 10, anio: 2026, concepto: 'Pensión Octubre 2026', monto: 280.00 },
    { mes: 11, anio: 2026, concepto: 'Pensión Noviembre 2026', monto: 280.00 },
    { mes: 12, anio: 2026, concepto: 'Pensión Diciembre 2026', monto: 280.00 },
  ];

  console.log("📝 Creando configuraciones de mensualidad...");
  
  for (const m of mensualidades) {
    // Calcular fecha de vencimiento (día 5 del mes siguiente a las 23:59:59)
    const fechaVencimiento = new Date(m.anio, m.mes, 5, 23, 59, 59); // Día 5 del mes actual
    const fechaLimitePago = new Date(m.anio, m.mes, 5, 23, 59, 59); // Día 5 inclusive

    const config = await prisma.configuracionMensualidad.upsert({
      where: {
        colegioId_mes_anio: {
          colegioId: colegio.id,
          mes: m.mes,
          anio: m.anio
        }
      },
      update: {
        concepto: m.concepto,
        monto: m.monto,
        fechaVencimiento,
        fechaLimitePago,
        activo: true
      },
      create: {
        colegioId: colegio.id,
        mes: m.mes,
        anio: m.anio,
        concepto: m.concepto,
        monto: m.monto,
        fechaVencimiento,
        fechaLimitePago,
        activo: true
      }
    });

    console.log(`  ✅ ${config.concepto} - S/. ${config.monto} - Vence: ${fechaVencimiento.toLocaleDateString('es-PE')}`);

    // Crear PeriodoPago correspondiente
    await prisma.periodoPago.upsert({
      where: {
        colegioId_mes_anio: {
          colegioId: colegio.id,
          mes: m.mes,
          anio: m.anio
        }
      },
      update: {
        configuracionMensualidadId: config.id,
        estado: 'ABIERTO'
      },
      create: {
        colegioId: colegio.id,
        configuracionMensualidadId: config.id,
        mes: m.mes,
        anio: m.anio,
        estado: 'ABIERTO'
      }
    });
  }

  // También crear configuración para Matrícula 2026 (Enero/Febrero)
  const matriculaConfig = await prisma.configuracionMensualidad.upsert({
    where: {
      colegioId_mes_anio: {
        colegioId: colegio.id,
        mes: 1,
        anio: 2026
      }
    },
    update: {
      concepto: 'Matrícula 2026',
      monto: 350.00,
      fechaVencimiento: new Date(2026, 2, 5, 23, 59, 59), // 5 de marzo
      fechaLimitePago: new Date(2026, 2, 5, 23, 59, 59),
      activo: true
    },
    create: {
      colegioId: colegio.id,
      mes: 1,
      anio: 2026,
      concepto: 'Matrícula 2026',
      monto: 350.00,
      fechaVencimiento: new Date(2026, 2, 5, 23, 59, 59),
      fechaLimitePago: new Date(2026, 2, 5, 23, 59, 59),
      activo: true
    }
  });

  await prisma.periodoPago.upsert({
    where: {
      colegioId_mes_anio: {
        colegioId: colegio.id,
        mes: 1,
        anio: 2026
      }
    },
    update: {
      configuracionMensualidadId: matriculaConfig.id,
      estado: 'ABIERTO'
    },
    create: {
      colegioId: colegio.id,
      configuracionMensualidadId: matriculaConfig.id,
      mes: 1,
      anio: 2026,
      estado: 'ABIERTO'
    }
  });

  console.log(`  ✅ ${matriculaConfig.concepto} - S/. ${matriculaConfig.monto}`);

  // Actualizar pagos existentes para vincularlos con PeriodoPago
  console.log("🔗 Vinculando pagos existentes con PeriodoPago...");
  
  const pagosExistentes = await prisma.pago.findMany({
    where: { periodoPagoId: null }
  });

  for (const pago of pagosExistentes) {
    // Determinar mes/año basado en el concepto
    let mes = 3, anio = 2026;
    if (pago.concepto.toLowerCase().includes('marzo')) { mes = 3; anio = 2026; }
    else if (pago.concepto.toLowerCase().includes('abril')) { mes = 4; anio = 2026; }
    else if (pago.concepto.toLowerCase().includes('mayo')) { mes = 5; anio = 2026; }
    else if (pago.concepto.toLowerCase().includes('junio')) { mes = 6; anio = 2026; }
    else if (pago.concepto.toLowerCase().includes('julio')) { mes = 7; anio = 2026; }
    else if (pago.concepto.toLowerCase().includes('agosto')) { mes = 8; anio = 2026; }
    else if (pago.concepto.toLowerCase().includes('setiembre') || pago.concepto.toLowerCase().includes('septiembre')) { mes = 9; anio = 2026; }
    else if (pago.concepto.toLowerCase().includes('octubre')) { mes = 10; anio = 2026; }
    else if (pago.concepto.toLowerCase().includes('noviembre')) { mes = 11; anio = 2026; }
    else if (pago.concepto.toLowerCase().includes('diciembre')) { mes = 12; anio = 2026; }
    else if (pago.concepto.toLowerCase().includes('matrícula') || pago.concepto.toLowerCase().includes('matricula')) { mes = 1; anio = 2026; }

    const periodoPago = await prisma.periodoPago.findFirst({
      where: { colegioId: colegio.id, mes, anio }
    });

    if (periodoPago) {
      await prisma.pago.update({
        where: { id: pago.id },
        data: { periodoPagoId: periodoPago.id }
      });
      console.log(`  ✅ Pago ${pago.id} vinculado a ${mes}/${anio}`);
    }
  }

  // Crear historial para pagos existentes
  console.log("📜 Creando historial para pagos existentes...");
  for (const pago of pagosExistentes) {
    await prisma.historialPago.create({
      data: {
        pagoId: pago.id,
        usuarioId: pago.alumnoId,
        accion: 'CREADO',
        estadoAnterior: null,
        estadoNuevo: pago.estado,
        descripcion: `Pago registrado inicialmente: ${pago.concepto}`
      }
    });

    if (pago.estado === 'APROBADO' && pago.fechaAprob) {
      await prisma.historialPago.create({
        data: {
          pagoId: pago.id,
          usuarioId: pago.alumnoId,
          accion: 'APROBADO',
          estadoAnterior: 'PENDIENTE_VALIDACION',
          estadoNuevo: 'APROBADO',
          descripcion: `Pago aprobado automáticamente (migración)`
        }
      });
    }
  }

  console.log("✅ Seed de configuración de pagos completado!");
}

main()
  .catch(e => {
    console.error("❌ Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });