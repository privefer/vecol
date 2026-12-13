"use server"

import prisma from '../lib/prisma';
import { 
  createSessionCookie, 
  destroySessionCookie, 
  requireAuth, 
  requireRoles, 
  checkRateLimit, 
  recordFailedAttempt, 
  resetRateLimit 
} from '../lib/auth';

const ALLOWED_NOTA_FIELDS = [
  'cuaderno', 
  'tareas', 
  'participacion', 
  'actitud', 
  'examenMensual', 
  'examenBimestral'
] as const;

const ALLOWED_ASISTENCIA_ESTADOS = ['P', 'T', 'F', 'J'] as const;

/**
 * Iniciar sesión con protección de tasa contra fuerza bruta y cookies firmadas
 */
export async function login(username: string, password: string, colegioSlug?: string) {
  const cleanUsername = String(username || '').trim();
  const cleanPassword = String(password || '').trim();

  // 1. Verificar bloqueo por fuerza bruta
  const rateLimit = checkRateLimit(cleanUsername);
  if (!rateLimit.allowed) {
    return { 
      error: `Demasiados intentos fallidos. Por seguridad, espere ${rateLimit.waitSeconds} segundos.` 
    };
  }

  // 2. Buscar usuario en base de datos
  const whereClause: any = { username: cleanUsername, password: cleanPassword };
  if (colegioSlug) {
    whereClause.colegio = { slug: colegioSlug };
  }

  const user = await prisma.user.findFirst({
    where: whereClause,
    include: { colegio: true }
  });

  if (!user) {
    recordFailedAttempt(cleanUsername);
    return { error: 'Usuario o contraseña incorrectos.' };
  }

  // 3. Limpiar contador de intentos y emitir sesión segura
  resetRateLimit(cleanUsername);
  await createSessionCookie({
    userId: user.id,
    role: user.role,
    colegioId: user.colegioId
  });

  return { success: true };
}

/**
 * Cerrar sesión eliminando las cookies seguras
 */
export async function logout() {
  await destroySessionCookie();
  return { success: true };
}

/**
 * Registrar comunicado oficial multidestinatario y/o evento de calendario
 */
export async function addComunicado(
  title: string, 
  content: string, 
  gradoIds?: string[] | string,
  targetAudience: 'GENERAL' | 'DOCENTES' | 'GRADOS' = 'GENERAL',
  fechaEvento?: string
) {
  try {
    const user = await requireRoles(['DIRECTOR', 'AUXILIAR', 'DOCENTE']);
    
    const cleanTitle = String(title || '').trim();
    const cleanContent = String(content || '').trim();
    const cleanFecha = fechaEvento ? String(fechaEvento).trim() : null;

    if (!cleanTitle || cleanTitle.length > 200) {
      return { error: 'El título es obligatorio y no debe superar 200 caracteres.' };
    }
    if (!cleanContent || cleanContent.length > 5000) {
      return { error: 'El contenido es obligatorio y no debe superar 5000 caracteres.' };
    }

    // 1. Exclusivo para docentes
    if (targetAudience === 'DOCENTES') {
      await prisma.comunicado.create({
        data: { 
          title: cleanTitle, 
          content: cleanContent, 
          authorId: user.id,
          colegioId: user.colegioId,
          gradoId: null,
          imageUrl: 'TARGET:DOCENTES',
          fechaEvento: cleanFecha
        }
      });
      return { success: true };
    }

    // 2. Para grados específicos (uno o varios)
    if (targetAudience === 'GRADOS') {
      const gList = Array.isArray(gradoIds) ? gradoIds : (gradoIds ? [gradoIds] : []);
      if (gList.length === 0) {
        return { error: 'Selecciona al menos un grado destinatario.' };
      }
      for (const gid of gList) {
        await prisma.comunicado.create({
          data: { 
            title: cleanTitle, 
            content: cleanContent, 
            authorId: user.id,
            colegioId: user.colegioId,
            gradoId: gid,
            imageUrl: 'TARGET:GRADOS',
            fechaEvento: cleanFecha
          }
        });
      }
      return { success: true };
    }

    // 3. General (Toda la comunidad)
    await prisma.comunicado.create({
      data: { 
        title: cleanTitle, 
        content: cleanContent, 
        authorId: user.id,
        colegioId: user.colegioId,
        gradoId: null,
        imageUrl: 'TARGET:GENERAL',
        fechaEvento: cleanFecha
      }
    });
    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al publicar comunicado.' };
  }
}

