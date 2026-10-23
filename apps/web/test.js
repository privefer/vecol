const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function run() {
  const user = await prisma.user.findFirst({ where: { username: "1003" }, include: { cursosDictados: { include: { curso: { include: { grado: true } } } } } });
  const gradoIds = user.cursosDictados.map(cd => cd.curso.gradoId);
  const alumnos = await prisma.user.findMany({
      where: { role: 'ALUMNO', matriculas: { some: { gradoId: { in: gradoIds } } } },
      include: { matriculas: true },
      orderBy: { lastName: 'asc' }
  });
  console.log("Alumnos for 1003:", alumnos.length);
  const q = alumnos.filter(a => a.matriculas[0]?.gradoId === user.cursosDictados.find(cd => cd.curso.grado.name === '4to Primaria').curso.gradoId);
  console.log("Alumnos in 4to Primaria for 1003:", q.length);
}
run();
