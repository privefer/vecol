"use client"

import React, { useState } from 'react';
import { 
  Home, 
  BookOpen, 
  ClipboardCheck, 
  FileText, 
  CreditCard, 
  MessageSquare, 
  Bell, 
  Users, 
  LogOut, 
  GraduationCap,
  Sparkles,
  ChevronRight,
  Menu,
  X,
  Calendar
} from 'lucide-react';

interface SidebarProps {
  user: {
    id: string;
    username: string;
    role: string;
    firstName: string;
    lastName: string;
    colegio?: {
      nombre: string;
      lema?: string;
      logoUrl?: string;
    };
  };
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
}

export default function Sidebar({ user, activeTab, setActiveTab, onLogout }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const colegioNombre = user.colegio?.nombre || 'I.E.P. Virgen del Carmen';

  // Menús según el rol
  const menuDocente = [
    { id: 'inicio', label: 'Pantalla Principal', icon: Home, desc: 'Muro y avisos' },
    { id: 'registros', label: 'Registro de Notas', icon: BookOpen, desc: 'I - IV Bimestres' },
    { id: 'tareas', label: 'Aula Virtual / Tareas', icon: FileText, desc: 'Actividades y notas' },
    { id: 'mensajes', label: 'Cuaderno de Control', icon: MessageSquare, desc: 'Comunicados y buzón' },
    { id: 'calendario', label: 'Calendario Escolar', icon: Calendar, desc: 'Agenda y eventos' },
  ];

  const menuAuxiliar = [
    { id: 'inicio', label: 'Panel de Auxiliaría', icon: Home, desc: 'Resumen escolar' },
    { id: 'asistencia', label: 'Control de Asistencia', icon: ClipboardCheck, desc: 'Pase de lista diario' },
    { id: 'comunicados', label: 'Comunicados Oficiales', icon: Bell, desc: 'Avisos de dirección' },
  ];

  const menuAlumno = [
    { id: 'inicio', label: 'Mi Panel', icon: Home, desc: 'Resumen general' },
    { id: 'boleta', label: 'Boleta de Notas Oficial', icon: BookOpen, desc: 'Formato descargable' },
    { id: 'tareas', label: 'Mis Tareas y Actividades', icon: FileText, desc: 'Entregas y feedback' },
    { id: 'calendario', label: 'Mi Calendario', icon: Calendar, desc: 'Faltas y eventos' },
    { id: 'asistencia', label: 'Mi Asistencia', icon: ClipboardCheck, desc: 'Récord de asistencia' },
    { id: 'pagos', label: 'Pensiones y Pagos Yape', icon: CreditCard, desc: 'Vouchers y estado' },
    { id: 'mensajes', label: 'Mensajes a Profesores', icon: MessageSquare, desc: 'Consultas académicas' },
  ];

  const menuDirector = [
    { id: 'inicio', label: 'Panel Institucional', icon: Home, desc: 'Métricas generales' },
    { id: 'boletas', label: 'Boletas Oficiales (Todas)', icon: BookOpen, desc: 'Libretas por aula y alumno' },
    { id: 'asistencia', label: 'Control de Asistencia', icon: ClipboardCheck, desc: 'Supervisión de aulas' },
    { id: 'comunicados', label: 'Emitir Comunicados', icon: Bell, desc: 'Difusión a la comunidad' },
    { id: 'calendario', label: 'Calendario Escolar', icon: Calendar, desc: 'Agenda y eventos' },
    { id: 'docentes', label: 'Plana Docente & Aulas', icon: Users, desc: 'Carga académica' },
    { id: 'pagos', label: 'Tesorería / Pagos Yape', icon: CreditCard, desc: 'Auditoría de ingresos' },
  ];

  const menuItems = user.role === 'DIRECTOR' 
    ? menuDirector 
    : user.role === 'AUXILIAR'
      ? menuAuxiliar
      : user.role === 'DOCENTE' 
        ? menuDocente 
        : menuAlumno;

  const roleBadgeStyle = {
    DIRECTOR: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    AUXILIAR: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    DOCENTE: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    ALUMNO: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  }[user.role] || 'bg-blue-500/20 text-blue-300 border-blue-500/30';

  return (
    <aside className="w-full lg:w-72 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 flex flex-col shrink-0 lg:min-h-screen border-r border-slate-800/80 shadow-2xl no-print">
      {/* Brand Header */}
      <div className="p-4 lg:p-5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/70 backdrop-blur-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-700 to-slate-900 flex items-center justify-center text-white font-black shadow-lg shadow-blue-600/30 border border-blue-400/30 shrink-0">
            <GraduationCap className="w-6 h-6 drop-shadow" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-black text-xs lg:text-sm text-white tracking-tight truncate">{colegioNombre}</h2>
            <span className="text-[10px] text-blue-300 font-semibold tracking-wider uppercase block flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse shadow-sm shadow-emerald-400/50"></span>
              Plataforma Cloud
            </span>
          </div>
        </div>

        {/* Botón Hamburger solo en móvil */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition"
          aria-label="Abrir menú"
        >
          {mobileOpen ? <X className="w-5 h-5 text-blue-400" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Contenedor colapsable en móvil / siempre visible en desktop */}
      <div className={`${mobileOpen ? 'block' : 'hidden'} lg:flex flex-col flex-1`}>
        {/* Perfil del Usuario */}
        <div className="p-4 mx-3 my-3 rounded-2xl bg-gradient-to-br from-slate-800/80 to-slate-900/90 border border-slate-700/60 shadow-lg flex items-center gap-3 relative overflow-hidden group">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-800 text-white font-black flex items-center justify-center text-sm shadow-md border border-blue-500/30 shrink-0">
            {user.firstName[0]}{user.lastName[0]}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-black text-white truncate group-hover:text-blue-300 transition-colors">
              {user.firstName} {user.lastName}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${roleBadgeStyle}`}>
                {user.role}
              </span>
              <span className="text-[10px] text-slate-400 font-mono bg-slate-800/60 px-1.5 py-0.5 rounded border border-slate-700/50">
                PIN {user.username}
              </span>
            </div>
          </div>
        </div>

        {/* Menú de Navegación */}
        <div className="px-3 pt-2 pb-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-3">
            Módulos del Sistema
          </span>
        </div>

        <nav className="flex-1 px-3 py-1 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 relative group ${
                  isActive 
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black shadow-lg shadow-blue-600/25' 
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white font-medium'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`p-1.5 rounded-lg transition-colors ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400 group-hover:text-blue-400 group-hover:bg-slate-700'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="block truncate leading-tight">{item.label}</span>
                    <span className={`text-[10px] block truncate font-normal ${
                      isActive ? 'text-blue-100' : 'text-slate-400 group-hover:text-slate-300'
                    }`}>
                      {item.desc}
                    </span>
                  </div>
                </div>

                {isActive && (
                  <div className="w-1.5 h-6 bg-white rounded-full shadow-sm ml-2"></div>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer del Sidebar */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/40 space-y-2 mt-auto">
          <div className="flex items-center justify-between px-2 text-[10px] text-slate-400 font-medium">
            <span className="font-bold text-slate-300">VECOL Intranet</span>
            <span className="flex items-center gap-1 text-emerald-400">
              <Sparkles className="w-3 h-3" /> v2.4 Activo
            </span>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 transition-all border border-rose-500/20 active:scale-[0.98]"
          >
            <LogOut className="w-4 h-4" />
            Cerrar Sesión
          </button>
        </div>
      </div>
    </aside>
  );
}