/**
 * Guardar nota de evaluación con RBAC y validación estricta de rango (0-20)
 */
export async function saveNota(
  matriculaId: string, 
  cursoId: string, 
  bimestreNumber: number, 
  field: string, 
  value: string
) {
  try {
    // 1. Autorización: sólo DOCENTE o DIRECTOR
    const user = await requireRoles(['DOCENTE', 'DIRECTOR']);

    // 2. Si es DOCENTE, verificar que tenga asignado el curso
    if (user.role === 'DOCENTE') {
      const docenteAsignado = await prisma.cursoDocente.findUnique({
        where: { cursoId_userId: { cursoId, userId: user.id } }
      });
      if (!docenteAsignado) {
        return { error: 'Acceso denegado: no estás asignado como docente de este curso.' };
      }
    }

    // 3. Validar campo permitido
    if (!ALLOWED_NOTA_FIELDS.includes(field as any)) {
      return { error: 'Campo de evaluación no válido.' };
    }

    // 4. Validar rango numérico si tiene valor
    let parsedValue: number | null = null;
    if (value !== '' && value !== null && value !== undefined) {
      const num = parseFloat(value);
      if (isNaN(num) || num < 0 || num > 20) {
        return { error: 'La nota debe ser un número entre 0 y 20.' };
      }
      parsedValue = Math.round(num * 10) / 10;
    }

    // 5. Validar bimestre activo o crearlo
    let bimestre = await prisma.bimestre.findFirst({ 
      where: { number: bimestreNumber } 
    });
    
    if (!bimestre) {
      const periodo = await prisma.periodo.findFirst({ where: { active: true } });
      if (!periodo) return { error: 'Período académico no activo.' };
      bimestre = await prisma.bimestre.create({
        data: { number: bimestreNumber, periodoId: periodo.id }
      });
    }

    // 6. Guardar en BD
    const existing = await prisma.registroNotas.findUnique({
      where: { 
        matriculaId_cursoId_bimestreId: { 
          matriculaId, 
          cursoId, 
          bimestreId: bimestre.id 
        } 
      }
    });

    if (existing) {
      await prisma.registroNotas.update({
        where: { id: existing.id },
        data: { [field]: parsedValue }
      });
    } else {
      await prisma.registroNotas.create({
        data: {
          matriculaId,
          cursoId,
          bimestreId: bimestre.id,
          [field]: parsedValue
        }
      });
    }

    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al guardar calificación.' };
  }
}

/**
 * Guardar asistencia individual (Exclusivo para AUXILIAR o DIRECTOR)
 */
export async function saveAsistencia(
  matriculaId: string, 
  cursoId: string, 
  fecha: string, 
  estado: string,
  observacion?: string
) {
  try {
    await requireRoles(['AUXILIAR', 'DIRECTOR']);

    if (!ALLOWED_ASISTENCIA_ESTADOS.includes(estado as any)) {
      return { error: 'Estado de asistencia inválido (valores permitidos: P, T, F, J).' };
    }

    const existing = await prisma.asistencia.findUnique({
      where: { matriculaId_cursoId_fecha: { matriculaId, cursoId, fecha } }
    });

    if (existing) {
      await prisma.asistencia.update({
        where: { id: existing.id },
        data: { estado, observacion: observacion || null }
      });
    } else {
      await prisma.asistencia.create({
        data: { matriculaId, cursoId, fecha, estado, observacion: observacion || null }
      });
    }
    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al guardar asistencia.' };
  }
}

/**
 * Marcar asistencia en lote a toda el aula (Exclusivo para AUXILIAR o DIRECTOR)
 */
export async function marcarTodosAsistencia(
  matriculaIds: string[], 
  cursoId: string, 
  fecha: string, 
  estado: string
) {
  try {
    await requireRoles(['AUXILIAR', 'DIRECTOR']);

    if (!ALLOWED_ASISTENCIA_ESTADOS.includes(estado as any)) {
      return { error: 'Estado de asistencia inválido.' };
    }

    for (const mId of matriculaIds) {
      await prisma.asistencia.upsert({
        where: { matriculaId_cursoId_fecha: { matriculaId: mId, cursoId, fecha } },
        update: { estado },
        create: { matriculaId: mId, cursoId, fecha, estado }
      });
    }
    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al marcar asistencia masiva.' };
  }
}

