import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// Este endpoint debe ser llamado por un cron job externo (Railway Cron, GitHub Actions, etc.)
// Se recomienda ejecutar día 6 de cada mes a las 00:05 America/Lima

// Clave secreta para proteger el endpoint (configurar en Railway Cron)
const CRON_SECRET = process.env.CRON_SECRET;

export async function GET(request: Request) {
  // Verificar autenticación del cron job
  const authHeader = request.headers.get('authorization');
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Obtener zona horaria America/Lima
    const ahora = new Date();
    const limaTime = new Date(ahora.toLocaleString('en-US', { timeZone: 'America/Lima' }));
    
    // Procesar el mes anterior (ej: si hoy es 6 de abril, procesar marzo)
    const mesProcesar = limaTime.getMonth(); // 0-indexed
    const anioProcesar = limaTime.getFullYear();
    
    const mesAnterior = mesProcesar === 0 ? 12 : mesProcesar;
    const anioAnterior = mesProcesar === 0 ? anioProcesar - 1 : anioProcesar;

    console.log(`[Cron Suspensión] Iniciando para ${mesAnterior}/${anioAnterior} desde ${limaTime.toISOString()}`);

    // Obtener todos los colegios activos
    const colegios = await prisma.colegio.findMany({
      where: { 
        periodosPago: {
          some: { mes: mesAnterior, anio: anioAnterior, estado: 'ABIERTO' }
        }
      },
      include: { periodosPago: true }
    });

    let totalSuspendidos = 0;
    let totalConPago = 0;
    let totalConPendiente = 0;
    let totalYaSuspendidos = 0;
    const resultados = [];

    for (const colegio of colegios) {
      // Obtener PeriodoPago con configuracionMensualidad incluida
      const periodoPago = await prisma.periodoPago.findFirst({
        where: {
          colegioId: colegio.id,
          mes: mesAnterior,
          anio: anioAnterior,
          estado: 'ABIERTO'
        },
        include: { configuracionMensualidad: true }
      });

      if (!periodoPago || !periodoPago.configuracionMensualidad?.activo) {
        continue;
      }

      // Obtener todos los alumnos del colegio
      const alumnos = await prisma.user.findMany({
        where: { role: 'ALUMNO', colegioId: colegio.id }
      });

      let suspendidos = 0;
      let conPagoAprobado = 0;
      let conPagoPendiente = 0;
      let yaSuspendidos = 0;

      for (const alumno of alumnos) {
        // Verificar si ya está suspendido para este período
        const suspensionExistente = await prisma.suspensionAlumno.findUnique({
          where: {
            alumnoId_periodoPagoId: {
              alumnoId: alumno.id,
              periodoPagoId: periodoPago.id
            }
          }
        });

        if (suspensionExistente?.activa) {
          yaSuspendidos++;
          continue;
        }

        // Buscar pago aprobado para este período
        const pagoAprobado = await prisma.pago.findFirst({
          where: {
            alumnoId: alumno.id,
            periodoPagoId: periodoPago.id,
            estado: 'APROBADO'
          }
        });

        if (pagoAprobado) {
          conPagoAprobado++;
          continue;
        }

        // Buscar pago pendiente de validación
        const pagoPendiente = await prisma.pago.findFirst({
          where: {
            alumnoId: alumno.id,
            periodoPagoId: periodoPago.id,
            estado: 'PENDIENTE_VALIDACION'
          }
        });

        if (pagoPendiente) {
          conPagoPendiente++;
          continue;
        }

        // No tiene pago válido -> SUSPENDER
        await prisma.$transaction(async (tx) => {
          await tx.suspensionAlumno.create({
            data: {
              alumnoId: alumno.id,
              periodoPagoId: periodoPago.id,
              motivo: `Pago no aprobado para ${periodoPago.configuracionMensualidad?.concepto || `mes ${mesAnterior}/${anioAnterior}`}`,
              activa: true
            }
          });

          await tx.historialPago.create({
            data: {
              usuarioId: alumno.id,
              accion: 'SUSPENDIDO',
              estadoAnterior: 'SIN_PAGO',
              estadoNuevo: 'SUSPENDIDO',
              descripcion: `Suspensión automática por falta de pago: ${periodoPago.configuracionMensualidad?.concepto || `mes ${mesAnterior}/${anioAnterior}`}`
            }
          });
        });

        suspendidos++;
      }

      totalSuspendidos += suspendidos;
      totalConPago += conPagoAprobado;
      totalConPendiente += conPagoPendiente;
      totalYaSuspendidos += yaSuspendidos;

      resultados.push({
        colegio: colegio.nombre,
        periodo: `${mesAnterior}/${anioAnterior}`,
        suspendidos,
        conPagoAprobado,
        conPagoPendiente,
        yaSuspendidos,
        totalAlumnos: alumnos.length
      });
    }

    const resumen = {
      timestamp: new Date().toISOString(),
      zonaHoraria: 'America/Lima',
      mesProcesado: `${mesAnterior}/${anioAnterior}`,
      totalSuspendidos,
      totalConPagoAprobado: totalConPago,
      totalConPagoPendiente: totalConPendiente,
      totalYaSuspendidos,
      detallePorColegio: resultados
    };

    console.log('[Cron Suspensión] Completado:', JSON.stringify(resumen, null, 2));

    return NextResponse.json({
      success: true,
      message: `Proceso de suspensión completado para ${mesAnterior}/${anioAnterior}`,
      data: resumen
    });

  } catch (error) {
    console.error('[Cron Suspensión] Error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Error interno',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}