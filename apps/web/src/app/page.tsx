import prisma from '../lib/prisma';
import ClientApp from './ClientApp';
import { getSessionUser } from '../lib/auth';

export default async function Page() {
  const user = await getSessionUser();
  let data: any = {};

    if (user) {
      // Bimestres oficiales del periodo activo
      data.bimestres = await prisma.bimestre.findMany({
        orderBy: { number: 'asc' }
      });

      if (user.role === 'DIRECTOR') {
        data.alumnosCount = await prisma.user.count({ 
          where: { role: 'ALUMNO', colegioId: user.colegioId } 
        });
        
        data.docentesList = await prisma.user.findMany({ 
          where: { role: 'DOCENTE', colegioId: user.colegioId }, 
          include: { 
            cursosDictados: { 
              include: { curso: { include: { grado: true } } } 
            } 
          } 
        });

        data.comunicados = await prisma.comunicado.findMany({ 
          where: { colegioId: user.colegioId },
          orderBy: { createdAt: 'desc' }, 
          include: { author: true, grado: true } 
        });

        data.todosPagos = await prisma.pago.findMany({
          where: { alumno: { colegioId: user.colegioId } },
          orderBy: { fechaSubida: 'desc' },
          include: { alumno: true }
        });

        data.grados = await prisma.grado.findMany({
          where: { colegioId: user.colegioId },
          include: { cursos: true }
        });

        data.todosAlumnos = await prisma.user.findMany({
          where: { role: 'ALUMNO', colegioId: user.colegioId },
          include: { matriculas: { include: { grado: true } } },
          orderBy: { lastName: 'asc' }
        });

        data.asistencias = await prisma.asistencia.findMany();

        data.registrosNotas = await prisma.registroNotas.findMany();

        data.periodoActivo = await prisma.periodo.findFirst({
          where: { colegioId: user.colegioId, active: true },
          include: { bimestres: { orderBy: { number: 'asc' } } }
        });
      } 
      else if (user.role === 'AUXILIAR') {
        data.alumnosCount = await prisma.user.count({ 
          where: { role: 'ALUMNO', colegioId: user.colegioId } 
        });

        data.grados = await prisma.grado.findMany({
          where: { colegioId: user.colegioId },
          include: { cursos: true }
        });

        data.todosAlumnos = await prisma.user.findMany({
          where: { role: 'ALUMNO', colegioId: user.colegioId },
          include: { matriculas: { include: { grado: true } } },
          orderBy: { lastName: 'asc' }
        });

        data.asistencias = await prisma.asistencia.findMany();

        data.comunicados = await prisma.comunicado.findMany({ 
          where: { colegioId: user.colegioId },
          orderBy: { createdAt: 'desc' }, 
          include: { author: true, grado: true } 
        });
      } 
      else if (user.role === 'DOCENTE') {
        const gradoIds = user.cursosDictados.map(cd => cd.curso.gradoId);
        const cursoIds = user.cursosDictados.map(cd => cd.curso.id);
        
        data.docenteCursos = user.cursosDictados;

        data.grados = await prisma.grado.findMany({
          where: { colegioId: user.colegioId },
          include: { cursos: true }
        });

        data.alumnos = await prisma.user.findMany({
          where: { 
            role: 'ALUMNO', 
            colegioId: user.colegioId,
            matriculas: { some: { gradoId: { in: gradoIds } } } 
          },
          include: { matriculas: { include: { grado: true } } },
          orderBy: { lastName: 'asc' }
        });

        const matriculaIds = data.alumnos.flatMap((a: any) => a.matriculas.map((m: any) => m.id));
        
        data.registrosNotas = await prisma.registroNotas.findMany({
          where: { matriculaId: { in: matriculaIds } }
        });

        data.asistencias = await prisma.asistencia.findMany({
          where: { cursoId: { in: cursoIds } }
        });

        data.publicaciones = await prisma.publicacion.findMany({
          where: { cursoId: { in: cursoIds } },
          orderBy: { createdAt: 'desc' },
          include: {
            entregas: { include: { user: true } }
          }
        });
        
        data.comunicados = await prisma.comunicado.findMany({ 
          where: { 
            colegioId: user.colegioId,
            OR: [
              { imageUrl: 'TARGET:DOCENTES' },
              { gradoId: null },
              { gradoId: { in: gradoIds } }
            ]
          },
          orderBy: { createdAt: 'desc' }, 
          include: { author: true, grado: true } 
        });

        data.mensajes = await prisma.mensaje.findMany({
          where: {
            OR: [
              { receiverId: user.id },
              { senderId: user.id }
            ]
          },
          orderBy: { createdAt: 'desc' },
          include: { 
            sender: { include: { matriculas: { include: { grado: true } } } },
            receiver: { include: { matriculas: { include: { grado: true } } } }
          }
        });
      } 
      else if (user.role === 'ALUMNO') {
        const myMatricula = user.matriculas[0];
        const myGradoId = myMatricula?.gradoId;

        data.comunicados = await prisma.comunicado.findMany({ 
          where: { 
            colegioId: user.colegioId,
            NOT: { imageUrl: 'TARGET:DOCENTES' },
            OR: [
              { gradoId: null },
              { gradoId: myGradoId || undefined }
            ]
          },
          orderBy: { createdAt: 'desc' }, 
          include: { author: true, grado: true } 
        });
        
        if (myGradoId) {
          data.misCursos = await prisma.curso.findMany({ 
            where: { gradoId: myGradoId },
            include: {
              docentes: { include: { docente: true } },
              publicaciones: {
                orderBy: { createdAt: 'desc' },
                include: { entregas: { where: { userId: user.id } } }
              }
            }
          });
        }

        if (myMatricula) {
          data.misNotas = await prisma.registroNotas.findMany({
            where: { matriculaId: myMatricula.id }
          });

          data.misAsistencias = await prisma.asistencia.findMany({
            where: { matriculaId: myMatricula.id },
            include: { curso: true },
            orderBy: { fecha: 'desc' }
          });
        }

        data.misPagos = await prisma.pago.findMany({
          where: { alumnoId: user.id },
          orderBy: { fechaSubida: 'desc' }
        });

        data.misMensajes = await prisma.mensaje.findMany({
          where: {
            OR: [
              { senderId: user.id },
              { receiverId: user.id }
            ]
          },
          orderBy: { createdAt: 'desc' },
          include: {
            sender: true,
            receiver: true
          }
        });
      }
    }

  return <ClientApp initialUser={user} initialData={data} />;
}