/**
 * Crear tarea o publicación en el aula virtual (DOCENTE o DIRECTOR)
 */
export async function createPublicacion(
  cursoId: string, 
  title: string, 
  content: string,
  dueDateStr?: string
) {
  try {
    const user = await requireRoles(['DOCENTE', 'DIRECTOR']);

    if (user.role === 'DOCENTE') {
      const docenteAsignado = await prisma.cursoDocente.findUnique({
        where: { cursoId_userId: { cursoId, userId: user.id } }
      });
      if (!docenteAsignado) {
        return { error: 'No tienes permisos para crear publicaciones en este curso.' };
      }
    }

    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) return { error: 'El título de la tarea es obligatorio.' };

    const dueDate = dueDateStr ? new Date(dueDateStr) : null;
    await prisma.publicacion.create({
      data: {
        cursoId,
        title: cleanTitle,
        content: content || '',
        type: "TAREA",
        dueDate
      }
    });
    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al crear publicación.' };
  }
}

/**
 * Subir entrega de tarea (Exclusivo para ALUMNO)
 */
export async function uploadTarea(
  publicacionId: string, 
  content: string, 
  fileUrl?: string
) {
  try {
    const user = await requireRoles(['ALUMNO']);

    await prisma.entrega.upsert({
      where: { publicacionId_userId: { publicacionId, userId: user.id } },
      update: { 
        content: content || '', 
        fileUrl: fileUrl || null,
        submittedAt: new Date(),
        status: 'ENTREGADO'
      },
      create: {
        publicacionId,
        userId: user.id,
        content: content || '',
        fileUrl: fileUrl || null,
        status: 'ENTREGADO'
      }
    });
    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al enviar tarea.' };
  }
}

/**
 * Calificar entrega de tarea de un alumno (DOCENTE o DIRECTOR)
 */
export async function calificarEntrega(
  entregaId: string, 
  score: number, 
  feedback: string
) {
  try {
    await requireRoles(['DOCENTE', 'DIRECTOR']);

    const numScore = parseFloat(String(score));
    if (isNaN(numScore) || numScore < 0 || numScore > 20) {
      return { error: 'La calificación debe estar entre 0 y 20.' };
    }

    await prisma.entrega.update({
      where: { id: entregaId },
      data: {
        score: Math.round(numScore * 10) / 10,
        feedback: feedback || '',
        status: 'CALIFICADO'
      }
    });
    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al calificar entrega.' };
  }
}

/**
 * Enviar mensaje entre miembros de la comunidad escolar
 */
export async function sendMessage(receiverId: string, content: string) {
  try {
    const user = await requireAuth();

    const cleanContent = String(content || '').trim();
    if (!cleanContent || cleanContent.length > 2000) {
      return { error: 'El mensaje debe tener entre 1 y 2000 caracteres.' };
    }

    await prisma.mensaje.create({
      data: { 
        senderId: user.id, 
        receiverId, 
        content: cleanContent 
      }
    });
    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al enviar mensaje.' };
  }
}

/**
 * Emisión de comunicado docente por grado: al aula completa o a un alumno específico
 */
export async function sendDocenteComunicado(
  gradoId: string, 
  title: string, 
  content: string, 
  alumnoId?: string
) {
  try {
    const user = await requireRoles(['DOCENTE', 'DIRECTOR']);
    const cleanTitle = String(title || '').trim();
    const cleanContent = String(content || '').trim();

    if (!cleanContent) {
      return { error: 'El contenido del comunicado o mensaje es obligatorio.' };
    }

    if (alumnoId) {
      // 1. Envío a un alumno en particular
      const fullMsg = cleanTitle ? `[${cleanTitle}] ${cleanContent}` : cleanContent;
      await prisma.mensaje.create({
        data: {
          senderId: user.id,
          receiverId: alumnoId,
          content: fullMsg
        }
      });
      return { success: true };
    } else {
      // 2. Envío a todo el salón (crea Comunicado de grado y mensajes en cuaderno de control)
      const fullTitle = cleanTitle || 'Comunicado del Docente';
      await prisma.comunicado.create({
        data: {
          title: fullTitle,
          content: cleanContent,
          authorId: user.id,
          gradoId: gradoId,
          colegioId: user.colegioId,
          imageUrl: 'TARGET:GRADOS'
        }
      });

      // Notificar a todos los alumnos matriculados en ese grado
      const matriculas = await prisma.matricula.findMany({
        where: { gradoId }
      });

      if (matriculas.length > 0) {
        await prisma.mensaje.createMany({
          data: matriculas.map(m => ({
            senderId: user.id,
            receiverId: m.userId,
            content: `📢 [${fullTitle}] ${cleanContent}`
          }))
        });
      }

      return { success: true };
    }
  } catch (err: any) {
    return { error: err.message || 'Error al emitir comunicado docente.' };
  }
}

