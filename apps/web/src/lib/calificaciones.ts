export interface PromediosRegistro {
  promClase: number | null;
  promExam: number | null;
  promBim: number | null;
}

export function parseNotaNumber(val: any): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = typeof val === 'number' ? val : parseFloat(val);
  if (isNaN(num)) return null;
  return Math.min(20, Math.max(0, Math.round(num * 10) / 10));
}

/**
 * Calcula los promedios pedagógicos de forma proporcional según las notas ingresadas.
 * Si el registro está "a medias" (e.g. sólo cuaderno y tareas sin exámenes aún),
 * el promedio bimestral parcial refleja las calificaciones ingresadas en lugar de penalizar
 * con 0 los criterios aún no evaluados.
 */
export function calculatePromedios(reg?: {
  cuaderno?: number | null | string;
  tareas?: number | null | string;
  participacion?: number | null | string;
  actitud?: number | null | string;
  examenMensual?: number | null | string;
  examenBimestral?: number | null | string;
}): PromediosRegistro {
  if (!reg) return { promClase: null, promExam: null, promBim: null };

  const c = parseNotaNumber(reg.cuaderno);
  const t = parseNotaNumber(reg.tareas);
  const p = parseNotaNumber(reg.participacion);
  const a = parseNotaNumber(reg.actitud);

  const notasClase = [c, t, p, a].filter((v): v is number => v !== null);
  const promClase = notasClase.length > 0 
    ? Math.round(notasClase.reduce((acc, curr) => acc + curr, 0) / notasClase.length)
    : null;

  const em = parseNotaNumber(reg.examenMensual);
  const eb = parseNotaNumber(reg.examenBimestral);

  const notasExam = [em, eb].filter((v): v is number => v !== null);
  const promExam = notasExam.length > 0
    ? Math.round(notasExam.reduce((acc, curr) => acc + curr, 0) / notasExam.length)
    : null;

  let promBim: number | null = null;
  if (promClase !== null && promExam !== null) {
    promBim = Math.round((promClase + promExam) / 2);
  } else if (promClase !== null) {
    // Si sólo hay notas de clase ("en progreso" / a medias)
    promBim = promClase;
  } else if (promExam !== null) {
    // Si sólo hay exámenes registrados
    promBim = promExam;
  }

  return { promClase, promExam, promBim };
}
