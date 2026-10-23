"use client"

import React, { useState } from 'react';
import { Calendar, Check, Search, ShieldCheck } from 'lucide-react';
import { saveAsistencia, marcarTodosAsistencia } from '../../app/actions';

export default function AsistenciaModule({ grados, alumnos, asistencias }: any) {
  const [fecha, setFecha] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedGradoId, setSelectedGradoId] = useState<string>(grados?.[0]?.id || '');
  const [filtroTexto, setFiltroTexto] = useState('');

  const gradoActual = (grados || []).find((g: any) => g.id === selectedGradoId);
  
  // Alumnos del grado seleccionado
  const alumnosGrado = (alumnos || []).filter((a: any) => {
    const matGradoId = a.matriculas?.[0]?.gradoId;
    return matGradoId === selectedGradoId;
  }).filter((a: any) => {
    if (!filtroTexto) return true;
    const full = `${a.lastName} ${a.firstName}`.toLowerCase();
    return full.includes(filtroTexto.toLowerCase());
  });

  const cursoReferenciaId = gradoActual?.cursos?.[0]?.id || 'asistencia_general';

  // Contadores del día para este salón
  let presentes = 0;
  let tardanzas = 0;
  let faltas = 0;
  let justificadas = 0;

  alumnosGrado.forEach((al: any) => {
    const reg = (asistencias || []).find(
      (as: any) => as.matriculaId === al.matriculas?.[0]?.id && as.fecha === fecha
    );
    const est = reg?.estado || 'P';
    if (est === 'P') presentes++;
    else if (est === 'T') tardanzas++;
    else if (est === 'F') faltas++;
    else if (est === 'J') justificadas++;
  });

  const handleMarcarTodos = async (estado: string) => {
    const matIds = alumnosGrado.map((a: any) => a.matriculas?.[0]?.id).filter(Boolean);
    if (matIds.length === 0) return;
    await marcarTodosAsistencia(matIds, cursoReferenciaId, fecha, estado);
    alert(`Se marcaron todos los alumnos como ${estado === 'P' ? 'PRESENTES' : estado}`);
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      {/* Header del Módulo de Asistencia */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-blue-600 text-white font-black px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              Exclusivo Dirección & Auxiliaría
            </span>
          </div>
          <h2 className="text-xl font-black text-slate-900 mt-1">Control Diario de Asistencia Escolar</h2>
          <p className="text-xs text-slate-500">
            Registro oficial de asistencia, tardanzas y justificaciones de todos los niveles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 p-1.5 rounded-xl">
            <Calendar className="w-4 h-4 text-slate-500 ml-1" />
            <input 
              type="date"
              className="bg-transparent font-bold text-xs text-slate-900 focus:outline-none"
              value={fecha}
              onChange={e => setFecha(e.target.value)}
            />
          </div>

          <button
            onClick={() => handleMarcarTodos('P')}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition shadow flex items-center gap-1.5"
            title="Marcar todos como presentes hoy"
          >
            <Check className="w-4 h-4" />
            Todos Presentes
          </button>
        </div>
      </div>

      {/* Selector de Aula / Grado */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(grados || []).map((g: any) => {
              const isSelected = g.id === selectedGradoId;
              return (
                <button
                  key={g.id}
                  onClick={() => setSelectedGradoId(g.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isSelected 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30' 
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {g.name}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input 
              type="text"
              placeholder="Buscar estudiante..."
              className="w-full border border-slate-300 pl-9 pr-3 py-2 rounded-xl text-xs font-medium text-slate-900 bg-slate-50"
              value={filtroTexto}
              onChange={e => setFiltroTexto(e.target.value)}
            />
          </div>
        </div>

        {/* Resumen Estadístico del Salón */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-center">
          <div className="bg-emerald-50/80 border border-emerald-200/80 p-2.5 rounded-xl">
            <span className="text-xl font-black text-emerald-700 block">{presentes}</span>
            <span className="text-[11px] font-bold text-emerald-900">Presentes (P)</span>
          </div>
          <div className="bg-slate-100 border border-slate-300 p-2.5 rounded-xl">
            <span className="text-xl font-black text-slate-800 block">{tardanzas}</span>
            <span className="text-[11px] font-bold text-slate-700">Tardanzas (T)</span>
          </div>
          <div className="bg-rose-50/80 border border-rose-200/80 p-2.5 rounded-xl">
            <span className="text-xl font-black text-rose-700 block">{faltas}</span>
            <span className="text-[11px] font-bold text-rose-900">Faltas (F)</span>
          </div>
          <div className="bg-blue-50/80 border border-blue-200/80 p-2.5 rounded-xl">
            <span className="text-xl font-black text-blue-700 block">{justificadas}</span>
            <span className="text-[11px] font-bold text-blue-900">Justificadas (J)</span>
          </div>
        </div>
      </div>

      {/* Tabla de Asistencia del Grado */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
          <span className="font-bold text-sm text-slate-900">
            Nómina de {gradoActual?.name || 'Aula seleccionada'} ({alumnosGrado.length} estudiantes)
          </span>
          <span className="text-xs text-slate-500 font-medium">Fecha: {fecha}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="p-3 w-10 text-center">N°</th>
                <th className="p-3">APELLIDOS Y NOMBRES</th>
                <th className="p-3 text-center w-48">ESTADO DE ASISTENCIA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {alumnosGrado.length === 0 ? (
                <tr>
                  <td colSpan={3} className="p-6 text-center text-slate-400 italic">
                    No se encontraron estudiantes en este grado.
                  </td>
                </tr>
              ) : (
                alumnosGrado.map((al: any, idx: number) => {
                  const reg = (asistencias || []).find(
                    (as: any) => as.matriculaId === al.matriculas?.[0]?.id && as.fecha === fecha
                  );
                  const estadoActual = reg?.estado || 'P';

                  return (
                    <tr key={al.id} className="hover:bg-slate-50 transition">
                      <td className="p-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                      <td className="p-3 font-semibold text-slate-900 whitespace-nowrap">
                        {al.lastName}, {al.firstName}
                      </td>
                      <td className="p-3 text-center">
                        <AsistenciaRowButtons 
                          matriculaId={al.matriculas?.[0]?.id}
                          cursoId={cursoReferenciaId}
                          fecha={fecha}
                          estadoActual={estadoActual}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AsistenciaRowButtons({ matriculaId, cursoId, fecha, estadoActual }: any) {
  const [estado, setEstado] = useState(estadoActual);

  const handleClick = async (nuevoEstado: string) => {
    setEstado(nuevoEstado);
    await saveAsistencia(matriculaId, cursoId, fecha, nuevoEstado);
  };

  const getStyle = (btnEstado: string) => {
    const isSelected = estado === btnEstado;
    if (btnEstado === 'P') {
      return isSelected ? 'bg-emerald-600 text-white font-bold shadow' : 'text-emerald-700 hover:bg-emerald-50';
    }
    if (btnEstado === 'T') {
      return isSelected ? 'bg-slate-700 text-white font-bold shadow' : 'text-slate-700 hover:bg-slate-100';
    }
    if (btnEstado === 'F') {
      return isSelected ? 'bg-rose-600 text-white font-bold shadow' : 'text-rose-700 hover:bg-rose-50';
    }
    if (btnEstado === 'J') {
      return isSelected ? 'bg-blue-600 text-white font-bold shadow' : 'text-blue-700 hover:bg-blue-50';
    }
    return '';
  };

  return (
    <div className="inline-flex rounded-xl border border-slate-300 p-0.5 bg-slate-50 gap-1 shadow-2xs">
      <button 
        onClick={() => handleClick('P')}
        className={`w-9 h-7 rounded-lg text-xs font-black transition ${getStyle('P')}`}
        title="Presente"
      >
        P
      </button>
      <button 
        onClick={() => handleClick('T')}
        className={`w-9 h-7 rounded-lg text-xs font-black transition ${getStyle('T')}`}
        title="Tardanza"
      >
        T
      </button>
      <button 
        onClick={() => handleClick('F')}
        className={`w-9 h-7 rounded-lg text-xs font-black transition ${getStyle('F')}`}
        title="Falta Injustificada"
      >
        F
      </button>
      <button 
        onClick={() => handleClick('J')}
        className={`w-9 h-7 rounded-lg text-xs font-black transition ${getStyle('J')}`}
        title="Falta Justificada"
      >
        J
      </button>
    </div>
  );
}