/**
 * Autorización y publicación de boleta de notas por bimestre (Exclusivo DIRECTOR)
 */
export async function toggleAutorizarBimestre(bimestreId: string, autorizado: boolean) {
  try {
    await requireRoles(['DIRECTOR']);
    await prisma.bimestre.update({
      where: { id: bimestreId },
      data: { autorizado: Boolean(autorizado) }
    });
    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al actualizar autorización del bimestre.' };
  }
}

/**
 * Autorización masiva de todos los bimestres del periodo activo
 */
export async function toggleAutorizarTodasBoletas(periodoId: string, autorizado: boolean) {
  try {
    await requireRoles(['DIRECTOR']);
    await prisma.bimestre.updateMany({
      where: { periodoId },
      data: { autorizado: Boolean(autorizado) }
    });
    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al actualizar autorización general.' };
  }
}

// ============================================
// NUEVAS FUNCIONES PARA MÓDULO DE PAGOS PROFESIONALIZADO
// ============================================

const ALLOWED_PAGO_ESTADOS = ['PENDIENTE_PAGO', 'PENDIENTE_VALIDACION', 'APROBADO', 'RECHAZADO', 'VENCIDO'] as const;
const ALLOWED_PAGO_METODOS = ['YAPE', 'PLIN', 'TRANSFERENCIA', 'EFECTIVO'] as const;

/**
 * Generar código de verificación único para evitar doble contabilización
 */
function generarCodigoVerificacion(alumnoId: string, concepto: string, numeroOperacion: string): string {
  const crypto = require('crypto');
  const data = `${alumnoId}-${concepto}-${numeroOperacion}-${Date.now()}`;
  return crypto.createHash('sha256').update(data).digest('hex').substring(0, 32);
}

/**
 * Registrar pago de pensión por parte del alumno (con validación de duplicados)
 */
