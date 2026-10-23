"use client"

import React, { useState, useTransition } from 'react';
import { login, logout } from './actions';
import Sidebar from '../components/layout/Sidebar';
import DocenteView from '../components/docente/DocenteView';
import AlumnoView from '../components/alumno/AlumnoView';
import DirectorView from '../components/director/DirectorView';
import AuxiliarView from '../components/auxiliar/AuxiliarView';
import DirectorioModal from '../components/auth/DirectorioModal';
import { 
  GraduationCap, 
  ShieldCheck, 
  Lock, 
  User as UserIcon, 
  Sparkles, 
  School, 
  CheckCircle2, 
  Eye, 
  EyeOff,
  Layers,
  ArrowRight,
  Users
} from 'lucide-react';

export default function ClientApp({ initialUser, initialData }: any) {
  const [user, setUser] = useState(initialUser);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [colegioSlug, setColegioSlug] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  // Pestaña activa del Sidebar
  const [activeTab, setActiveTab] = useState('inicio');
  const [showDirectorio, setShowDirectorio] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!colegioSlug) {
      return setError('Por favor, selecciona una Institución Educativa en el desplegable.');
    }

    startTransition(async () => {
      try {
        const res = await login(username, password, colegioSlug);
        if (res?.error) {
          setError(res.error);
        } else {
          // Redirigir al inicio para cargar la sesión autenticada con datos completos
          window.location.replace('/');
        }
      } catch (err: any) {
        setError(err.message || 'Error al conectar con el servidor.');
      }
    });
  };

  const handleQuickFill = (pin: string) => {
    setColegioSlug('virgen-del-carmen');
    setUsername(pin);
    setPassword(pin);
    setError('');
  };

  const handleLogout = async () => {
    await logout();
    window.location.replace('/');
  };

  // PANTALLA DE LOGIN PREMIUM MULTI-COLEGIO
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden font-sans">
        {/* Luces y Efectos de Fondo */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/20 rounded-full blur-[120px] pointer-events-none"></div>
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/5 rounded-full blur-[140px] pointer-events-none"></div>

        {/* Tarjeta Principal de Login estilo SaaS */}
        <div className="w-full max-w-4xl bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden border border-slate-200/80 z-10 grid grid-cols-1 md:grid-cols-12 transition-all">
          
          {/* Columna Izquierda: Branding Institucional (5 columnas) */}
          <div className="md:col-span-5 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
            {/* Decoración de fondo */}
            <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>

            <div>
              <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl p-3 flex items-center justify-center border border-white/20 shadow-xl mb-6">
                <GraduationCap className="w-10 h-10 text-blue-300 drop-shadow" />
              </div>

              {/* Nombre de la Empresa VECOL */}
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xs font-black tracking-widest text-white bg-blue-600 border border-blue-400 px-3 py-1 rounded-full inline-flex items-center gap-1.5 shadow-md">
                  <Sparkles className="w-3.5 h-3.5 fill-white text-white" />
                  VECOL
                </span>
                <span className="text-[10px] font-black uppercase tracking-widest text-blue-200 bg-blue-900/60 border border-blue-500/30 px-2.5 py-1 rounded-full">
                  Cloud 2026
                </span>
              </div>

              {colegioSlug ? (
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 px-2.5 py-0.5 rounded-full inline-block">
                    Campus Activo
                  </span>
                  <h1 className="text-2xl font-black tracking-tight leading-tight uppercase font-serif text-white pt-1">
                    {colegioSlug === 'virgen-del-carmen' ? 'I.E.P. Virgen del Carmen' : 'Campus Institucional'}
                  </h1>
                  <p className="text-xs text-blue-100/90 mt-2 font-medium leading-relaxed">
                    Portal Académico Oficial & Intranet Institucional de Pachacámac.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <h1 className="text-3xl font-black tracking-tight leading-tight uppercase font-sans text-white">
                    VECOL
                  </h1>
                  <p className="text-xs text-blue-100/90 font-medium leading-relaxed">
                    Plataforma SaaS Integral de Gestión Escolar, Registro Auxiliar de Calificaciones, Boletas Oficiales, Tesorería y Control Académico Multi-Colegio.
                  </p>
                </div>
              )}
            </div>

            {/* Pie de Marca Limpio sin viñetas de colegio */}
            <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between text-[11px] text-blue-200/80">
              <span>Solución Cloud Educativa</span>
              <span className="font-semibold text-blue-300">VECOL © 2026</span>
            </div>
          </div>

          {/* Columna Derecha: Formulario & Botones de Acceso Rápido (7 columnas) */}
          <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center space-y-6">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Iniciar Sesión</h2>
                <span className="text-[10px] font-black text-blue-800 bg-blue-100 px-2.5 py-0.5 rounded-full border border-blue-200">
                  VECOL Platform
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Ingresa con tu código de usuario de 4 dígitos o selecciona un acceso directo de prueba.
              </p>
            </div>

            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3.5 rounded-xl font-bold flex items-center gap-2 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              {/* Selector de Colegio */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5 flex items-center justify-between">
                  <span>Institución Educativa:</span>
                  <span className="text-[10px] text-blue-700 font-bold bg-blue-100/80 px-2 py-0.5 rounded-full flex items-center gap-1 border border-blue-200">
                    <Sparkles className="w-3 h-3 text-blue-600" /> Multi-Colegio VECOL
                  </span>
                </label>
                <div className="flex items-center gap-2.5 bg-slate-50/90 border border-slate-300 rounded-xl px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-600 transition-all">
                  <School className="w-4 h-4 text-blue-700 shrink-0" />
                  <select
                    className="w-full bg-transparent text-xs font-bold text-slate-900 outline-none cursor-pointer border-none p-0 focus:ring-0"
                    value={colegioSlug}
                    onChange={e => setColegioSlug(e.target.value)}
                  >
                    <option value="">-- Selecciona una Institución Educativa --</option>
                    <option value="virgen-del-carmen">I.E.P. Virgen del Carmen (Pachacámac)</option>
                  </select>
                </div>
              </div>

              {/* Input Usuario */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Código de Usuario (PIN 4 dígitos):
                </label>
                <div className="flex items-center gap-2.5 bg-slate-50/90 border border-slate-300 rounded-xl px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-600 transition-all">
                  <UserIcon className="w-4 h-4 text-slate-400 shrink-0" />
                  <input 
                    type="text" 
                    placeholder="Ej. 1000, 1001, 1003 o 2026"
                    maxLength={4}
                    className="w-full bg-transparent text-xs font-black text-slate-900 outline-none border-none p-0 focus:ring-0"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Input Contraseña */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Contraseña (PIN 4 dígitos):
                </label>
                <div className="flex items-center gap-2.5 bg-slate-50/90 border border-slate-300 rounded-xl px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-600 transition-all">
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  <input 
                    type={showPassword ? "text" : "password"} 
                    placeholder="••••"
                    maxLength={4}
                    className="w-full bg-transparent text-xs font-black text-slate-900 outline-none border-none p-0 focus:ring-0"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-600 shrink-0 p-1"
                    title={showPassword ? "Ocultar PIN" : "Mostrar PIN"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Botón de Ingreso */}
              <button
                type="submit"
                disabled={isPending}
                className="w-full bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-900 hover:from-blue-600 hover:to-indigo-800 text-white font-black text-xs py-3.5 rounded-xl transition-all shadow-lg shadow-blue-900/30 flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {isPending ? 'Verificando credenciales...' : 'Ingresar al Sistema'}
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </form>

            {/* Accesos Rápidos Interactivos de Prueba (1 Clic) */}
            <div className="pt-4 border-t border-slate-100">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-2 text-center">
                Accesos Directos de Demostración (Clic para rellenar)
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleQuickFill('1000')}
                  className="p-2.5 rounded-xl border border-purple-200 bg-purple-50/70 hover:bg-purple-100/90 text-left transition group shadow-2xs"
                >
                  <span className="font-bold text-purple-900 block text-[11px] group-hover:text-purple-950">👑 Directora</span>
                  <span className="text-[10px] text-purple-600">PIN: 1000</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickFill('1001')}
                  className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/90 text-left transition group shadow-2xs"
                >
                  <span className="font-bold text-emerald-900 block text-[11px] group-hover:text-emerald-950">📋 Auxiliar</span>
                  <span className="text-[10px] text-emerald-600">PIN: 1001</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickFill('1003')}
                  className="p-2.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100/90 text-left transition group shadow-2xs"
                >
                  <span className="font-bold text-blue-900 block text-[11px] group-hover:text-blue-950">👨‍🏫 Docente</span>
                  <span className="text-[10px] text-blue-700">PIN: 1003</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickFill('2026')}
                  className="p-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/90 text-left transition group shadow-2xs"
                >
                  <span className="font-bold text-indigo-900 block text-[11px] group-hover:text-indigo-950">🎓 Alumna Saori</span>
                  <span className="text-[10px] text-indigo-600">PIN: 2026</span>
                </button>
              </div>

              {/* Botón para abrir directorio completo de 151 usuarios */}
              <button
                type="button"
                onClick={() => {
                  if (!colegioSlug) setColegioSlug('virgen-del-carmen');
                  setShowDirectorio(true);
                }}
                className="mt-3 w-full py-2.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold transition flex items-center justify-center gap-2 shadow-2xs hover:shadow-xs cursor-pointer active:scale-[0.99]"
              >
                <Users className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Ver Todos los Alumnos y Docentes (151 Accesos)</span>
              </button>
            </div>

            {/* Modal con directorio completo oficial */}
            <DirectorioModal 
              isOpen={showDirectorio}
              onClose={() => setShowDirectorio(false)}
              onSelectUser={(code) => {
                if (!colegioSlug) setColegioSlug('virgen-del-carmen');
                handleQuickFill(code);
              }}
            />

          </div>
        </div>
      </div>
    );
  }

  // PLATAFORMA PRINCIPAL CON SIDEBAR (ESTÁNDAR CUBICOL / AULANOVA)
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row font-sans">
      {/* Sidebar Modular Rediseñado */}
      <Sidebar 
        user={user} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onLogout={handleLogout} 
      />

      {/* Área de Contenido Principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header con Información Académica */}
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex justify-between items-center no-print shadow-2xs sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xs font-black text-slate-900 uppercase tracking-tight">
                {user.colegio?.nombre || 'I.E.P. Virgen del Carmen'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:block text-right">
              <span className="text-[11px] font-bold text-slate-800 block">
                {user.firstName} {user.lastName}
              </span>
              <span className="text-[10px] text-slate-400 font-medium">
                {user.role === 'DIRECTOR' ? 'Dirección General' : user.role === 'AUXILIAR' ? 'Auxiliaría General' : user.role === 'DOCENTE' ? 'Plana Docente' : 'Estudiante'}
              </span>
            </div>

            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white font-black text-xs flex items-center justify-center shadow-sm border border-blue-400/30">
              {user.firstName[0]}{user.lastName[0]}
            </div>
          </div>
        </header>

        {/* Contenedor de Vistas según el Rol */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {user.role === 'DIRECTOR' && (
            <DirectorView 
              data={initialData} 
              user={user} 
              activeTab={activeTab} 
              setActiveTab={setActiveTab} 
            />
          )}

          {user.role === 'DOCENTE' && (
            <DocenteView 
              data={initialData} 
              user={user} 
              activeTab={activeTab} 
              setActiveTab={setActiveTab} 
            />
          )}

          {user.role === 'AUXILIAR' && (
            <AuxiliarView 
              data={initialData} 
              user={user} 
              activeTab={activeTab} 
              setActiveTab={setActiveTab} 
            />
          )}

          {user.role === 'ALUMNO' && (
            <AlumnoView 
              data={initialData} 
              user={user} 
              activeTab={activeTab} 
              setActiveTab={setActiveTab} 
            />
          )}
        </main>
      </div>
    </div>
  );
}
