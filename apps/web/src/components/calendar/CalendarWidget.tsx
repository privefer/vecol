"use client"

import React, { useState } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Sparkles,
  Info
} from 'lucide-react';

interface CalendarEvent {
  id: string;
  title: string;
  content: string;
  date: string; // YYYY-MM-DD
  author?: string;
}

interface AttendanceRecord {
  id?: string;
  fecha: string; // YYYY-MM-DD
  estado: string; // P, T, F, J
  observacion?: string;
  curso?: { name: string } | string;
}

interface CalendarWidgetProps {
  events?: CalendarEvent[];
  attendances?: AttendanceRecord[];
  role: 'ALUMNO' | 'DIRECTOR' | 'DOCENTE' | 'AUXILIAR';
  title?: string;
  subtitle?: string;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const DAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export default function CalendarWidget({
  events = [],
  attendances = [],
  role,
  title = "Calendario Escolar",
  subtitle = "Supervisión de actividades institucionales y registro diario."
}: CalendarWidgetProps) {
  const [currentDate, setCurrentDate] = useState(() => {
    // Inicializar en octubre 2026 o fecha actual
    return new Date(2026, 9, 1);
  });

  const [selectedDayStr, setSelectedDayStr] = useState<string | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDayStr(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDayStr(null);
  };

  // Cálculo de días en el mes
  const firstDayOfMonth = new Date(year, month, 1);
  let firstDayIndex = firstDayOfMonth.getDay() - 1;
  if (firstDayIndex === -1) firstDayIndex = 6;

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Matriz de días
  const calendarCells = [];

  // Días del mes anterior
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    calendarCells.push({
      day: d,
      isCurrentMonth: false,
      dateStr: ''
    });
  }