export async function registrarPago(
  concepto: string, 
  monto: number, 
  metodo: string, 
  numeroOperacion: string, 
  voucherUrl: string
) {
  try {
    const user = await requireRoles(['ALUMNO']);

    const numMonto = parseFloat(String(monto));
    if (isNaN(numMonto) || numMonto <= 0) {
      return { error: 'El monto ingresado debe ser mayor a 0.' };
    }

    if (!ALLOWED_PAGO_METODOS.includes(metodo as any)) {
      return { error: 'Método de pago no válido.' };
    }

    // Buscar el PeriodoPago correspondiente al concepto
    let mes = 3, anio = 2026;
    if (concepto.toLowerCase().includes('marzo')) { mes = 3; anio = 2026; }
    else if (concepto.toLowerCase().includes('abril')) { mes = 4; anio = 2026; }
    else if (concepto.toLowerCase().includes('mayo')) { mes = 5; anio = 2026; }
    else if (concepto.toLowerCase().includes('junio')) { mes = 6; anio = 2026; }
    else if (concepto.toLowerCase().includes('julio')) { mes = 7; anio = 2026; }
    else if (concepto.toLowerCase().includes('agosto')) { mes = 8; anio = 2026; }
    else if (concepto.toLowerCase().includes('setiembre') || concepto.toLowerCase().includes('septiembre')) { mes = 9; anio = 2026; }
    else if (concepto.toLowerCase().includes('octubre')) { mes = 10; anio = 2026; }
    else if (concepto.toLowerCase().includes('noviembre')) { mes = 11; anio = 2026; }
    else if (concepto.toLowerCase().includes('diciembre')) { mes = 12; anio = 2026; }
    else if (concepto.toLowerCase().includes('matrícula') || concepto.toLowerCase().includes('matricula')) { mes = 1; anio = 2026; }

    const periodoPago = await prisma.periodoPago.findFirst({
      where: { colegioId: user.colegioId, mes, anio }
    });

    // Verificar duplicado por código de verificación
    const codigoVerificacion = generarCodigoVerificacion(user.id, concepto, numeroOperacion);
    const pagoExistente = await prisma.pago.findFirst({
      where: { 
        codigoVerificacion,
        estado: { in: ['APROBADO', 'PENDIENTE_VALIDACION'] }
      }
    });

    if (pagoExistente) {
      return { error: 'Ya existe un pago aprobado o en validación para esta operación. No se puede duplicar.' };
    }

    // Verificar si ya hay un pago pendiente para el mismo concepto y alumno
    const pagoPendiente = await prisma.pago.findFirst({
      where: {
        alumnoId: user.id,
        concepto,
        estado: { in: ['PENDIENTE_PAGO', 'PENDIENTE_VALIDACION'] }
      }
    });

    let pago;
    if (pagoPendiente) {
      // Actualizar el pago pendiente existente (reenviar voucher)
      pago = await prisma.pago.update({
        where: { id: pagoPendiente.id },
        data: {
          numeroOperacion,
          voucherUrl: voucherUrl || null,
          estado: 'PENDIENTE_VALIDACION',
          codigoVerificacion,
          fechaVencimiento: periodoPago ? await prisma.configuracionMensualidad.findUnique({
            where: { id: periodoPago.configuracionMensualidadId }
          }).then(c => c?.fechaLimitePago) : null
        }
      });

      await prisma.historialPago.create({
        data: {
          pagoId: pago.id,
          usuarioId: user.id,
          accion: 'REENVIADO',
          estadoAnterior: pagoPendiente.estado,
          estadoNuevo: 'PENDIENTE_VALIDACION',
          descripcion: `Comprobante reenviado para validación: ${concepto}`
        }
      });
    } else {
      // Crear nuevo pago
      pago = await prisma.pago.create({
        data: {
          alumnoId: user.id,
          periodoPagoId: periodoPago?.id || null,
          concepto: concepto || 'Pensión Escolar',
          monto: numMonto,
          metodo: metodo || 'YAPE',
          numeroOperacion: numeroOperacion || null,
          voucherUrl: voucherUrl || null,
          estado: 'PENDIENTE_VALIDACION',
          codigoVerificacion,
          fechaVencimiento: periodoPago ? await prisma.configuracionMensualidad.findUnique({
            where: { id: periodoPago.configuracionMensualidadId }
          }).then(c => c?.fechaLimitePago) : null
        }
      });

      await prisma.historialPago.create({
        data: {
          pagoId: pago.id,
          usuarioId: user.id,
          accion: 'CREADO',
          estadoAnterior: null,
          estadoNuevo: 'PENDIENTE_VALIDACION',
          descripcion: `Comprobante registrado para validación: ${concepto}`
        }
      });
    }

    return { success: true, pagoId: pago.id };
  } catch (err: any) {
    return { error: err.message || 'Error al registrar pago.' };
  }
}

/**
 * Aprobar pago por Director (con auditoría completa)
 */
export async function aprobarPago(pagoId: string) {
  try {
    const user = await requireRoles(['DIRECTOR']);

    const pago = await prisma.pago.findUnique({
      where: { id: pagoId },
      include: { alumno: true, periodoPago: true }
    });

    if (!pago) {
      return { error: 'Pago no encontrado.' };
    }

    if (pago.estado === 'APROBADO') {
      return { error: 'Este pago ya fue aprobado anteriormente.' };
    }

    if (pago.estado === 'RECHAZADO') {
      return { error: 'No se puede aprobar un pago rechazado. El alumno debe reenviar el comprobante.' };
    }

    const estadoAnterior = pago.estado;

    await prisma.$transaction(async (tx) => {
      // Actualizar pago
      await tx.pago.update({
        where: { id: pagoId },
        data: {
          estado: 'APROBADO',
          aprobadoPorId: user.id,
          fechaAprob: new Date(),
        }
      });

      // Crear historial
      await tx.historialPago.create({
        data: {
          pagoId,
          usuarioId: user.id,
          accion: 'APROBADO',
          estadoAnterior,
          estadoNuevo: 'APROBADO',
          descripcion: `Pago aprobado por ${user.firstName} ${user.lastName} (Director)`
        }
      });
    });

    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al aprobar pago.' };
  }
}

/**
 * Rechazar pago por Director (con motivo y notificación)
 */
