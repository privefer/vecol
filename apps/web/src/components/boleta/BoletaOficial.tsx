"use client"

import React, { useState, useEffect } from 'react';
import { Download, ArrowLeft, X, ChevronLeft, ChevronRight, Printer, Sparkles, Calendar } from 'lucide-react';

interface BoletaOficialProps {
  alumno: {
    id: string;
    firstName: string;
    lastName: string;
    matriculaId?: string;
    gradoName: string;
  };
  cursos: Array<{
    id: string;
    name: string;
    notas?: { [bimestreNumber: number]: number | null };
  }>;
  onClose?: () => void;
  isModal?: boolean;
  onPrevAlumno?: () => void;
  onNextAlumno?: () => void;
  alumnoIndex?: number;
  totalAlumnos?: number;
  canPrint?: boolean;
  allowedBimestres?: number[];
  initialBimestre?: number | 'ALL';
}

const ROMAN_BIMS: { [b: number]: string } = {
  1: 'I BIMESTRE',
  2: 'II BIMESTRE',
  3: 'III BIMESTRE',
  4: 'IV BIMESTRE'
};

export default function BoletaOficial({ 
  alumno, 
  cursos, 
  onClose, 
  isModal = true,
  onPrevAlumno,
  onNextAlumno,
  alumnoIndex,
  totalAlumnos,
  canPrint = true,
  allowedBimestres,
  initialBimestre
}: BoletaOficialProps) {
  const isSecundaria = alumno.gradoName.toLowerCase().includes('secundaria');
  const nivel = isSecundaria ? 'SECUNDARIA' : 'PRIMARIA';
  const gradoDisplay = alumno.gradoName.toUpperCase();

  const [selectedBim, setSelectedBim] = useState<number | 'ALL'>(() => {
    if (initialBimestre !== undefined) return initialBimestre;
    if (allowedBimestres && allowedBimestres.length > 0) {
      return allowedBimestres[allowedBimestres.length - 1];
    }
    return 1;
  });

  useEffect(() => {
    if (initialBimestre !== undefined) {
      setSelectedBim(initialBimestre);
    } else if (allowedBimestres && allowedBimestres.length > 0) {
      if (selectedBim !== 'ALL' && !allowedBimestres.includes(selectedBim as number)) {
        setSelectedBim(allowedBimestres[allowedBimestres.length - 1]);
      }
    }
  }, [initialBimestre, allowedBimestres]);

  // Escuchar tecla Escape para salir de la libreta inmediatamente
  useEffect(() => {
    if (!isModal || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModal, onClose]);

  // Calcular totales por bimestre
  const calcularTotalesBimestre = (bim: number) => {
    let suma = 0;
    let count = 0;
    for (const c of cursos) {
      const nota = c.notas?.[bim];
      if (typeof nota === 'number' && !isNaN(nota)) {
        suma += nota;
        count++;
      }
    }
    const promedio = count > 0 ? (suma / count).toFixed(2) : '0.00';
    return { suma, promedio, count };
  };

  const bim1 = calcularTotalesBimestre(1);
  const bim2 = calcularTotalesBimestre(2);
  const bim3 = calcularTotalesBimestre(3);
  const bim4 = calcularTotalesBimestre(4);

  const sumaTotalGlobal = (bim1.count > 0 ? bim1.suma : 0) + 
                          (bim2.count > 0 ? bim2.suma : 0) + 
                          (bim3.count > 0 ? bim3.suma : 0) + 
                          (bim4.count > 0 ? bim4.suma : 0);
  const totalCursosEvaluados = (bim1.count > 0 ? bim1.count : 0) +
                               (bim2.count > 0 ? bim2.count : 0) +
                               (bim3.count > 0 ? bim3.count : 0) +
                               (bim4.count > 0 ? bim4.count : 0);
  const promedioGlobalTotal = totalCursosEvaluados > 0 
    ? (sumaTotalGlobal / totalCursosEvaluados).toFixed(2) 
    : (bim1.count > 0 ? bim1.promedio : '0.00');

  const preguntasPadres = [
    "Respeta los acuerdos tomados en asamblea.",
    "Es puntual cuando se solicita material escolar",
    "Colabora en la presentación personal de su hijo (a)",
    "Respeta el uniforme único de la IE.",
    "Respeta el horario de entrada y salida",
    "Apoya en la participación de su hijo (a) en actividades realizadas por la I.E.",
    "Apoya a la profesora en el aprendizaje de su hijo (a)",
    "Muestra respeto por el personal que labora en la IE",
    "Se comunica y firma la agenda escolar."
  ];

  const handleDownloadPDF = () => {
    const originalTitle = document.title;
    const cleanLast = (alumno.lastName || '').replace(/[^a-zA-Z0-9]/g, '_');
    const cleanFirst = (alumno.firstName || '').replace(/[^a-zA-Z0-9]/g, '_');
    const cleanGrado = (alumno.gradoName || '').replace(/[^a-zA-Z0-9]/g, '_');
    const bimLabel = selectedBim === 'ALL' ? 'Consolidado_Anual' : `${selectedBim}Bimestre`;
    document.title = `Boleta_2026_${cleanLast}_${cleanFirst}_${bimLabel}_${cleanGrado}`;
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 1200);
  };

  const wrapperClasses = isModal 
    ? "fixed inset-0 z-50 overflow-y-auto bg-black/80 flex flex-col items-center justify-start p-2 sm:p-6 print:p-0 print:bg-white print:static"
    : "w-full print:p-0 print:bg-white";

  const cardClasses = isModal
    ? "bg-white w-full max-w-4xl rounded-2xl shadow-2xl print-container print:shadow-none print:w-full border border-slate-300 relative my-2 sm:my-4"
    : "bg-white w-full max-w-4xl rounded-2xl shadow-sm overflow-hidden print-container print:shadow-none print:w-full border border-slate-200 mx-auto";

  return (
    <div 
      className={wrapperClasses}
      onClick={(e) => {
        // Cerrar si hace clic fuera de la tarjeta en el fondo oscuro
        if (isModal && onClose && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      {/* Botón Flotante Permanente de Salida Rápida (Fijo en la esquina superior) */}
      {isModal && onClose && (
        <button
          onClick={onClose}
          className="no-print fixed top-3 right-3 sm:top-5 sm:right-6 z-[70] bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-black text-xs sm:text-sm px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 border-2 border-white transition-all cursor-pointer"
          title="Cerrar libreta y volver al registro (Tecla Escape)"
        >
          <X className="w-4 h-4 stroke-[3]" />
          <span>Salir de Libreta (Esc)</span>
        </button>
      )}

      <div className={cardClasses}>
        {/* Barra de controles superior STICKY (Siempre visible arriba al hacer scroll) */}
        <div className="no-print sticky top-0 z-50 bg-slate-900 text-white px-4 sm:px-6 py-3 flex flex-wrap justify-between items-center gap-2 border-b border-slate-700 shadow-xl rounded-t-2xl">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {onClose && (
              <button
                onClick={onClose}
                className="bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all shadow-md active:scale-95"
                title="Volver al Registro de Notas"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver / Salir</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              <span className="font-bold text-sky-400 text-xs sm:text-sm">Boleta Oficial:</span>
              <span className="text-white text-xs font-black truncate max-w-[160px] sm:max-w-xs">
                {alumno.lastName}, {alumno.firstName}
              </span>
            </div>
          </div>

          {/* Navegación Alumno por Alumno */}
          {totalAlumnos && totalAlumnos > 1 ? (
            <div className="flex items-center gap-1.5 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700 text-xs">
              <button
                onClick={onPrevAlumno}
                disabled={alumnoIndex === 0}
                className="p-1 text-sky-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center"
                title="Ver Boleta de Alumno Anterior"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="text-[10px] hidden sm:inline">Anterior</span>
              </button>
              <span className="font-mono font-bold text-slate-200 text-[11px] px-1">
                {(alumnoIndex ?? 0) + 1} / {totalAlumnos}
              </span>
              <button
                onClick={onNextAlumno}
                disabled={alumnoIndex === totalAlumnos - 1}
                className="p-1 text-sky-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center"
                title="Ver Boleta de Siguiente Alumno"
              >
                <span className="text-[10px] hidden sm:inline">Siguiente</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            {canPrint ? (
              <button
                onClick={handleDownloadPDF}
                className="bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white text-xs font-black px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all shadow-md active:scale-95"
                title="Descargar como PDF o imprimir"
              >
                <Download className="w-4 h-4" />
                <span>Guardar / Imprimir PDF</span>
              </button>
            ) : (
              <div className="bg-slate-800 text-slate-300 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                <span>Consulta Digital (Solo Lectura)</span>
              </div>
            )}

            {onClose && (
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
                title="Cerrar libreta"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Sub-barra de Selección de Bimestre y Consolidado */}
        <div className="no-print bg-slate-800/95 border-b border-slate-700 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
              Bimestre a consultar:
            </span>
            {[1, 2, 3, 4].map((bim) => {
              const isAllowed = !allowedBimestres || allowedBimestres.includes(bim);
              if (!isAllowed) return null;
              const isSelected = selectedBim === bim;
              return (
                <button
                  key={bim}
                  onClick={() => setSelectedBim(bim)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-md ring-2 ring-blue-400'
                      : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                  }`}
                >
                  <span>{bim}° Bimestre</span>
                  {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white"></span>}
                </button>
              );
            })}

            {/* Opción Consolidado Anual con todos los bimestres */}
            {(!allowedBimestres || allowedBimestres.length === 4) && (
              <button
                onClick={() => setSelectedBim('ALL')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
                  selectedBim === 'ALL'
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md ring-2 ring-purple-400'
                    : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                }`}
                title="Ver boleta anual completa con I, II, III, IV Bimestres y Promedio General"
              >
                <span>Consolidado Anual (Todos)</span>
                {selectedBim === 'ALL' && <span className="w-1.5 h-1.5 rounded-full bg-white"></span>}
              </button>
            )}
          </div>

          <div className="text-[11px] font-semibold text-slate-300 flex items-center gap-2">
            <span className="text-slate-400">Viendo:</span>
            {selectedBim === 'ALL' ? (
              <span className="bg-purple-950/80 text-purple-300 border border-purple-700/60 px-2 py-0.5 rounded font-black text-xs">
                Consolidado General (I - IV Bimestres)
              </span>
            ) : (
              <span className="bg-blue-950/80 text-blue-300 border border-blue-700/60 px-2 py-0.5 rounded font-black text-xs">
                {ROMAN_BIMS[selectedBim as number]}
              </span>
            )}
          </div>
        </div>

        {/* Mensaje de no impresión si canPrint es falso y se presiona Ctrl+P */}
        {!canPrint && (
          <div className="hidden print:block p-8 text-center text-slate-800 font-bold text-sm">
            La Boleta Oficial de Notas con sellos y firmas es emitida e impresa exclusivamente por la Dirección de la Institución Educativa.
          </div>
        )}

        {/* Contenedor de la Boleta Imprimible */}
        <div className={`p-4 sm:p-8 print:p-0 print:m-0 bg-white text-black font-sans text-xs print-sheet-boleta print-boleta-scaled break-inside-avoid page-break-inside-avoid ${!canPrint ? 'print:hidden' : ''}`}>
          {/* Encabezado Superior */}
          <div className="border-2 border-slate-800 rounded-t-lg bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 print:bg-white text-white print:text-black text-center py-2 px-4 print:py-1 print:px-2 relative shadow-sm">
            <div className="absolute right-3 top-2 w-12 h-14 print:w-9 print:h-10 border border-slate-300 print:border-slate-800 bg-white/10 print:bg-white rounded flex flex-col items-center justify-center text-[8px] print:text-[6.5px] font-bold text-white print:text-black shadow-inner">
              <span className="text-[10px] print:text-[7.5px]">C.M.</span>
              <span className="text-center leading-tight">“Virgen del Carmen”</span>
            </div>
            <h1 className="text-base sm:text-lg print:text-[11px] font-black tracking-wide uppercase text-blue-200 print:text-black leading-tight">
              INSTITUCIÓN EDUCATIVA PRIVADA
            </h1>
            <h2 className="text-xl sm:text-2xl print:text-[13px] font-black uppercase tracking-wider font-serif text-white print:text-black leading-tight mt-0.5">
              “Virgen del Carmen”
            </h2>
            <p className="text-[11px] print:text-[8px] font-bold tracking-widest text-slate-300 print:text-black mt-0.5 leading-none">
              INICIAL – PRIMARIA - SECUNDARIA
            </p>
            <p className="text-[9px] print:text-[7.5px] italic text-slate-300 print:text-black font-semibold mt-0.5 leading-none">
              “El líder no nace, se hace; Institución Educativa Privada Virgen del Carmen, siempre un paso adelante”
            </p>
          </div>

          {/* Datos del Alumno */}
          <div className="border-x-2 border-b-2 border-slate-800 bg-slate-50 p-2 sm:px-4 print:py-0.5 print:px-2 grid grid-cols-1 sm:grid-cols-2 gap-1 print:gap-0 text-[11px] print:text-[8px] font-bold text-slate-900">
            <div>
              <span className="text-slate-600">APELLIDOS Y NOMBRES: </span>
              <span className="uppercase text-black">{alumno.lastName}, {alumno.firstName}</span>
            </div>
            <div>
              <span className="text-slate-600">NIVEL: </span>
              <span className="uppercase text-black">{nivel}</span>
            </div>
            <div>
              <span className="text-slate-600">GRADO: </span>
              <span className="uppercase text-black">{gradoDisplay}</span>
            </div>
            <div>
              <span className="text-slate-600">BIMESTRE ACADÉMICO: </span>
              <span className="uppercase text-black font-black">
                {selectedBim === 'ALL' ? 'I - IV BIMESTRES (CONSOLIDADO GENERAL)' : ROMAN_BIMS[selectedBim as number]}
              </span>
            </div>
          </div>

          {/* Título de la tabla */}
          <div className="bg-slate-900 print:bg-slate-200 text-white print:text-black font-black text-center py-1 print:py-0.5 text-xs print:text-[9.5px] tracking-wider border-x-2 border-slate-800 uppercase">
            {selectedBim === 'ALL'
              ? 'BOLETA DE NOTAS — CONSOLIDADO GENERAL ANUAL'
              : `BOLETA DE NOTAS — ${ROMAN_BIMS[selectedBim as number]}`}
          </div>

          {/* Tabla de Calificaciones */}
          <div className="overflow-x-auto border-x-2 border-b-2 border-slate-800">
            {selectedBim === 'ALL' ? (
              /* TABLA CONSOLIDADO ANUAL (TODOS LOS BIMESTRES) */
              <table className="w-full border-collapse text-[10px] print:text-[8px]">
                <thead>
                  <tr className="bg-slate-800 print:bg-slate-100 text-white print:text-black font-bold border-b border-slate-600">
                    <th className="border border-slate-400 p-1 print:p-0.5 w-8 print:w-6 text-center" rowSpan={2}>N°</th>
                    <th className="border border-slate-400 p-1 print:p-0.5 text-left min-w-[180px] print:min-w-[150px]" rowSpan={2}>ÁREAS DE APRENDIZAJE</th>
                    <th className="border border-slate-400 p-1 print:p-0.5 text-center" colSpan={4}>PROMEDIOS BIMESTRALES</th>
                    <th className="border border-slate-400 p-1 print:p-0.5 text-center w-16 print:w-14" rowSpan={2}>PROMEDIO GLOBAL</th>
                  </tr>
                  <tr className="bg-slate-700 print:bg-slate-50 text-white print:text-black font-bold border-b border-slate-600">
                    <th className="border border-slate-400 p-1 print:p-0.5 text-center w-12 print:w-9">I BIM</th>
                    <th className="border border-slate-400 p-1 print:p-0.5 text-center w-12 print:w-9">II BIM</th>
                    <th className="border border-slate-400 p-1 print:p-0.5 text-center w-12 print:w-9">III BIM</th>
                    <th className="border border-slate-400 p-1 print:p-0.5 text-center w-12 print:w-9">IV BIM</th>
                  </tr>
                </thead>
                <tbody>
                  {cursos.map((c, idx) => {
                    const n1 = c.notas?.[1];
                    const n2 = c.notas?.[2];
                    const n3 = c.notas?.[3];
                    const n4 = c.notas?.[4];
                    const arr = [n1, n2, n3, n4].filter(n => typeof n === 'number' && !isNaN(n)) as number[];
                    const promCurso = arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null;

                    return (
                      <tr key={c.id} className="hover:bg-blue-50/40 print:h-[15px]">
                        <td className="border border-slate-300 p-1 print:p-0.5 text-center font-bold text-slate-600">{idx + 1}</td>
                        <td className="border border-slate-300 p-1 print:p-0.5 font-semibold text-black truncate max-w-[220px] print:max-w-none">{c.name}</td>
                        <td className={`border border-slate-300 p-1 print:p-0.5 text-center font-bold ${typeof n1 === 'number' && n1 < 11 ? 'text-red-600' : 'text-blue-900'}`}>
                          {n1 ?? '-'}
                        </td>
                        <td className={`border border-slate-300 p-1 print:p-0.5 text-center font-bold ${typeof n2 === 'number' && n2 < 11 ? 'text-red-600' : 'text-blue-900'}`}>
                          {n2 ?? '-'}
                        </td>
                        <td className={`border border-slate-300 p-1 print:p-0.5 text-center font-bold ${typeof n3 === 'number' && n3 < 11 ? 'text-red-600' : 'text-blue-900'}`}>
                          {n3 ?? '-'}
                        </td>
                        <td className={`border border-slate-300 p-1 print:p-0.5 text-center font-bold ${typeof n4 === 'number' && n4 < 11 ? 'text-red-600' : 'text-blue-900'}`}>
                          {n4 ?? '-'}
                        </td>
                        <td className={`border border-slate-300 p-1 print:p-0.5 text-center font-black bg-slate-50 print:bg-transparent ${typeof promCurso === 'number' && promCurso < 11 ? 'text-red-600' : 'text-blue-950'}`}>
                          {promCurso ?? (n1 ?? '-')}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Fila PUNTAJE TOTAL */}
                  <tr className="bg-slate-100 font-bold border-t-2 border-slate-700 print:h-[16px]">
                    <td colSpan={2} className="border border-slate-400 p-1 print:p-0.5 text-right font-black uppercase text-slate-900 pr-4">
                      PUNTAJE TOTAL
                    </td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-slate-900">{bim1.suma > 0 ? bim1.suma : '-'}</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-slate-900">{bim2.suma > 0 ? bim2.suma : '-'}</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-slate-900">{bim3.suma > 0 ? bim3.suma : '-'}</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-slate-900">{bim4.suma > 0 ? bim4.suma : '-'}</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-slate-950 bg-slate-200">
                      {sumaTotalGlobal > 0 ? sumaTotalGlobal : (bim1.suma > 0 ? bim1.suma : '-')}
                    </td>
                  </tr>

                  {/* Fila PROMEDIO GLOBAL */}
                  <tr className="bg-blue-50/70 print:bg-slate-50 font-bold print:h-[16px]">
                    <td colSpan={2} className="border border-slate-400 p-1 print:p-0.5 text-right font-black uppercase text-slate-900 pr-4">
                      PROMEDIO GLOBAL
                    </td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-blue-900">{bim1.count > 0 ? bim1.promedio : '0.00'}</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-blue-900">{bim2.count > 0 ? bim2.promedio : '0.00'}</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-blue-900">{bim3.count > 0 ? bim3.promedio : '0.00'}</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-blue-900">{bim4.count > 0 ? bim4.promedio : '0.00'}</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-blue-950 bg-blue-100 print:bg-slate-200">
                      {promedioGlobalTotal}
                    </td>
                  </tr>

                  {/* Fila ORDEN DE MÉRITO */}
                  <tr className="bg-white font-bold print:h-[16px]">
                    <td colSpan={2} className="border border-slate-400 p-1 print:p-0.5 text-right font-black uppercase text-slate-900 pr-4">
                      ORDEN DE MÉRITO
                    </td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-blue-900">1°</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-slate-400">-</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-slate-400">-</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-slate-400">-</td>
                    <td className="border border-slate-400 p-1 print:p-0.5 text-center font-black text-blue-900 bg-slate-100">1°</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              /* TABLA RESPECTIVA AL BIMESTRE SELECCIONADO (3 COLUMNAS LIMPIAS) */
              <table className="w-full border-collapse text-[10px] print:text-[8px]">
                <thead>
                  <tr className="bg-slate-800 print:bg-slate-100 text-white print:text-black font-bold border-b border-slate-600">
                    <th className="border border-slate-400 p-1.5 print:p-0.5 w-10 print:w-7 text-center">N°</th>
                    <th className="border border-slate-400 p-1.5 print:p-0.5 text-left min-w-[200px]">ÁREAS DE APRENDIZAJE</th>
                    <th className="border border-slate-400 p-1.5 print:p-0.5 text-center w-36 print:w-28 font-black">
                      CALIFICACIÓN ({ROMAN_BIMS[selectedBim as number]})
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {cursos.map((c, idx) => {
                    const nota = c.notas?.[selectedBim as number];
                    return (
                      <tr key={c.id} className="hover:bg-blue-50/40 print:h-[15px]">
                        <td className="border border-slate-300 p-1 print:p-0.5 text-center font-bold text-slate-600">{idx + 1}</td>
                        <td className="border border-slate-300 p-1.5 print:p-0.5 font-semibold text-black truncate">{c.name}</td>
                        <td className={`border border-slate-300 p-1.5 print:p-0.5 text-center font-black text-xs print:text-[9px] ${typeof nota === 'number' && nota < 11 ? 'text-red-600' : 'text-blue-900'}`}>
                          {typeof nota === 'number' ? nota : '-'}
                        </td>
                      </tr>
                    );
                  })}

                  {(() => {
                    const bimActivo = selectedBim === 1 ? bim1 : selectedBim === 2 ? bim2 : selectedBim === 3 ? bim3 : bim4;
                    return (
                      <>
                        {/* Fila PUNTAJE TOTAL */}
                        <tr className="bg-slate-100 font-bold border-t-2 border-slate-700 print:h-[16px]">
                          <td colSpan={2} className="border border-slate-400 p-1.5 print:p-0.5 text-right font-black uppercase text-slate-900 pr-4">
                            PUNTAJE TOTAL ({ROMAN_BIMS[selectedBim as number]})
                          </td>
                          <td className="border border-slate-400 p-1.5 print:p-0.5 text-center font-black text-slate-900 text-xs print:text-[9px]">
                            {bimActivo.suma > 0 ? bimActivo.suma : '-'}
                          </td>
                        </tr>

                        {/* Fila PROMEDIO BIMESTRAL */}
                        <tr className="bg-blue-50/70 print:bg-slate-50 font-bold print:h-[16px]">
                          <td colSpan={2} className="border border-slate-400 p-1.5 print:p-0.5 text-right font-black uppercase text-slate-900 pr-4">
                            PROMEDIO BIMESTRAL ({ROMAN_BIMS[selectedBim as number]})
                          </td>
                          <td className="border border-slate-400 p-1.5 print:p-0.5 text-center font-black text-blue-950 bg-blue-100 print:bg-slate-200 text-xs print:text-[9px]">
                            {bimActivo.count > 0 ? bimActivo.promedio : '0.00'}
                          </td>
                        </tr>

                        {/* Fila ORDEN DE MÉRITO */}
                        <tr className="bg-white font-bold print:h-[16px]">
                          <td colSpan={2} className="border border-slate-400 p-1.5 print:p-0.5 text-right font-black uppercase text-slate-900 pr-4">
                            ORDEN DE MÉRITO
                          </td>
                          <td className="border border-slate-400 p-1.5 print:p-0.5 text-center font-black text-blue-900 text-xs print:text-[9px]">
                            1°
                          </td>
                        </tr>
                      </>
                    );
                  })()}
                </tbody>
              </table>
            )}
          </div>

          {/* Sección OBSERVACIONES Y/O CONDUCTA */}
          <div className="mt-2 print:mt-1 border-2 border-slate-800 rounded-md overflow-hidden">
            <div className="bg-slate-800 print:bg-slate-200 text-white print:text-black font-black text-center py-0.5 print:py-0 text-[11px] print:text-[8px] uppercase tracking-wide">
              OBSERVACIONES Y CONDUCTA — {selectedBim === 'ALL' ? 'I - IV BIMESTRES' : ROMAN_BIMS[selectedBim as number]}
            </div>
            {selectedBim === 'ALL' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 bg-slate-50 text-[10px] print:text-[7.5px] divide-x border-t border-slate-400">
                <div className="p-1 print:p-0.5 text-center">
                  <span className="font-bold text-slate-900 block text-[9px] print:text-[7px] uppercase">I BIMESTRE</span>
                  <span className="text-slate-600 font-semibold">Comportamiento: </span>
                  <span className="font-bold text-blue-800">A</span>
                </div>
                <div className="p-1 print:p-0.5 text-center">
                  <span className="font-bold text-slate-900 block text-[9px] print:text-[7px] uppercase">II BIMESTRE</span>
                  <span className="text-slate-600 font-semibold">Comportamiento: </span>
                  <span className="font-bold text-slate-400">-</span>
                </div>
                <div className="p-1 print:p-0.5 text-center">
                  <span className="font-bold text-slate-900 block text-[9px] print:text-[7px] uppercase">III BIMESTRE</span>
                  <span className="text-slate-600 font-semibold">Comportamiento: </span>
                  <span className="font-bold text-slate-400">-</span>
                </div>
                <div className="p-1 print:p-0.5 text-center">
                  <span className="font-bold text-slate-900 block text-[9px] print:text-[7px] uppercase">IV BIMESTRE</span>
                  <span className="text-slate-600 font-semibold">Comportamiento: </span>
                  <span className="font-bold text-slate-400">-</span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 p-2 print:p-1 text-[10px] print:text-[7.5px] border-t border-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-slate-600 font-semibold">Comportamiento / Conducta: </span>
                  <span className="font-black text-blue-900 bg-blue-100 border border-blue-200 px-2 py-0.5 rounded text-[11px] print:text-[8px]">
                    A (Muy Bueno)
                  </span>
                </div>
                <div className="text-center sm:text-right">
                  <span className="text-slate-600 font-semibold">Apreciación del Tutor: </span>
                  <span className="font-medium text-slate-800 italic">
                    Demuestra puntualidad, responsabilidad y constante esfuerzo en sus clases.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Secciones inferiores complementarias (Evaluación Padres - solo visual en pantalla) */}
          <div className="no-print print:hidden">
            {/* Sección EVALUACIÓN DEL PADRE DE FAMILIA */}
            <div className="mt-2 border-2 border-slate-700 rounded-md overflow-hidden">
              <div className="bg-slate-800 text-white font-black text-center py-0.5 text-[11px] uppercase tracking-wide">
                EVALUACIÓN DEL PADRE DE FAMILIA
              </div>
              <table className="w-full border-collapse text-[9px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <th className="p-1 text-left">CRITERIO</th>
                    <th className="p-1 text-center w-8 border-l border-slate-300">I</th>
                    <th className="p-1 text-center w-8 border-l border-slate-300">II</th>
                    <th className="p-1 text-center w-8 border-l border-slate-300">III</th>
                    <th className="p-1 text-center w-8 border-l border-slate-300">IV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {preguntasPadres.map((p, i) => (
                    <tr key={i} className="hover:bg-blue-50/40">
                      <td className="p-0.5 px-2 text-neutral-800">{p}</td>
                      <td className="p-0.5 text-center font-bold text-blue-800 border-l border-slate-200">A</td>
                      <td className="p-0.5 text-center font-bold text-neutral-400 border-l border-slate-200">-</td>
                      <td className="p-0.5 text-center font-bold text-neutral-400 border-l border-slate-200">-</td>
                      <td className="p-0.5 text-center font-bold text-neutral-400 border-l border-slate-200">-</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Fechas de Entrega y Firmas de Padres */}
            {selectedBim === 'ALL' ? (
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { bim: "I BIMESTRE", fecha: "10/07/2026" },
                  { bim: "II BIMESTRE", fecha: "18/09/2026" },
                  { bim: "III BIMESTRE", fecha: "20/11/2026" },
                  { bim: "IV BIMESTRE", fecha: "22/12/2026" }
                ].map((f, i) => (
                  <div key={i} className="border border-slate-300 rounded p-1 text-center bg-slate-50">
                    <span className="font-bold text-[9px] text-slate-900 block bg-slate-200 py-0.5 rounded-sm">
                      {f.bim}
                    </span>
                    <span className="text-[8px] text-neutral-600 block mt-1">FECHA DE ENTREGA</span>
                    <span className="font-bold text-[9px] text-black">{f.fecha}</span>
                    <div className="mt-4 border-t border-neutral-400 pt-0.5 text-[8px] text-neutral-600 italic">
                      Firma del Padre o Apoderado
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-2 max-w-sm mx-auto">
                <div className="border border-slate-300 rounded p-1 text-center bg-slate-50">
                  <span className="font-bold text-[9px] text-slate-900 block bg-slate-200 py-0.5 rounded-sm">
                    {ROMAN_BIMS[selectedBim as number]}
                  </span>
                  <span className="text-[8px] text-neutral-600 block mt-1">FECHA DE ENTREGA OFICIAL</span>
                  <span className="font-bold text-[9px] text-black">
                    {selectedBim === 1 ? '10/07/2026' : selectedBim === 2 ? '18/09/2026' : selectedBim === 3 ? '20/11/2026' : '22/12/2026'}
                  </span>
                  <div className="mt-3 border-t border-neutral-400 pt-0.5 text-[8px] text-neutral-600 italic">
                    Firma del Padre o Apoderado
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Firma de Dirección y Fecha oficial (Visible en pantalla e impresión oficial) */}
          <div className="mt-3 print:mt-2 flex justify-between items-center text-[10px] print:text-[8px] px-4">
            <div className="italic text-neutral-700">
              Pachacámac, {selectedBim === 1 ? '10 de Julio del 2026' : selectedBim === 2 ? '18 de Setiembre del 2026' : selectedBim === 3 ? '20 de Noviembre del 2026' : '22 de Diciembre del 2026'}
            </div>
            <div className="text-center relative">
              <div className="w-24 h-11 print:w-20 print:h-9 border-2 border-blue-900 rounded-full text-[8px] print:text-[6.5px] font-bold text-blue-900 flex flex-col items-center justify-center -rotate-6 shadow-sm mx-auto mb-1 bg-blue-50/50">
                <span>I.E.P. VIRGEN DEL CARMEN</span>
                <span className="text-[7px] print:text-[5.5px]">DIRECTORA GENERAL</span>
              </div>
              <div className="border-t-2 border-neutral-800 w-44 print:w-36 pt-0.5 font-bold text-black text-center text-[10px] print:text-[7.5px]">
                Directora
                <span className="block text-[8.5px] print:text-[6.5px] text-neutral-600 font-normal">I.E.P. Virgen del Carmen</span>
              </div>
            </div>
          </div>

          {/* Banner de Pie de Página Oficial (Visible en pantalla e impresión oficial) */}
          <div className="mt-3 print:mt-1 bg-slate-900 print:bg-slate-100 text-slate-200 print:text-slate-800 text-[9px] print:text-[7px] font-medium py-1 px-3 text-center rounded border border-slate-800 print:border-slate-300 shadow-sm">
            Av. Víctor Malásquez Mz. I Lote 2 – Pachacámac &nbsp;|&nbsp; Cel: 946560837 &nbsp;|&nbsp; E-mail: ivc_167@hotmail.com
          </div>
        </div>

        {/* Barra de Acciones Inferior no-print (Garantiza salida rápida al final del documento) */}
        {isModal && (
          <div className="no-print bg-slate-900 text-white px-4 sm:px-6 py-3.5 flex flex-wrap justify-between items-center gap-3 border-t border-slate-700 rounded-b-2xl">
            <div className="flex items-center gap-2">
              {onClose && (
                <button
                  onClick={onClose}
                  className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all shadow-md active:scale-95"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Volver al Registro de Notas</span>
                </button>
              )}
            </div>

            {totalAlumnos && totalAlumnos > 1 ? (
              <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
                <button
                  onClick={onPrevAlumno}
                  disabled={alumnoIndex === 0}
                  className="px-2 py-1 text-sky-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center gap-1 font-bold"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Anterior</span>
                </button>
                <span className="font-mono font-bold text-slate-200 text-xs px-2">
                  {(alumnoIndex ?? 0) + 1} de {totalAlumnos}
                </span>
                <button
                  onClick={onNextAlumno}
                  disabled={alumnoIndex === totalAlumnos - 1}
                  className="px-2 py-1 text-sky-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition flex items-center gap-1 font-bold"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : null}

            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadPDF}
                className="bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white text-xs font-black px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-md active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span>Guardar / Imprimir PDF</span>
              </button>
              {onClose && (
                <button
                  onClick={onClose}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-3 py-2 rounded-xl text-xs font-bold transition border border-slate-700"
                  title="Cerrar ventana"
                >
                  Cerrar (Esc)
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
