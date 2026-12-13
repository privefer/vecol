const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed de producción para VECOL...');

  // Verificar si ya existe el colegio
  const existingColegio = await prisma.colegio.findUnique({
    where: { slug: 'virgen-del-carmen' }
  });

  if (existingColegio) {
    console.log('✅ Colegio ya existe, omitiendo creación');
    return;
  }

  // Crear colegio desde variables de entorno
  const colegio = await prisma.colegio.create({
    data: {
      slug: process.env.COLEGIO_SLUG || 'virgen-del-carmen',
      nombre: process.env.COLEGIO_NOMBRE || 'I.E.P. Virgen del Carmen',
      lema: process.env.COLEGIO_LEMA || 'El líder no nace, se hace...',
      direccion: process.env.COLEGIO_DIRECCION || 'Av. Víctor Malásquez Mz. I Lote 2 – Pachacámac',
      telefono: process.env.COLEGIO_TELEFONO || '946560837',
      email: process.env.COLEGIO_EMAIL || 'ivc_167@hotmail.com',
      colorPrincipal: process.env.COLEGIO_COLOR_PRINCIPAL || '#7A4B29',
      colorSecundario: process.env.COLEGIO_COLOR_SECUNDARIO || '#E8C28A',
    }
  });

  console.log(`✅ Colegio creado: ${colegio.nombre} (${colegio.slug})`);

  // Crear periodo activo
  const anioActual = new Date().getFullYear();
  const periodo = await prisma.periodo.create({
    data: {
      year: anioActual,
      active: true,
      colegioId: colegio.id
    }
  });

  console.log(`✅ Periodo ${anioActual} creado y activado`);

  // Crear bimestres
  for (let i = 1; i <= 4; i++) {
    await prisma.bimestre.create({
      data: {
        number: i,
        periodoId: periodo.id,
        autorizado: false
      }
    });
  }
  console.log('✅ 4 Bimestres creados');

  // Crear grados
  const gradosNombres = [
    'Inicial', '1ro Primaria', '2do Primaria', '3ro Primaria', '4to Primaria',
    'Pre Secundaria', '1ro Secundaria', '2do Secundaria', '3ro Secundaria', '4to Secundaria', '5to Secundaria'
  ];

  const grados = {};
  for (const nombre of gradosNombres) {
    const grado = await prisma.grado.create({
      data: { nombre, colegioId: colegio.id }
    });
    grados[nombre] = grado;
    
    // Crear sección A por defecto
    await prisma.seccion.create({
      data: { nombre: 'A', gradoId: grado.id }
    });
  }
  console.log(`✅ ${gradosNombres.length} grados y secciones creados`);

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

  for (const m of mensualidades) {
    const fechaVencimiento = new Date(m.anio, m.mes, 5, 23, 59, 59);
    const fechaLimitePago = new Date(m.anio, m.mes, 5, 23, 59, 59);

    const config = await prisma.configuracionMensualidad.create({
      data: {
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

    await prisma.periodoPago.create({
      data: {
        colegioId: colegio.id,
        configuracionMensualidadId: config.id,
        mes: m.mes,
        anio: m.anio,
        estado: 'ABIERTO'
      }
    });

    console.log(`  ✅ ${config.concepto} - S/. ${config.monto}`);
  }

  // Matrícula 2026 (Enero)
  const matriculaConfig = await prisma.configuracionMensualidad.create({
    data: {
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

  await prisma.periodoPago.create({
    data: {
      colegioId: colegio.id,
      configuracionMensualidadId: matriculaConfig.id,
      mes: 1,
      anio: 2026,
      estado: 'ABIERTO'
    }
  });
  console.log(`  ✅ ${matriculaConfig.concepto} - S/. ${matriculaConfig.monto}`);

  console.log('\\n✅ Seed de producción completado exitosamente!');
  console.log('\\n📋 Próximos pasos:');
  console.log('  1. Crear usuarios (Director, Auxiliar, Docentes, Alumnos) via panel o script');
  console.log('  2. Asignar matrículas a alumnos');
  console.log('  3. Asignar cursos a docentes');
  console.log('  4. Configurar CRON_SECRET en variables de entorno para suspensión automática');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });