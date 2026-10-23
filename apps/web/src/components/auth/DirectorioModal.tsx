"use client";

import React, { useState, useMemo } from 'react';
import { Search, X, User, GraduationCap, Shield, ClipboardCheck } from 'lucide-react';
import usersData from '../../lib/user_directory.json';

interface DirectorioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectUser: (code: string) => void;
}

export default function DirectorioModal({ isOpen, onClose, onSelectUser }: DirectorioModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<'ALL' | 'DOCENTE' | 'ALUMNO' | 'STAFF'>('ALL');
  const [selectedGrado, setSelectedGrado] = useState<string>('ALL');

  const gradosList = useMemo(() => {
    const set = new Set<string>();
    usersData.forEach((u: any) => {
      if (u.role === 'ALUMNO' && u.grado) {
        set.add(u.grado);
      }
    });
    return Array.from(set);
  }, []);

  const filteredUsers = useMemo(() => {
    return usersData.filter((u: any) => {
      if (selectedRole === 'DOCENTE' && u.role !== 'DOCENTE') return false;
      if (selectedRole === 'ALUMNO' && u.role !== 'ALUMNO') return false;
      if (selectedRole === 'STAFF' && u.role !== 'DIRECTOR' && u.role !== 'AUXILIAR') return false;

      if (selectedRole === 'ALUMNO' && selectedGrado !== 'ALL' && u.grado !== selectedGrado) {
        return false;
      }

      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchCode = u.code.toLowerCase().includes(query);
        const matchName = u.name.toLowerCase().includes(query);
        const matchGrado = (u.grado || '').toLowerCase().includes(query);
        return matchCode || matchName || matchGrado;
      }

      return true;
    });
  }, [searchTerm, selectedRole, selectedGrado]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div 
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Cabecera del Modal */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400 font-black">
              #
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-white">
                Nómina Oficial de Códigos de Acceso (4 Dígitos)
              </h3>
              <p className="text-[11px] text-slate-400">
                17 Profesores, 132 Alumnos, Dirección y Auxiliar • Clic en cualquier usuario para autocompletar credenciales
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
            title="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de Filtros y Búsqueda */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3 shrink-0">
          <div className="flex flex-col sm:flex-row gap-2.5">
            {/* Buscador */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input 
                type="text"
                placeholder="Buscar por nombre, código de 4 dígitos o grado..."
                className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-4 py-2 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                autoFocus
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Pestañas de Roles */}
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 text-xs font-bold shrink-0">
              <button
                onClick={() => { setSelectedRole('ALL'); setSelectedGrado('ALL'); }}
                className={`px-3 py-1.5 rounded-lg transition ${
                  selectedRole === 'ALL' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todos (151)
              </button>
              <button
                onClick={() => { setSelectedRole('DOCENTE'); setSelectedGrado('ALL'); }}
                className={`px-3 py-1.5 rounded-lg transition ${
                  selectedRole === 'DOCENTE' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Docentes (17)
              </button>
              <button
                onClick={() => setSelectedRole('ALUMNO')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  selectedRole === 'ALUMNO' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Alumnos (132)
              </button>
              <button
                onClick={() => { setSelectedRole('STAFF'); setSelectedGrado('ALL'); }}
                className={`px-2.5 py-1.5 rounded-lg transition ${
                  selectedRole === 'STAFF' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Dirección / Aux.
              </button>
            </div>
          </div>

          {/* Subfiltro por Grado si está en Alumnos */}
          {selectedRole === 'ALUMNO' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] font-semibold">
              <span className="text-slate-400 font-bold shrink-0 mr-1">Filtrar Grado:</span>
              <button
                onClick={() => setSelectedGrado('ALL')}
                className={`px-2.5 py-1 rounded-lg shrink-0 transition ${
                  selectedGrado === 'ALL' ? 'bg-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Todos los Grados
              </button>
              {gradosList.map(g => (
                <button
                  key={g}
                  onClick={() => setSelectedGrado(g)}
                  className={`px-2.5 py-1 rounded-lg shrink-0 transition ${
                    selectedGrado === g ? 'bg-blue-700 text-white font-bold' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Lista de Usuarios */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredUsers.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              No se encontraron usuarios con el término &ldquo;{searchTerm}&rdquo;
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredUsers.map((u: any) => {
                const isDocente = u.role === 'DOCENTE';
                const isDirector = u.role === 'DIRECTOR';
                const isAuxiliar = u.role === 'AUXILIAR';

                return (
                  <div
                    key={u.code}
                    onClick={() => {
                      onSelectUser(u.code);
                      onClose();
                    }}
                    className="p-3 rounded-xl border border-slate-200 hover:border-blue-500 bg-white hover:bg-blue-50/50 transition-all flex items-center justify-between gap-2.5 cursor-pointer group shadow-2xs hover:shadow-md"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold ${
                        isDirector ? 'bg-purple-100 text-purple-700 border border-purple-200' :
                        isAuxiliar ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                        isDocente ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                        'bg-indigo-100 text-indigo-700 border border-indigo-200'
                      }`}>
                        {isDirector ? <Shield className="w-4 h-4" /> :
                         isAuxiliar ? <ClipboardCheck className="w-4 h-4" /> :
                         isDocente ? <User className="w-4 h-4" /> :
                         <GraduationCap className="w-4 h-4" />}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-xs text-slate-900 group-hover:text-blue-900 truncate">
                            {u.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
                          <span className={`px-1.5 py-0.2 rounded font-black ${
                            isDirector ? 'bg-purple-100 text-purple-800' :
                            isAuxiliar ? 'bg-emerald-100 text-emerald-800' :
                            isDocente ? 'bg-blue-100 text-blue-800' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {u.grado || u.role}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="bg-slate-900 text-white font-mono font-black text-xs px-2 py-1 rounded-lg group-hover:bg-blue-600 transition">
                        {u.code}
                      </div>
                      <span className="text-[9px] text-slate-400 block mt-0.5 font-bold">PIN: {u.pin}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pie de Página */}
        <div className="bg-slate-100 px-5 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 shrink-0">
          <span>
            Mostrando <strong>{filteredUsers.length}</strong> de {usersData.length} usuarios oficiales
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 font-bold text-slate-800 transition cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
