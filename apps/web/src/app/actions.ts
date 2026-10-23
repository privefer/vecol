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
 * Registrar pago de pensión o trámite (Exclusivo para ALUMNO)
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

    await prisma.pago.create({
      data: {
        alumnoId: user.id,
        concepto: concepto || 'Pensión Escolar',
        monto: numMonto,
        metodo: metodo || 'YAPE',
        numeroOperacion: numeroOperacion || null,
        voucherUrl: voucherUrl || null,
        estado: 'PENDIENTE'
      }
    });
    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al registrar pago.' };
  }
}

/**
 * Gestionar aprobación o rechazo de pago (Exclusivo para DIRECTOR)
 */
export async function gestionarPago(
  pagoId: string, 
  estado: 'APROBADO' | 'RECHAZADO'
) {
  try {
    await requireRoles(['DIRECTOR']);

    if (estado !== 'APROBADO' && estado !== 'RECHAZADO') {
      return { error: 'Estado de pago no reconocido.' };
    }

    await prisma.pago.update({
      where: { id: pagoId },
      data: {
        estado,
        fechaAprob: estado === 'APROBADO' ? new Date() : null
      }
    });
    return { success: true };
  } catch (err: any) {
    return { error: err.message || 'Error al gestionar pago.' };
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
