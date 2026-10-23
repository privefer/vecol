const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const grados = await prisma.grado.findMany();
  
  for (const grado of grados) {
    const cursosExistentes = await prisma.curso.findMany({ where: { gradoId: grado.id } });
    const nombresCursos = cursosExistentes.map(c => c.name);

    const cursosGenerales = ['Comunicación', 'Matemáticas', 'Ciencias', 'Personal Social', 'Inglés', 'Computación'];
    
    for (const curso of cursosGenerales) {
      if (!nombresCursos.includes(curso)) {
        await prisma.curso.create({
          data: { name: curso, gradoId: grado.id }
        });
      }
    }
  }
  console.log("Cursos generales agregados a todos los grados.");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
