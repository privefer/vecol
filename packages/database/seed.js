const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const data = {
  "1ro Primaria": ["Alumno Demo 1", "Alumno Demo 2"],
  "2do Primaria": ["Alumno Demo 3"],
  "3ro Primaria": ["Alumno Demo 4"],
  "4to Primaria": ["Alumno Demo 5"],
  "Pre Secundaria": ["Alumno Demo 6"],
  "1ro Secundaria": ["Alumno Demo 7"],
  "2do Secundaria": ["Alumno Demo 8"],
  "3ro Secundaria": ["Alumno Demo 9"],
  "4to Secundaria": ["Alumno Demo 10"],
  "5to Secundaria": ["Alumno Demo 11"]
};

async function main() {
  console.log("Limpiando DB...");
  await prisma.matricula.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.curso.deleteMany({});
  await prisma.seccion.deleteMany({});
  await prisma.grado.deleteMany({});
  await prisma.periodo.deleteMany({});

  console.log("Creando Periodo 2026...");
  const periodo = await prisma.periodo.create({
    data: { year: 2026, active: true }
  });

  console.log("Creando Directivos y Docentes...");
  // Directora
  await prisma.user.create({
    data: {
      email: "directora.ana@virgendelcarmen.edu.pe",
      password: "password123",
      role: "DIRECTOR",
      firstName: "Ana",
      lastName: "Directora"
    }
  });

  // Fernando
  const fernando = await prisma.user.create({
    data: {
      email: "fccasani@virgendelcarmen.edu.pe",
      password: "password123",
      role: "DOCENTE",
      firstName: "Fernando",
      lastName: "Ccasani"
    }
  });

  for (const [gradoName, alumnos] of Object.entries(data)) {
    console.log(`Procesando ${gradoName}...`);
    const grado = await prisma.grado.create({
      data: { name: gradoName }
    });
    
    const seccion = await prisma.seccion.create({
      data: { name: 'A', gradoId: grado.id }
    });

    // Crear cursos de compu y mates para 3ro y 4to primaria
    if (gradoName === "3ro Primaria" || gradoName === "4to Primaria") {
        await prisma.curso.create({ data: { name: "Computación", gradoId: grado.id } });
        await prisma.curso.create({ data: { name: "Matemáticas", gradoId: grado.id } });
    }

    for (const fullName of alumnos) {
      let firstName = fullName;
      let lastName = "";
      if (fullName.includes(",")) {
        const parts = fullName.split(",");
        lastName = parts[0].trim();
        firstName = parts[1].trim();
      }

      const email = `${firstName.split(" ")[0].toLowerCase()}.${lastName ? lastName.split(" ")[0].toLowerCase() : 'alumno'}@virgendelcarmen.edu.pe`.replace(/[^a-z0-9@.]/g, '');
      
      const user = await prisma.user.create({
        data: {
          email,
          password: "password123", // default
          role: "ALUMNO",
          firstName,
          lastName,
        }
      });

      await prisma.matricula.create({
        data: {
          userId: user.id,
          gradoId: grado.id,
          seccionId: seccion.id,
          periodoId: periodo.id
        }
      });
    }
  }

  console.log("¡Datos insertados con éxito!");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