export async function rechazarPago(pagoId: string, motivo: string) {
  try {
    const user = await requireRoles(['DIRECTOR']);

    if (!motivo || motivo.trim().length < 3) {
      return { error: 'El motivo de rechazo es obligatorio (mínimo 3 caracteres).' };
    }

    const pago = await prisma.pago.findUnique({
      where: { id: pagoId },
      include: { alumno: true, periodoPago: true }
    });

    if (!pago) {
      return { error: 'Pago no encontrado.' };
    }

    if (pago.estado === 'APROBADO') {
      return { error: 'No se puede rechazar un pago ya aprobado.' };
    }

    const estadoAnterior = pago.estado;

    await prisma.$transaction(async (tx) => {
      // Actualizar pago
      await tx.pago.update({
        where: { id: pagoId },
        data: {
          estado: 'RECHAZADO',
          rechazadoPorId: user.id,
          fechaRechazo: new Date(),
          motivoRechazo: motivo.trim(),
        }
      });

      // Crear historial
      await tx.historialPago.create({
        data: {
          pagoId,
          usuarioId: user.id,
          accion: 'RECHAZADO',
          estadoAnterior,
          estadoNuevo: 'RECHAZADO',
          descripcion: `Pago rechazado por ${user.firstName} ${user.lastName} (Director): ${motivo.trim()}`
        }
      });
    });

    // TODO: Enviar notificación al alumno (se puede implementar con Mensaje o email)
    // Por ahora el alumno verá el estado RECHAZADO y el motivo en su panel

    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al rechazar pago.' };
  }
}

/**
 * Obtener lista de pagos para el panel de Director (con filtros y detalles)
 */
export async function obtenerPagosDirector(filtros?: {
  estado?: string;
  mes?: number;
  anio?: number;
  busqueda?: string;
}) {
  try {
    const user = await requireRoles(['DIRECTOR']);

    const where: any = {
      alumno: { colegioId: user.colegioId }
    };

    if (filtros?.estado && filtros.estado !== 'TODOS') {
      where.estado = filtros.estado;
    }

    if (filtros?.mes && filtros?.anio) {
      where.periodoPago = { mes: filtros.mes, anio: filtros.anio };
    }

    if (filtros?.busqueda) {
      const q = filtros.busqueda.toLowerCase();
      where.OR = [
        { alumno: { firstName: { contains: q, mode: 'insensitive' } } },
        { alumno: { lastName: { contains: q, mode: 'insensitive' } } },
        { numeroOperacion: { contains: q, mode: 'insensitive' } },
        { concepto: { contains: q, mode: 'insensitive' } }
      ];
    }

    const pagos = await prisma.pago.findMany({
      where,
      orderBy: { fechaSubida: 'desc' },
      include: {
        alumno: {
          include: {
            matriculas: {
              where: { periodoId: (await prisma.periodo.findFirst({ where: { colegioId: user.colegioId, active: true } }))?.id },
              include: { grado: true, seccion: true }
            }
          }
        },
        periodoPago: {
          include: { configuracionMensualidad: true }
        },
        aprobadoPor: { select: { firstName: true, lastName: true } },
        rechazadoPor: { select: { firstName: true, lastName: true } },
        historial: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: { usuario: { select: { firstName: true, lastName: true, role: true } } }
        }
      }
    });

    return { success: true, pagos };
  } catch (err: any) {
    return { error: err.message || 'Error al obtener pagos.' };
  }
}

/**
 * Obtener configuraciones de mensualidad para el Director
 */
export async function obtenerConfiguracionesMensualidad() {
  try {
    const user = await requireRoles(['DIRECTOR']);

    const configs = await prisma.configuracionMensualidad.findMany({
      where: { colegioId: user.colegioId },
      orderBy: [{ anio: 'desc' }, { mes: 'asc' }],
      include: {
        periodosPago: {
          include: {
            pagos: {
              select: { estado: true }
            }
          }
        }
      }
    });

    return { success: true, configs };
  } catch (err: any) {
    return { error: err.message || 'Error al obtener configuraciones.' };
  }
}

/**
 * Crear/actualizar configuración de mensualidad (Director)
 */
