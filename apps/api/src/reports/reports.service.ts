import { Injectable, Logger } from '@nestjs/common';
import * as puppeteer from 'puppeteer';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);
  private s3Client = new S3Client({
    region: process.env.AWS_REGION || 'us-east-1',
    endpoint: process.env.MINIO_ENDPOINT, // Optional, for MinIO
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'minioadmin',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'minioadmin',
    },
    forcePathStyle: true, // Necessary for MinIO
  });

  async generateLibreta(alumnoId: string, bimestreId: string): Promise<string> {
    this.logger.log(`Generando libreta para alumno ${alumnoId}, bimestre ${bimestreId}`);
    
    // Aquí consultaríamos a Prisma:
    // const notas = await prisma.registroNotas.findMany({ ... })
    // Simularemos los datos por ahora:
    const notasSimuladas = [
      { curso: 'Matemática', nota: 18 },
      { curso: 'Comunicación', nota: 16 },
      { curso: 'Historia', nota: 15 },
      { curso: 'Ciencia y Tecnología', nota: 17 },
    ];

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
          <meta charset="UTF-8">
          <script src="https://cdn.tailwindcss.com"></script>
          <title>Libreta de Notas</title>
      </head>
      <body class="p-10 bg-white text-gray-800 font-sans">
          <div class="max-w-3xl mx-auto border-2 border-gray-300 p-8 rounded-lg shadow-sm">
              <div class="flex items-center justify-between border-b pb-6 mb-6">
                  <!-- Logo del colegio (se inyectaría la imagen local o URL) -->
                  <div class="w-24 h-24 bg-orange-100 rounded-full flex items-center justify-center font-bold text-orange-600 border-2 border-orange-500">
                      LOGO VDC
                  </div>
                  <div class="text-right">
                      <h1 class="text-3xl font-bold text-orange-700">C.M. Virgen del Carmen</h1>
                      <p class="text-sm text-gray-500">"Líderes formando líderes"</p>
                      <h2 class="text-xl font-semibold mt-2">Libreta de Calificaciones</h2>
                  </div>
              </div>
              
              <div class="mb-6">
                  <p><strong>Alumno ID:</strong> ${alumnoId}</p>
                  <p><strong>Bimestre ID:</strong> ${bimestreId}</p>
              </div>

              <table class="w-full text-left border-collapse">
                  <thead>
                      <tr class="bg-orange-100 border-b-2 border-orange-200">
                          <th class="p-3">Curso</th>
                          <th class="p-3 text-center">Nota Final</th>
                      </tr>
                  </thead>
                  <tbody>
                      ${notasSimuladas.map(n => `
                      <tr class="border-b">
                          <td class="p-3">${n.curso}</td>
                          <td class="p-3 text-center font-bold text-lg ${n.nota < 11 ? 'text-red-600' : 'text-green-700'}">${n.nota}</td>
                      </tr>
                      `).join('')}
                  </tbody>
              </table>

              <div class="mt-12 text-center text-sm text-gray-500">
                  <p>Documento oficial emitido por la intranet educativa.</p>
              </div>
          </div>
      </body>
      </html>
    `;

    // 1. Generar PDF con Puppeteer
    const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
    await browser.close();

    // 2. Subir a S3/MinIO
    const bucketName = process.env.S3_BUCKET || 'virgen-del-carmen-bucket';
    const fileName = `libretas/bimestre-${bimestreId}/${alumnoId}.pdf`;

    try {
      await this.s3Client.send(new PutObjectCommand({
        Bucket: bucketName,
        Key: fileName,
        Body: pdfBuffer,
        ContentType: 'application/pdf',
      }));
      
      const fileUrl = `${process.env.S3_PUBLIC_URL || 'https://s3.amazonaws.com'}/${bucketName}/${fileName}`;
      this.logger.log(`Libreta subida exitosamente: ${fileUrl}`);
      
      // Aquí se guardaría la URL en la BD para el Alumno/Tramite
      return fileUrl;
    } catch (error) {
      this.logger.error('Error subiendo PDF a S3', error);
      throw new Error('No se pudo guardar la libreta generada');
    }
  }
}
