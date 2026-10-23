"use client"

import React from 'react';
import { ClipboardCheck, Bell, ShieldCheck, Users } from 'lucide-react';
import AsistenciaModule from '../asistencia/AsistenciaModule';

export default function AuxiliarView({ data, user, activeTab, setActiveTab }: any) {
  return (
    <div className="space-y-6">
      {/* PESTAÑA: INICIO / PANEL AUXILIARÍA */}
      {activeTab === 'inicio' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-6 rounded-2xl shadow-lg border border-blue-900/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="text-blue-300 text-xs font-black uppercase tracking-widest block mb-1 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Auxiliaría General
              </span>
              <h2 className="text-2xl font-black">Bienvenida, {user.firstName} {user.lastName}</h2>
              <p className="text-blue-100 text-xs mt-1">
                Responsable del control diario de asistencia, tardanzas y justificaciones de Inicial, Primaria y Secundaria.
              </p>
            </div>
            <div>
              <button 
                onClick={() => setActiveTab('asistencia')}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition shadow flex items-center gap-1.5"
              >
                <ClipboardCheck className="w-4 h-4" />
                Tomar Asistencia Diaria
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-600" />
                Comunicados de Dirección
              </h3>
              <div className="space-y-3">
                {data.comunicados?.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No hay comunicados.</p>
                ) : (
                  data.comunicados?.map((c: any) => (
                    <div key={c.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                      <h4 className="font-bold text-slate-900 text-sm">{c.title}</h4>
                      <p className="text-xs text-slate-700 mt-1">{c.content}</p>
                      <span className="text-[10px] text-slate-500 font-semibold block mt-2">
                        {new Date(c.createdAt).toLocaleDateString('es-PE')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  Estado de la Población Estudiantil
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Actualmente el colegio cuenta con <strong>{data.alumnosCount || 132} estudiantes</strong> registrados en todos los grados escolares.
                  Como auxiliar, tienes la potestad delegada por la Dirección de marcar las asistencias, registrar tardanzas y verificar justificantes de inasistencia.
                </p>
              </div>
              <div className="pt-6">
                <button
                  onClick={() => setActiveTab('asistencia')}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-3 rounded-xl transition flex items-center justify-center gap-2 shadow"
                >
                  <ClipboardCheck className="w-4 h-4 text-blue-400" />
                  Ir al Registro de Asistencia
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA: CONTROL DE ASISTENCIA */}
      {activeTab === 'asistencia' && (
        <AsistenciaModule 
          grados={data.grados} 
          alumnos={data.todosAlumnos} 
          asistencias={data.asistencias} 
        />
      )}

      {/* PESTAÑA: COMUNICADOS */}
      {activeTab === 'comunicados' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" />
            Muro Oficial de Comunicados
          </h2>
          <div className="space-y-3">
            {data.comunicados?.map((c: any) => (
              <div key={c.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <h4 className="font-bold text-slate-900 text-sm">{c.title}</h4>
                <p className="text-xs text-slate-600 mt-1">{c.content}</p>
                <span className="text-[10px] text-slate-400 block mt-2">
                  Publicado el: {new Date(c.createdAt).toLocaleDateString('es-PE')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