export async function guardarConfiguracionMensualidad(data: {
  mes: number;
  anio: number;
  concepto: string;
  monto: number;
  fechaVencimiento: string; // ISO string
  activo?: boolean;
}) {
  try {
    const user = await requireRoles(['DIRECTOR']);

    const fechaVenc = new Date(data.fechaVencimiento);
    const fechaLimite = new Date(fechaVenc); // Día 5 inclusive

    const config = await prisma.configuracionMensualidad.upsert({
      where: {
        colegioId_mes_anio: {
          colegioId: user.colegioId,
          mes: data.mes,
          anio: data.anio
        }
      },
      update: {
        concepto: data.concepto,
        monto: data.monto,
        fechaVencimiento: fechaVenc,
        fechaLimitePago: fechaLimite,
        activo: data.activo ?? true
      },
      create: {
        colegioId: user.colegioId,
        mes: data.mes,
        anio: data.anio,
        concepto: data.concepto,
        monto: data.monto,
        fechaVencimiento: fechaVenc,
        fechaLimitePago: fechaLimite,
        activo: data.activo ?? true
      }
    });

    // Sincronizar PeriodoPago
    await prisma.periodoPago.upsert({
      where: {
        colegioId_mes_anio: {
          colegioId: user.colegioId,
          mes: data.mes,
          anio: data.anio
        }
      },
      update: {
        configuracionMensualidadId: config.id
      },
      create: {
        colegioId: user.colegioId,
        configuracionMensualidadId: config.id,
        mes: data.mes,
        anio: data.anio,
        estado: 'ABIERTO'
      }
    });

    return { success: true, config };
  } catch (err: any) {
    return { error: err.message || 'Error al guardar configuración.' };
  }
}

/**
 * Obtener pagos del alumno con estado detallado
 */
export async function obtenerMisPagos() {
  try {
    const user = await requireRoles(['ALUMNO']);

    const pagos = await prisma.pago.findMany({
      where: { alumnoId: user.id },
      orderBy: { fechaSubida: 'desc' },
      include: {
        periodoPago: {
          include: { configuracionMensualidad: true }
        },
        historial: {
          orderBy: { createdAt: 'desc' },
          include: { usuario: { select: { firstName: true, lastName: true, role: true } } }
        }
      }
    });

    return { success: true, pagos };
  } catch (err: any) {
    return { error: err.message || 'Error al obtener pagos.' };
  }
}

/**
 * Proceso automático de suspensión (ejecutar día 6 de cada mes)
 * Verifica pagos del mes anterior y suspende alumnos sin pago aprobado
 */
export async function procesarSuspensionAutomatica() {
  try {
    const user = await requireRoles(['DIRECTOR']);

    // Obtener zona horaria America/Lima
    const ahora = new Date();
    const limaTime = new Date(ahora.toLocaleString("en-US", { timeZone: "America/Lima" }));
    
    // Procesar el mes anterior (ej: si hoy es 6 de abril, procesar marzo)
    const mesProcesar = limaTime.getMonth(); // 0-indexed, marzo = 2
    const anioProcesar = limaTime.getFullYear();
    
    // Si es enero, procesar diciembre del año anterior
    const mesAnterior = mesProcesar === 0 ? 12 : mesProcesar;
    const anioAnterior = mesProcesar === 0 ? anioProcesar - 1 : anioProcesar;

    console.log(`[Suspensión Auto] Procesando ${mesAnterior}/${anioAnterior} desde ${limaTime.toISOString()}`);

    const periodoPago = await prisma.periodoPago.findFirst({
      where: { 
        colegioId: user.colegioId, 
        mes: mesAnterior, 
        anio: anioAnterior 
      },
      include: { configuracionMensualidad: true }
    });

    if (!periodoPago || !periodoPago.configuracionMensualidad?.activo) {
      return { success: true, message: 'No hay período de pago activo para este mes', procesados: 0 };
    }

    // Obtener todos los alumnos del colegio (solo rol ALUMNO)
    const alumnos = await prisma.user.findMany({
      where: { role: 'ALUMNO', colegioId: user.colegioId },
      include: { matriculas: { where: { periodoId: (await prisma.periodo.findFirst({ where: { colegioId: user.colegioId, active: true } }))?.id } } }
    });

    let suspendidos = 0;
    let yaSuspendidos = 0;
    let conPagoAprobado = 0;
    let conPagoPendiente = 0;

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
        continue; // Tiene pago aprobado, no suspender
      }

      // Buscar pago pendiente de validación
      const pagoPendienteValidacion = await prisma.pago.findFirst({
        where: {
          alumnoId: alumno.id,
          periodoPagoId: periodoPago.id,
          estado: 'PENDIENTE_VALIDACION'
        }
      });

      if (pagoPendienteValidacion) {
        conPagoPendiente++;
        // No suspender aún, tiene comprobante en validación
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
            pagoId: `suspension-${alumno.id}-${periodoPago.id}`,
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

    return { 
      success: true, 
      message: `Proceso completado para ${mesAnterior}/${anioAnterior}`,
      suspendidos,
      yaSuspendidos,
      conPagoAprobado,
      conPagoPendiente,
      totalAlumnos: alumnos.length
    };
  } catch (err: any) {
    console.error('[Suspensión Auto] Error:', err);
    return { error: err.message || 'Error en suspensión automática.' };
  }
}