  // Días del mes actual
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    const dateStr = `${year}-${mm}-${dd}`;
    calendarCells.push({
      day: d,
      isCurrentMonth: true,
      dateStr
    });
  }

  // Rellenar resto de la última semana
  const remainingCells = 42 - calendarCells.length;
  if (remainingCells > 0 && remainingCells < 7) {
    for (let i = 1; i <= remainingCells; i++) {
      calendarCells.push({
        day: i,
        isCurrentMonth: false,
        dateStr: ''
      });
    }
  }

  // Métricas del mes actual para el Alumno
  const attendancesInCurrentMonth = attendances.filter(a => {
    if (!a.fecha) return false;
    const parts = a.fecha.split('-').map(Number);
    return parts[0] === year && parts[1] === month + 1;
  });

  const totalFaltas = attendancesInCurrentMonth.filter(a => a.estado === 'F').length;
  const totalTardanzas = attendancesInCurrentMonth.filter(a => a.estado === 'T').length;
  const totalPresentes = attendancesInCurrentMonth.filter(a => a.estado === 'P').length;
  const totalRegistros = attendancesInCurrentMonth.length;
  const porcentajeAsistencia = totalRegistros > 0 
    ? Math.round(((totalPresentes + totalTardanzas) / totalRegistros) * 100) 
    : 100;

  // Eventos de este mes
  const eventsInCurrentMonth = events.filter(e => {
    if (!e.date) return false;
    const parts = e.date.split('-').map(Number);
    return parts[0] === year && parts[1] === month + 1;
  });

  // Datos del día seleccionado
  const selectedAttendances = selectedDayStr 
    ? attendances.filter(a => a.fecha === selectedDayStr) 
    : [];
  const selectedEvents = selectedDayStr 
    ? events.filter(e => e.date === selectedDayStr) 
    : [];

  return (
    <div className="space-y-6">
      {/* Header del Calendario */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-blue-100 text-blue-800 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-blue-200">
              Agenda Escolar 2026
            </span>
            <span className="text-slate-400 text-xs font-semibold">VECOL Intranet</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">{title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        {/* Selector de Mes */}
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 p-1.5 rounded-2xl">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-2 rounded-xl hover:bg-white text-slate-700 transition border border-transparent hover:border-slate-200 shadow-2xs"
            title="Mes Anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="text-center min-w-36">
            <span className="text-sm font-black text-slate-900 block">
              {MONTH_NAMES[month]} {year}
            </span>
          </div>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-2 rounded-xl hover:bg-white text-slate-700 transition border border-transparent hover:border-slate-200 shadow-2xs"
            title="Mes Siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Ribbon de Resumen de Asistencias (Exclusivo si hay rol de Alumno) */}
      {role === 'ALUMNO' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
              Asistencias (Presente)
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-emerald-600">{totalPresentes}</span>
              <span className="text-[10px] text-slate-400 font-semibold">días</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-rose-200 shadow-2xs bg-rose-50/30">
            <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 block mb-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 text-rose-600" />
              Faltas Registradas
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-rose-600">{totalFaltas}</span>
              <span className="text-[10px] text-rose-500 font-semibold">días marcados</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-2xs bg-amber-50/30">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 block mb-1">
              Tardanzas
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-amber-700">{totalTardanzas}</span>
              <span className="text-[10px] text-amber-600 font-semibold">registradas</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
              % Puntualidad / Asist.
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-blue-700">{porcentajeAsistencia}%</span>
              <span className="text-[10px] text-slate-400 font-semibold">en {MONTH_NAMES[month]}</span>
            </div>
          </div>
        </div>
      )}

      {/* Cuadrícula Principal del Calendario */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Días de la semana */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80 text-center py-3 text-xs font-black text-slate-700 tracking-wider uppercase">
          {DAY_NAMES.map(name => (
            <div key={name} className="px-1">{name}</div>
          ))}
        </div>

        {/* Celdas del mes */}
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
          {calendarCells.map((cell, idx) => {
            if (!cell.isCurrentMonth) {
              return (
                <div key={idx} className="min-h-24 p-2 bg-slate-50/40 text-slate-300 text-xs font-semibold select-none">
                  <span>{cell.day}</span>
                </div>
              );
            }

            // Asistencias en este día
            const dayAtts = attendances.filter(a => a.fecha === cell.dateStr);
            const hasFalta = dayAtts.some(a => a.estado === 'F');
            const hasTardanza = dayAtts.some(a => a.estado === 'T');
            const hasPresente = dayAtts.some(a => a.estado === 'P');

            // Eventos en este día
            const dayEvents = events.filter(e => e.date === cell.dateStr);
            const isSelected = selectedDayStr === cell.dateStr;

            return (
              <div 
                key={idx}
                onClick={() => setSelectedDayStr(cell.dateStr)}
                className={`min-h-24 p-2 transition-all cursor-pointer flex flex-col justify-between group relative ${
                  isSelected 
                    ? 'bg-blue-50/80 ring-2 ring-blue-600 z-10' 
                    : hasFalta 
                      ? 'bg-rose-50/40 hover:bg-rose-50/70' 
                      : 'hover:bg-slate-50/90'
                }`}
              >
                {/* Número de Día y Badges de Asistencia */}
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-black w-6 h-6 rounded-full flex items-center justify-center ${
                    isSelected 
                      ? 'bg-blue-600 text-white' 
                      : hasFalta 
                        ? 'bg-rose-600 text-white shadow-xs' 
                        : 'text-slate-800'
                  }`}>
                    {cell.day}
                  </span>

                  {/* Indicador de Falta para Alumno */}
                  {role === 'ALUMNO' && hasFalta && (
                    <span className="text-[9px] font-black text-rose-700 bg-rose-100 border border-rose-300 px-1.5 py-0.5 rounded-full animate-pulse shadow-2xs">
                      FALTA
                    </span>
                  )}
                  {role === 'ALUMNO' && !hasFalta && hasTardanza && (
                    <span className="text-[9px] font-black text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded-full">
                      TARDANZA
                    </span>
                  )}
                  {role === 'ALUMNO' && !hasFalta && !hasTardanza && hasPresente && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" title="Presente"></span>
                  )}
                </div>

                {/* Eventos Institucionales Marcados en la Fecha */}
                <div className="space-y-1 mt-1.5">
                  {dayEvents.map(e => (
                    <div 
                      key={e.id}
                      className="text-[9.5px] font-bold text-blue-900 bg-blue-100/90 border border-blue-300/80 px-1.5 py-0.5 rounded-md truncate shadow-2xs"
                      title={e.title}
                    >
                      📌 {e.title}
                    </div>
                  ))}
                </div>

                {/* Pie de Celda si tiene registros */}
                <div className="text-[9px] text-slate-400 text-right mt-1">
                  {dayAtts.length > 0 && role === 'ALUMNO' && (
                    <span>{dayAtts.length} reg.</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detalle del Día Seleccionado */}
      {selectedDayStr && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-blue-600" />
              <h3 className="font-black text-base text-slate-900">
                Detalle del Día: {selectedDayStr.split('-').reverse().join('/')}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDayStr(null)}
              className="text-xs font-bold text-slate-400 hover:text-slate-600"
            >
              Cerrar Detalle
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Eventos Institucionales en esta Fecha */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                Eventos Escolares ({selectedEvents.length})
              </h4>
              {selectedEvents.length === 0 ? (
                <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-slate-100">
                  No hay actividades institucionales programadas para esta fecha.
                </p>
              ) : (
                selectedEvents.map(e => (
                  <div key={e.id} className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-200 space-y-1">
                    <span className="font-bold text-xs text-blue-950 block">{e.title}</span>
                    <p className="text-xs text-blue-900/90 leading-relaxed">{e.content}</p>
                    {e.author && (
                      <span className="text-[10px] text-blue-700 font-medium block pt-1">
                        Publicado por: {e.author}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Asistencias del Alumno en esta Fecha */}
            {role === 'ALUMNO' && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Récord de Asistencia ({selectedAttendances.length})
                </h4>
                {selectedAttendances.length === 0 ? (
                  <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-slate-100">
                    No hay registro de asistencia ingresado en esta fecha (fin de semana o día no lectivo).
                  </p>
                ) : (
                  selectedAttendances.map((a, i) => (
                    <div 
                      key={i} 
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                        a.estado === 'F' ? 'bg-rose-50 border-rose-200' :
                        a.estado === 'T' ? 'bg-amber-50 border-amber-200' :
                        'bg-emerald-50 border-emerald-200'
                      }`}
                    >
                      <div>
                        <span className="font-bold text-slate-900 block">
                          {typeof a.curso === 'string' ? a.curso : a.curso?.name || 'Clase regular'}
                        </span>
                        {a.observacion && (
                          <span className="text-[10px] text-slate-500 italic block">{a.observacion}</span>
                        )}
                      </div>
                      <span className={`px-2.5 py-1 rounded-full font-black text-[10px] ${
                        a.estado === 'F' ? 'bg-rose-600 text-white' :
                        a.estado === 'T' ? 'bg-amber-600 text-white' :
                        'bg-emerald-600 text-white'
                      }`}>
                        {a.estado === 'F' ? 'FALTA' : a.estado === 'T' ? 'TARDANZA' : 'PRESENTE'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
