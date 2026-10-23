const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function main() {
  const grados = await prisma.grado.findMany({
    include: {
      matriculas: {
        include: { user: true }
      },
      cursos: true
    },
    orderBy: { name: 'asc' }
  });

  const grouped = grados.map(g => ({
    aula: g.name,
    cursos: g.cursos.map(c => c.name),
    alumnos: g.matriculas.map(m => m.user.firstName + (m.user.lastName ? ' ' + m.user.lastName : '')).sort()
  }));

  const order = [
    "1ro Primaria", "2do Primaria", "3ro Primaria", "4to Primaria",
    "Pre Secundaria", "1ro Secundaria", "2do Secundaria", "3ro Secundaria", "4to Secundaria", "5to Secundaria"
  ];
  grouped.sort((a, b) => order.indexOf(a.aula) - order.indexOf(b.aula));

  const outputPath = path.join(__dirname, '../../apps/web/src/app/students.json');
  fs.writeFileSync(outputPath, JSON.stringify(grouped, null, 2));
  console.log("JSON exportado con éxito a", outputPath);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