/**
 * Reactivar alumno manualmente (Director)
 */
export async function reactivarAlumno(alumnoId: string, periodoPagoId: string) {
  try {
    const user = await requireRoles(['DIRECTOR']);

    const suspension = await prisma.suspensionAlumno.findUnique({
      where: {
        alumnoId_periodoPagoId: { alumnoId, periodoPagoId }
      }
    });

    if (!suspension || !suspension.activa) {
      return { error: 'El alumno no está suspendido para este período.' };
    }

    await prisma.$transaction(async (tx) => {
      await tx.suspensionAlumno.update({
        where: { id: suspension.id },
        data: {
          activa: false,
          fechaReactivacion: new Date(),
          reactivadoPorId: user.id
        }
      });

      await tx.historialPago.create({
        data: {
          pagoId: `reactivacion-${alumnoId}-${periodoPagoId}`,
          usuarioId: user.id,
          accion: 'REACTIVADO',
          estadoAnterior: 'SUSPENDIDO',
          estadoNuevo: 'ACTIVO',
          descripcion: `Reactivación manual por ${user.firstName} ${user.lastName} (Director)`
        }
      });
    });

    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al reactivar alumno.' };
  }
}

/**
 * Obtener alumnos suspendidos
 */
export async function obtenerAlumnosSuspendidos(mes?: number, anio?: number) {
  try {
    const user = await requireRoles(['DIRECTOR']);

    const where: any = {
      alumno: { colegioId: user.colegioId },
      activa: true
    };

    if (mes && anio) {
      where.periodoPago = { mes, anio };
    }

    const suspensiones = await prisma.suspensionAlumno.findMany({
      where,
      orderBy: { fechaSuspension: 'desc' },
      include: {
        alumno: {
          include: { matriculas: { include: { grado: true, seccion: true } } }
        },
        periodoPago: {
          include: { configuracionMensualidad: true }
        },
        reactivadoPor: { select: { firstName: true, lastName: true } }
      }
    });

    return { success: true, suspensiones };
  } catch (err: any) {
    return { error: err.message || 'Error al obtener suspensiones.' };
  }
}

/**
 * Obtener historial completo de un pago
 */
export async function obtenerHistorialPago(pagoId: string) {
  try {
    await requireAuth();

    const historial = await prisma.historialPago.findMany({
      where: { pagoId },
      orderBy: { createdAt: 'desc' },
      include: { usuario: { select: { firstName: true, lastName: true, role: true } } }
    });

    return { success: true, historial };
  } catch (err: any) {
    return { error: err.message || 'Error al obtener historial.' };
  }
}

/**
 * Verificar estado de pago de un alumno para un período específico
 */
export async function verificarEstadoPagoAlumno(alumnoId: string, mes: number, anio: number) {
  try {
    await requireAuth();

    const periodoPago = await prisma.periodoPago.findFirst({
      where: { mes, anio },
      include: { configuracionMensualidad: true }
    });

    if (!periodoPago) {
      return { success: true, estado: 'SIN_PERIODO', mensaje: 'No hay período configurado para este mes' };
    }

    const pago = await prisma.pago.findFirst({
      where: { alumnoId, periodoPagoId: periodoPago.id },
      orderBy: { fechaSubida: 'desc' }
    });

    const suspension = await prisma.suspensionAlumno.findUnique({
      where: { alumnoId_periodoPagoId: { alumnoId, periodoPagoId: periodoPago.id } }
    });

    if (suspension?.activa) {
      return { success: true, estado: 'SUSPENDIDO', pago, suspension, periodoPago };
    }

    if (!pago) {
      return { success: true, estado: 'PENDIENTE_PAGO', pago: null, periodoPago };
    }

    return { success: true, estado: pago.estado, pago, suspension, periodoPago };
  } catch (err: any) {
    return { error: err.message || 'Error al verificar estado de pago.' };
  }
}
