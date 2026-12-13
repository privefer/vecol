"use client"

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  BookOpen, 
  CreditCard, 
  Bell, 
  CheckCircle, 
  XCircle, 
  DollarSign, 
  GraduationCap,
  Plus,
  Send,
  Eye,
  ExternalLink,
  Search,
  Filter,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  Calendar,
  CalendarDays,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  ChevronDown
} from 'lucide-react';
import { 
  addComunicado, 
  toggleAutorizarBimestre, 
  toggleAutorizarTodasBoletas,
  aprobarPago,
  rechazarPago,
  obtenerConfiguracionesMensualidad,
  procesarSuspensionAutomatica,
  obtenerAlumnosSuspendidos,
  reactivarAlumno
} from '../../app/actions';
import AsistenciaModule from '../asistencia/AsistenciaModule';
import BoletaOficial from '../boleta/BoletaOficial';
import CalendarWidget from '../calendar/CalendarWidget';
import { calculatePromedios } from '../../lib/calificaciones';

export default function DirectorView({ data, user, activeTab, setActiveTab }: any) {
  const [comunicadoTitulo, setComunicadoTitulo] = useState('');
  const [comunicadoContenido, setComunicadoContenido] = useState('');
  const [comunicadoTarget, setComunicadoTarget] = useState<'GENERAL' | 'DOCENTES' | 'GRADOS'>('GENERAL');
  const [comunicadoGrados, setComunicadoGrados] = useState<string[]>([]);
  const [comunicadoFechaEvento, setComunicadoFechaEvento] = useState('');
  const [isPublicando, setIsPublicando] = useState(false);
  const [docenteFiltro, setDocenteFiltro] = useState('');
  
  // Estados para Pagos Profesionalizado
  const [pagoTabFiltro, setPagoTabFiltro] = useState('TODOS');
  const [pagoFiltroMes, setPagoFiltroMes] = useState<number | null>(null);
  const [pagoFiltroAnio, setPagoFiltroAnio] = useState<number | null>(null);
  const [pagoBusqueda, setPagoBusqueda] = useState('');
  const [previewVoucher, setPreviewVoucher] = useState<{
    id: string;
    url: string;
    alumno: string;
    concepto: string;
    monto: number;
    op?: string;
    estado: string;
  } | null>(null);
  const [showRechazarModal, setShowRechazarModal] = useState<{
    pagoId: string;
    alumno: string;
    concepto: string;
  } | null>(null);
  const [rechazoMotivo, setRechazoMotivo] = useState('');
  const [pagosRecargando, setPagosRecargando] = useState(false);
  const [periodosPagoDisponibles, setPeriodosPagoDisponibles] = useState<any[]>([]);
  const [suspensiones, setSuspensiones] = useState<any[]>([]);
  const [mostrarSuspensiones, setMostrarSuspensiones] = useState(false);

  // Bimestres y autorización
  const [bimestresList, setBimestresList] = useState<any[]>(
    data.periodoActivo?.bimestres || data.bimestres || []
  );

  // Estados para Módulo de Boletas Oficiales de Dirección
  const [selectedGradoId, setSelectedGradoId] = useState<string>(data.grados?.[0]?.id || '');
  const [boletaModal, setBoletaModal] = useState<{
    gradoName: string;
    gradoId: string;
    cursos: any[];
    alumnos: any[];
    currentAlumnoIndex: number;
  } | null>(null);

  const gradoSeleccionado = (data.grados || []).find((g: any) => g.id === selectedGradoId) || data.grados?.[0];
  const cursosDelGradoSeleccionado = gradoSeleccionado?.cursos || [];
  const alumnosDelGradoSeleccionado = (data.todosAlumnos || []).filter((a: any) =>
    a.matriculas?.some((m: any) => m.gradoId === (gradoSeleccionado?.id || selectedGradoId))
  );

  const handleOpenBoleta = (
    alumnosList: any[],
    alumnoIndex: number,
    gradoName: string,
    gradoId: string,
    cursosList: any[]
  ) => {
    setBoletaModal({
      gradoName,
      gradoId,
      cursos: cursosList,
      alumnos: alumnosList,
      currentAlumnoIndex: alumnoIndex
    });
  };

  const currentAlumnoBoleta = boletaModal ? boletaModal.alumnos[boletaModal.currentAlumnoIndex] : null;
  const boletaCursosLive = boletaModal && currentAlumnoBoleta ? boletaModal.cursos.map((c: any) => {
    const matId = currentAlumnoBoleta.matriculas?.[0]?.id;
    const notasBim: { [b: number]: number | null } = {};
    for (let b = 1; b <= 4; b++) {
      const bimObj = (data.bimestres || []).find((bim: any) => bim.number === b);
      const reg = (data.registrosNotas || []).find(
        (r: any) => r.matriculaId === matId && 
                    r.cursoId === c.id && 
                    (bimObj ? (r.bimestreId === bimObj.id || r.bimestre?.number === b) : true)
      );
      if (reg) {
        const { promBim } = calculatePromedios(reg);
        notasBim[b] = promBim;
      } else {
        notasBim[b] = null;
      }
    }
    return {
      id: c.id,
      name: c.name,
      notas: notasBim
    };
  }) : [];

  const handlePublicarComunicado = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comunicadoTitulo || !comunicadoContenido) {
      return alert("Completa el título y contenido del comunicado.");
    }
    if (comunicadoTarget === 'GRADOS' && comunicadoGrados.length === 0) {
      return alert("Por favor, selecciona al menos un grado destinatario.");
    }

    setIsPublicando(true);
    try {
      const res = await addComunicado(
        comunicadoTitulo, 
        comunicadoContenido, 
        comunicadoGrados, 
        comunicadoTarget,
        comunicadoFechaEvento || undefined
      );
      if (res?.error) {
        alert(res.error);
      } else {
        alert("Comunicado publicado exitosamente.");
        setComunicadoTitulo('');
        setComunicadoContenido('');
        setComunicadoGrados([]);
        setComunicadoFechaEvento('');
        window.location.reload();
      }
    } catch (err: any) {
      alert("Error al publicar comunicado: " + err.message);
    } finally {
      setIsPublicando(false);
    }
  };

  const handleToggleBimestre = async (bimId: string, currentVal: boolean) => {
    const res = await toggleAutorizarBimestre(bimId, !currentVal);
    if (res?.error) return alert(res.error);
    setBimestresList((prev: any) => 
      prev.map((b: any) => b.id === bimId ? { ...b, autorizado: !currentVal } : b)
    );
    alert(!currentVal ? "Bimestre autorizado para consulta de alumnos." : "Bimestre puesto en espera.");
  };

  const handleToggleTodasBoletas = async (autorizar: boolean) => {
    const periodoId = data.periodoActivo?.id || bimestresList[0]?.periodoId;
    if (!periodoId) return alert("No hay periodo escolar activo.");
    const res = await toggleAutorizarTodasBoletas(periodoId, autorizar);
    if (res?.error) return alert(res.error);
    setBimestresList((prev: any) => 
      prev.map((b: any) => ({ ...b, autorizado: autorizar }))
    );
    alert(autorizar ? "Todas las boletas oficiales fueron autorizadas para los alumnos." : "Todas las boletas puestas en espera.");
  };

  const todasAutorizadas = bimestresList.length > 0 && bimestresList.every((b: any) => b.autorizado);

  // Eventos de calendario para Dirección
  const calendarEvents = (data.comunicados || [])
    .filter((c: any) => Boolean(c.fechaEvento))
    .map((c: any) => ({
      id: c.id,
      title: c.title,
      content: c.content,
      date: c.fechaEvento,
      author: c.author ? `${c.author.firstName} ${c.author.lastName}` : 'Dirección'
    }));

  // Cargar periodos de pago disponibles para filtros
  useEffect(() => {
    const cargarPeriodos = async () => {
      const res = await obtenerConfiguracionesMensualidad();
      if (res.success) {
        setPeriodosPagoDisponibles(res.configs.map((c: any) => ({
          mes: c.mes,
          anio: c.anio,
          configuracionMensualidad: c
        })));
      }
    };
    cargarPeriodos();
  }, []);

  // Cargar suspensiones al montar
  useEffect(() => {
    const cargarSuspensiones = async () => {
      const res = await obtenerAlumnosSuspendidos();
      if (res.success) setSuspensiones(res.suspensiones);
    };
    cargarSuspensiones();
  }, []);

  const handleAprobarPago = async (pagoId: string) => {
    const res = await aprobarPago(pagoId);
    if (res?.error) return alert(res.error);
    alert("Pago aprobado exitosamente.");
    window.location.reload();
  };

  const handleRechazarPagoConMotivo = async () => {
    if (!showRechazarModal || !rechazoMotivo.trim()) return;
    const res = await rechazarPago(showRechazarModal.pagoId, rechazoMotivo.trim());
    if (res?.error) return alert(res.error);
    alert("Pago rechazado y alumno notificado.");
    setShowRechazarModal(null);
    setRechazoMotivo('');
    window.location.reload();
  };

  const handleEjecutarSuspensionAutomatica = async () => {
    if (!confirm("¿Ejecutar proceso automático de suspensión por pagos vencidos? Esto suspenderá a alumnos sin pago aprobado del mes anterior.")) return;
    const res = await procesarSuspensionAutomatica();
    if (res?.error) return alert(res.error);
    alert(`Proceso completado: ${res.suspendidos} suspendidos, ${res.conPagoAprobado} con pago aprobado, ${res.conPagoPendiente} con comprobante en validación.`);
    window.location.reload();
  };

  const handleReactivarAlumno = async (alumnoId: string, periodoPagoId: string) => {
    if (!confirm("¿Reactivar a este alumno? Se restaurará su acceso al sistema.")) return;
    const res = await reactivarAlumno(alumnoId, periodoPagoId);
    if (res?.error) return alert(res.error);
    alert("Alumno reactivado exitosamente.");
    window.location.reload();
  };

  // Métricas financieras
  const pagos = data.todosPagos || [];
  const totalRecaudado = pagos
    .filter((p: any) => p.estado === 'APROBADO')
    .reduce((acc: number, p: any) => acc + (p.monto || 0), 0);
  const pagosPendientes = pagos.filter((p: any) => p.estado === 'PENDIENTE_VALIDACION');

  // Filtrar pagos según filtros activos
  const pagosFiltrados = pagos.filter((p: any) => {
    if (pagoTabFiltro !== 'TODOS' && p.estado !== pagoTabFiltro) return false;
    if (pagoFiltroMes && p.periodoPago?.mes !== pagoFiltroMes) return false;
    if (pagoFiltroAnio && p.periodoPago?.anio !== pagoFiltroAnio) return false;
    if (!pagoBusqueda) return true;
    const q = pagoBusqueda.toLowerCase();
    const alName = `${p.alumno?.lastName} ${p.alumno?.firstName}`.toLowerCase();
    const op = (p.numeroOperacion || '').toLowerCase();
    const concepto = (p.concepto || '').toLowerCase();
    return alName.includes(q) || op.includes(q) || concepto.includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Modal de Boleta Oficial para Directora con navegación interactiva alumno por alumno */}
      {boletaModal && currentAlumnoBoleta && (
        <BoletaOficial 
          alumno={{
            id: currentAlumnoBoleta.id,
            firstName: currentAlumnoBoleta.firstName,
            lastName: currentAlumnoBoleta.lastName,
            gradoName: boletaModal.gradoName
          }} 
          cursos={boletaCursosLive} 
          onClose={() => setBoletaModal(null)}
          isModal={true}
          alumnoIndex={boletaModal.currentAlumnoIndex}
          totalAlumnos={boletaModal.alumnos.length}
          onPrevAlumno={() => {
            if (boletaModal.currentAlumnoIndex > 0) {
              setBoletaModal({
                ...boletaModal,
                currentAlumnoIndex: boletaModal.currentAlumnoIndex - 1
              });
            }
          }}
          onNextAlumno={() => {
            if (boletaModal.currentAlumnoIndex < boletaModal.alumnos.length - 1) {
              setBoletaModal({
                ...boletaModal,
                currentAlumnoIndex: boletaModal.currentAlumnoIndex + 1
              });
            }
          }}
        />
      )}

      {/* Contenedor de pestañas: Oculto en impresión cuando el modal de boleta está activo para garantizar 1 sola hoja de impresión */}
      <div className={boletaModal ? "print:hidden hide-when-printing-modal space-y-6" : "space-y-6"}>
        {/* PESTAÑA: INICIO / PANEL INSTITUCIONAL */}
        {activeTab === 'inicio' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-6 rounded-2xl shadow-lg border border-blue-900/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <span className="text-blue-300 text-xs font-black uppercase tracking-widest block mb-1">
                  Dirección General
                </span>
                <h2 className="text-2xl font-black">{user.firstName} {user.lastName}</h2>
                <p className="text-blue-100 text-xs mt-1">
                  Panel central de supervisión pedagógica, plana docente y tesorería escolar.
                </p>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => setActiveTab('comunicados')}
                  className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow flex items-center gap-1.5"
                >
                  <Bell className="w-4 h-4" />
                  Nuevo Comunicado
                </button>
                <button 
                  onClick={() => setActiveTab('pagos')}
                  className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow flex items-center gap-1.5 border border-slate-700"
                >
                  <CreditCard className="w-4 h-4" />
                  Auditoría Yape
                </button>
              </div>
            </div>

            {/* Tarjetas KPI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center font-bold">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-2xl font-black text-slate-900 block">{data.alumnosCount || 129}</span>
                  <span className="text-xs text-slate-500 font-medium">Alumnos Matriculados</span>
                </div>
              </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <span className="text-2xl font-black text-slate-900 block">{data.docentesList?.length || 18}</span>
                <span className="text-xs text-slate-500 font-medium">Docentes en Plana</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <span className="text-2xl font-black text-emerald-700 block">S/. {totalRecaudado.toFixed(2)}</span>
                <span className="text-xs text-slate-500 font-medium">Recaudado (Pensiones)</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center font-bold">
                <CreditCard className="w-6 h-6" />
              </div>
              <div>
                <span className="text-2xl font-black text-purple-700 block">{pagosPendientes.length}</span>
                <span className="text-xs text-slate-500 font-medium">Vouchers por Aprobar</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Últimos Comunicados */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-600" />
                Comunicados Emitidos
              </h3>
              <div className="space-y-3">
                {data.comunicados?.map((c: any) => (
                  <div key={c.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <h4 className="font-bold text-slate-900 text-sm">{c.title}</h4>
                    <p className="text-xs text-slate-600 mt-1">{c.content}</p>
                    <span className="text-[10px] text-slate-400 block mt-2">
                      {new Date(c.createdAt).toLocaleDateString('es-PE')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Vouchers Recientes */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-purple-600" />
                Vouchers de Pago Recientes
              </h3>
              <div className="space-y-3">
                {pagos.slice(0, 5).map((p: any) => (
                  <div key={p.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-900 block">{p.alumno?.lastName}, {p.alumno?.firstName}</span>
                      <span className="text-slate-500 font-medium">{p.concepto} • S/. {p.monto.toFixed(2)}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      p.estado === 'APROBADO' ? 'bg-emerald-100 text-emerald-800' :
                      p.estado === 'RECHAZADO' ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-900'
                    }`}>
                      {p.estado}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA: ASISTENCIA INSTITUCIONAL */}
      {activeTab === 'asistencia' && (
        <AsistenciaModule 
          grados={data.grados} 
          alumnos={data.todosAlumnos} 
          asistencias={data.asistencias} 
        />
      )}

      {/* PESTAÑA: COMUNICADOS */}
      {activeTab === 'comunicados' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <h2 className="text-xl font-bold text-slate-900">Emisión de Comunicados Institucionales</h2>
            <p className="text-xs text-slate-500">
              Envía avisos oficiales y agenda actividades en el calendario escolar de docentes y estudiantes.
            </p>
          </div>

          <form onSubmit={handlePublicarComunicado} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-5">
            <h3 className="font-bold text-base text-slate-900">Redactar Comunicado</h3>
            
            {/* Selector de Alcance / Destinatarios */}
            <div>
              <label className="font-bold text-slate-700 block mb-2 text-xs">
                Destinatarios del Comunicado:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setComunicadoTarget('GENERAL')}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 ${
                    comunicadoTarget === 'GENERAL'
                      ? 'bg-blue-50 border-blue-600 text-blue-900 ring-2 ring-blue-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-xl">🌍</span>
                  <div>
                    <span className="font-bold text-xs block">General (Toda la Comunidad)</span>
                    <span className="text-[10px] text-slate-500 block">Docentes, estudiantes y familias</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setComunicadoTarget('DOCENTES')}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 ${
                    comunicadoTarget === 'DOCENTES'
                      ? 'bg-purple-50 border-purple-600 text-purple-900 ring-2 ring-purple-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-xl">👨‍🏫</span>
                  <div>
                    <span className="font-bold text-xs block">Solo para Profesores</span>
                    <span className="text-[10px] text-slate-500 block">Exclusivo para la plana docente</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setComunicadoTarget('GRADOS')}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 ${
                    comunicadoTarget === 'GRADOS'
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-900 ring-2 ring-emerald-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-xl">🎓</span>
                  <div>
                    <span className="font-bold text-xs block">Por Grados Específicos</span>
                    <span className="text-[10px] text-slate-500 block">Seleccionar uno o varios salones</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Checkboxes de Grados cuando target es GRADOS */}
            {comunicadoTarget === 'GRADOS' && (
              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 text-xs">
                    Selecciona las aulas destinatarias ({comunicadoGrados.length} seleccionadas):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setComunicadoGrados((data.grados || []).map((g: any) => g.id))}
                      className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md hover:bg-blue-200"
                    >
                      Marcar Todos
                    </button>
                    <button
                      type="button"
                      onClick={() => setComunicadoGrados((data.grados || []).filter((g: any) => g.name.includes('Primaria')).map((g: any) => g.id))}
                      className="text-[10px] font-bold text-slate-700 bg-slate-200 px-2 py-0.5 rounded-md hover:bg-slate-300"
                    >
                      Toda Primaria
                    </button>
                    <button
                      type="button"
                      onClick={() => setComunicadoGrados((data.grados || []).filter((g: any) => g.name.includes('Secundaria')).map((g: any) => g.id))}
                      className="text-[10px] font-bold text-slate-700 bg-slate-200 px-2 py-0.5 rounded-md hover:bg-slate-300"
                    >
                      Toda Secundaria
                    </button>
                    <button
                      type="button"
                      onClick={() => setComunicadoGrados([])}
                      className="text-[10px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md hover:bg-rose-200"
                    >
                      Limpiar
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(data.grados || []).map((g: any) => {
                    const isChecked = comunicadoGrados.includes(g.id);
                    return (
                      <label 
                        key={g.id} 
                        className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-bold cursor-pointer transition select-none ${
                          isChecked ? 'bg-emerald-50 border-emerald-300 text-emerald-950' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="rounded text-emerald-600 focus:ring-emerald-500"
                          checked={isChecked}
                          onChange={e => {
                            if (e.target.checked) {
                              setComunicadoGrados([...comunicadoGrados, g.id]);
                            } else {
                              setComunicadoGrados(comunicadoGrados.filter(id => id !== g.id));
                            }
                          }}
                        />
                        <span className="truncate">{g.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Fecha Opcional para Calendario Escolar */}
            <div className="p-3.5 bg-blue-50/50 rounded-2xl border border-blue-200/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <label className="font-bold text-slate-800 block text-xs flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  ¿Agendar como Evento en el Calendario Escolar? (Opcional):
                </label>
                <span className="text-[11px] text-slate-500">
                  Si especificas una fecha, aparecerá marcado con pin en la agenda de estudiantes y profesores.
                </span>
              </div>
              <input 
                type="date"
                className="border border-slate-300 p-2 rounded-xl text-xs font-bold text-slate-900 bg-white"
                value={comunicadoFechaEvento}
                onChange={e => setComunicadoFechaEvento(e.target.value)}
              />
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Título del Comunicado:</label>
                <input 
                  type="text" 
                  placeholder="Ej. Simulacro Nacional de Sismo / Entrega de Libretas..."
                  className="w-full border border-slate-300 p-2.5 rounded-xl font-medium text-slate-900"
                  value={comunicadoTitulo}
                  onChange={e => setComunicadoTitulo(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Contenido Oficial:</label>
                <textarea 
                  rows={4}
                  placeholder="Estimada comunidad educativa, se les informa que..."
                  className="w-full border border-slate-300 p-3 rounded-xl font-medium text-slate-900"
                  value={comunicadoContenido}
                  onChange={e => setComunicadoContenido(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPublicando}
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-6 py-2.5 rounded-xl transition shadow flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Send className="w-4 h-4" />
              {isPublicando ? 'Publicando...' : 'Publicar Comunicado'}
            </button>
          </form>

          {/* Muro de Comunicados Publicados */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Muro de Comunicados Emitidos ({data.comunicados?.length || 0})
            </h3>
            <div className="space-y-3">
              {(data.comunicados || []).length === 0 ? (
                <p className="text-xs text-slate-400 italic">No hay comunicados publicados todavía.</p>
              ) : (
                (data.comunicados || []).map((c: any) => {
                  const isDocenteOnly = c.imageUrl === 'TARGET:DOCENTES';
                  const isGradosOnly = c.imageUrl === 'TARGET:GRADOS' || Boolean(c.gradoId);
                  return (
                    <div key={c.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-slate-900 text-sm">{c.title}</h4>
                          {isDocenteOnly && (
                            <span className="text-[10px] font-black uppercase text-purple-700 bg-purple-100 border border-purple-200 px-2 py-0.5 rounded-full">
                              👨‍🏫 Solo Profesores
                            </span>
                          )}
                          {isGradosOnly && (
                            <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-full">
                              🎓 {c.grado?.name || 'Grado Específico'}
                            </span>
                          )}
                          {!isDocenteOnly && !isGradosOnly && (
                            <span className="text-[10px] font-black uppercase text-blue-700 bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-full">
                              🌍 General
                            </span>
                          )}
                          {c.fechaEvento && (
                            <span className="text-[10px] font-black text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                              📅 {c.fechaEvento.split('-').reverse().join('/')}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {new Date(c.createdAt).toLocaleDateString('es-PE')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-200/60">
                        {c.content}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA: PLANA DOCENTE */}
      {activeTab === 'docentes' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Plana Docente y Carga Académica</h2>
              <p className="text-xs text-slate-500">
                Directorio oficial de docentes y asignaturas a su cargo en los niveles Primaria y Secundaria.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input 
                type="text"
                placeholder="Buscar por profesor o curso..."
                className="w-full border border-slate-300 pl-9 pr-3 py-2.5 rounded-xl text-xs font-medium text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                value={docenteFiltro}
                onChange={e => setDocenteFiltro(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(data.docentesList || [])
              .filter((d: any) => {
                if (!docenteFiltro) return true;
                const full = `${d.firstName} ${d.lastName}`.toLowerCase();
                const cursos = (d.cursosDictados || []).map((cd: any) => cd.curso.name).join(' ').toLowerCase();
                const q = docenteFiltro.toLowerCase();
                return full.includes(q) || cursos.includes(q);
              })
              .map((d: any) => (
                <div key={d.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3 hover:border-blue-400 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center text-sm shadow">
                        {d.firstName[0]}{d.lastName[0]}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">{d.firstName} {d.lastName}</h4>
                        <span className="text-[11px] text-blue-900 font-mono font-semibold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          PIN: {d.username}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-bold">
                      {d.cursosDictados?.length || 0} cursos
                    </span>
                  </div>

                  <div className="border-t border-slate-100 pt-2 space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Cursos asignados:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {d.cursosDictados?.map((cd: any) => (
                        <span key={cd.id} className="text-[10px] bg-slate-50 text-slate-800 border border-slate-200 px-2 py-0.5 rounded-md font-semibold">
                          {cd.curso.name} ({cd.curso.grado.name})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* PESTAÑA: TESORERÍA / PAGOS PROFESIONALIZADO */}
      {activeTab === 'pagos' && (
        <div className="space-y-6">
          {/* Header con métricas */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-blue-600" />
                  Tesorería Escolar: Gestión Profesional de Pagos
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Panel completo de auditoría, validación, control de mensualidades y suspensión automática.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-xl">
                  Total Aprobado: S/. {totalRecaudado.toFixed(2)}
                </span>
                <span className="text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200 px-3 py-1.5 rounded-xl">
                  Pendientes Validación: {pagos.filter((p: any) => p.estado === 'PENDIENTE_VALIDACION').length}
                </span>
                <span className="text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-xl">
                  Vencidos: {pagos.filter((p: any) => p.estado === 'VENCIDO').length}
                </span>
              </div>
            </div>

            {/* Métricas rápidas */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
                <div className="text-2xl font-black text-blue-900">{pagos.filter((p: any) => p.estado === 'PENDIENTE_PAGO').length}</div>
                <div className="text-[10px] text-slate-500 font-medium uppercase">Por Pagar</div>
              </div>
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-200 text-center">
                <div className="text-2xl font-black text-blue-900">{pagos.filter((p: any) => p.estado === 'PENDIENTE_VALIDACION').length}</div>
                <div className="text-[10px] text-blue-700 font-medium uppercase">En Validación</div>
              </div>
              <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 text-center">
                <div className="text-2xl font-black text-emerald-900">{pagos.filter((p: any) => p.estado === 'APROBADO').length}</div>
                <div className="text-[10px] text-emerald-700 font-medium uppercase">Aprobados</div>
              </div>
              <div className="bg-rose-50 p-4 rounded-xl border border-rose-200 text-center">
                <div className="text-2xl font-black text-rose-900">{pagos.filter((p: any) => p.estado === 'RECHAZADO').length}</div>
                <div className="text-[10px] text-rose-700 font-medium uppercase">Rechazados</div>
              </div>
              <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 text-center">
                <div className="text-2xl font-black text-amber-900">{pagos.filter((p: any) => p.estado === 'VENCIDO').length}</div>
                <div className="text-[10px] text-amber-700 font-medium uppercase">Vencidos</div>
              </div>
            </div>
          </div>

          {/* Filtros avanzados */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Filtro por estado */}
              <div className="flex-1 flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                {['TODOS', 'PENDIENTE_PAGO', 'PENDIENTE_VALIDACION', 'APROBADO', 'RECHAZADO', 'VENCIDO'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setPagoTabFiltro(tab)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                      pagoTabFiltro === tab
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                    }`}
                  >
                    {tab === 'TODOS' ? `Todos (${pagos.length})` : 
                     tab === 'PENDIENTE_PAGO' ? `Por Pagar` :
                     tab === 'PENDIENTE_VALIDACION' ? `En Validación (${pagos.filter((p: any) => p.estado === 'PENDIENTE_VALIDACION').length})` :
                     tab === 'APROBADO' ? 'Aprobados' :
                     tab === 'RECHAZADO' ? 'Rechazados' : 'Vencidos'}
                  </button>
                ))}
              </div>

              {/* Filtro por mes/año */}
              <div className="flex items-center gap-2 sm:w-64">
                <label className="text-[10px] font-bold text-slate-600 whitespace-nowrap">Período:</label>
                <select
                  className="flex-1 border border-slate-300 px-3 py-2 rounded-xl text-xs font-medium text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  value={`${pagoFiltroMes || ''}-${pagoFiltroAnio || ''}`}
                  onChange={e => {
                    const [mes, anio] = e.target.value.split('-');
                    setPagoFiltroMes(mes ? parseInt(mes) : null);
                    setPagoFiltroAnio(anio ? parseInt(anio) : null);
                  }}
                >
                  <option value="">Todos los períodos</option>
                  {periodosPagoDisponibles.map((pp: any) => (
                    <option key={`${pp.mes}-${pp.anio}`} value={`${pp.mes}-${pp.anio}`}>
                      {pp.configuracionMensualidad?.concepto || `${pp.mes}/${pp.anio}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input 
                type="text"
                placeholder="Buscar: estudiante, operación, concepto..."
                className="w-full border border-slate-300 pl-9 pr-3 py-2 rounded-xl text-xs font-medium text-slate-900 bg-slate-50"
                value={pagoBusqueda}
                onChange={e => setPagoBusqueda(e.target.value)}
              />
            </div>
          </div>

          {/* Tabla de pagos profesionalizada */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">ESTUDIANTE</th>
                    <th className="p-3">CÓDIGO</th>
                    <th className="p-3">GRADO/SECCIÓN</th>
                    <th className="p-3">CONCEPTO</th>
                    <th className="p-3">PERÍODO</th>
                    <th className="p-3">MONTO</th>
                    <th className="p-3">MÉTODO</th>
                    <th className="p-3">N° OPERACIÓN</th>
                    <th className="p-3">VOUCHER</th>
                    <th className="p-3">FECHA ENVÍO</th>
                    <th className="p-3 text-center">ESTADO</th>
                    <th className="p-3 text-center">APROBADO POR</th>
                    <th className="p-3 text-center">FECHA APROB.</th>
                    <th className="p-3 text-center">MOTIVO RECHAZO</th>
                    <th className="p-3 text-center">ACCIONES</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={15} className="p-6 text-center text-slate-400 italic">No hay pagos que coincidan con el filtro.</td>
                    </tr>
                  ) : (
                    pagosFiltrados.map((p: any) => (
                      <tr key={p.id} className="hover:bg-slate-50 transition">
                        <td className="p-3 font-bold text-slate-900 whitespace-nowrap">
                          {p.alumno?.lastName}, {p.alumno?.firstName}
                        </td>
                        <td className="p-3 font-mono font-bold text-blue-900 text-[11px]">{p.alumno?.username}</td>
                        <td className="p-3 text-slate-600 text-[11px]">
                          {p.alumno?.matriculas?.[0]?.grado?.name || '-'} {p.alumno?.matriculas?.[0]?.seccion?.name ? `- ${p.alumno.matriculas[0].seccion.name}` : ''}
                        </td>
                        <td className="p-3 text-slate-700 font-medium">{p.concepto}</td>
                        <td className="p-3 text-slate-600 font-medium">
                          {p.periodoPago?.configuracionMensualidad?.concepto || p.periodoPago ? `${p.periodoPago.mes}/${p.periodoPago.anio}` : '-'}
                        </td>
                        <td className="p-3 font-bold text-slate-900">S/. {p.monto.toFixed(2)}</td>
                        <td className="p-3 text-slate-600 font-medium text-[11px]">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            p.metodo === 'YAPE' ? 'bg-purple-100 text-purple-800' :
                            p.metodo === 'PLIN' ? 'bg-blue-100 text-blue-800' :
                            p.metodo === 'TRANSFERENCIA' ? 'bg-green-100 text-green-800' :
                            'bg-slate-100 text-slate-800'
                          }`}>
                            {p.metodo}
                          </span>
                        </td>
                        <td className="p-3 font-mono font-bold text-purple-900 text-[11px]">{p.numeroOperacion || '-'}</td>
                        <td className="p-3">
                          {p.voucherUrl ? (
                            <button 
                              type="button"
                              onClick={() => setPreviewVoucher({
                                id: p.id,
                                url: p.voucherUrl,
                                alumno: `${p.alumno?.lastName}, ${p.alumno?.firstName}`,
                                concepto: p.concepto,
                                monto: p.monto,
                                op: p.numeroOperacion,
                                estado: p.estado
                              })}
                              className="text-blue-600 hover:text-blue-800 font-bold inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 transition text-[11px]"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Ver
                            </button>
                          ) : (
                            <span className="text-slate-400 italic text-[11px]">Sin comprobante</span>
                          )}
                        </td>
                        <td className="p-3 text-slate-500 text-[11px]">{new Date(p.fechaSubida).toLocaleDateString('es-PE')}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                            p.estado === 'APROBADO' ? 'bg-emerald-100 text-emerald-800' :
                            p.estado === 'RECHAZADO' ? 'bg-rose-100 text-rose-800' :
                            p.estado === 'PENDIENTE_VALIDACION' ? 'bg-blue-100 text-blue-900' :
                            p.estado === 'VENCIDO' ? 'bg-amber-100 text-amber-900' :
                            'bg-slate-100 text-slate-800'
                          }`}>
                            {p.estado.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-3 text-center text-[11px]">
                          {p.aprobadoPor ? (
                            <span className="text-slate-700">{p.aprobadoPor.firstName} {p.aprobadoPor.lastName}</span>
                          ) : (
                            <span className="text-slate-400 italic">-</span>
                          )}
                        </td>
                        <td className="p-3 text-center text-[11px] text-slate-500">
                          {p.fechaAprob ? new Date(p.fechaAprob).toLocaleDateString('es-PE') : '-'}
                        </td>
                        <td className="p-3 text-center text-[11px]">
                          {p.motivoRechazo ? (
                            <span className="text-rose-700 max-w-[150px] truncate block" title={p.motivoRechazo}>{p.motivoRechazo}</span>
                          ) : (
                            <span className="text-slate-400 italic">-</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {p.estado === 'PENDIENTE_VALIDACION' ? (
                            <div className="flex justify-center items-center gap-1.5">
                              <button
                                onClick={() => handleAprobarPago(p.id)}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg transition"
                                title="Aprobar Pago"
                              >
                                Aprobar
                              </button>
                              <button
                                onClick={() => setShowRechazarModal({ pagoId: p.id, alumno: `${p.alumno?.lastName}, ${p.alumno?.firstName}`, concepto: p.concepto })}
                                className="bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg transition"
                                title="Rechazar Pago"
                              >
                                Rechazar
                              </button>
                            </div>
                          ) : p.estado === 'PENDIENTE_PAGO' ? (
                            <span className="text-blue-600 text-[11px] font-medium">Esperando comprobante</span>
                          ) : p.estado === 'RECHAZADO' ? (
                            <span className="text-rose-600 text-[11px] font-medium">Puede reenviar</span>
                          ) : (
                            <span className="text-slate-400 text-[11px] italic">Finalizado</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal de Rechazo con Motivo */}
          {showRechazarModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-lg text-slate-900">Rechazar Comprobante</h3>
                  <button onClick={() => setShowRechazarModal(null)} className="text-slate-400 hover:text-slate-600 text-xl">×</button>
                </div>
                <p className="text-sm text-slate-600">
                  Alumno: <span className="font-bold">{showRechazarModal.alumno}</span><br />
                  Concepto: <span className="font-bold">{showRechazarModal.concepto}</span>
                </p>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Motivo del rechazo (obligatorio):</label>
                  <textarea
                    rows={3}
                    className="w-full border border-slate-300 p-2.5 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    placeholder="Ej. Comprobante ilegible, monto incorrecto, operación duplicada, fecha fuera de plazo..."
                    value={rechazoMotivo}
                    onChange={e => setRechazoMotivo(e.target.value)}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => { setShowRechazarModal(null); setRechazoMotivo(''); }}
                    className="px-4 py-2 rounded-xl text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => handleRechazarPagoConMotivo()}
                    className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 transition"
                    disabled={!rechazoMotivo.trim()}
                  >
                    Confirmar Rechazo
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Modal Vista Previa Voucher */}
          {previewVoucher && (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
                <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold">{previewVoucher.alumno}</h4>
                    <p className="text-xs text-slate-300">{previewVoucher.concepto} • S/. {previewVoucher.monto.toFixed(2)}</p>
                  </div>
                  <button onClick={() => setPreviewVoucher(null)} className="text-white hover:text-slate-300 text-xl">×</button>
                </div>
                <div className="p-4">
                  <img src={previewVoucher.url} alt="Voucher" className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-200" />
                </div>
                <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 text-center text-xs text-slate-500">
                  Estado: <span className={`font-bold ${previewVoucher.estado === 'APROBADO' ? 'text-emerald-700' : previewVoucher.estado === 'RECHAZADO' ? 'text-rose-700' : 'text-blue-700'}`}>
                    {previewVoucher.estado.replace('_', ' ')}
                  </span>
                  {previewVoucher.op && <span className="ml-4">Operación: <span className="font-mono">{previewVoucher.op}</span></span>}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PESTAÑA: BOLETAS DE NOTAS OFICIALES (EXCLUSIVO DIRECTORA) */}
      {activeTab === 'boletas' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-6 rounded-2xl shadow-lg border border-blue-900/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-blue-500/20 text-blue-300 text-xs font-black uppercase px-2.5 py-0.5 rounded-full border border-blue-500/30">
                  Exclusivo Dirección
                </span>
                <span className="text-blue-200 text-xs font-bold">I.E.P. Virgen del Carmen</span>
              </div>
              <h2 className="text-2xl font-black mt-1">Boletas de Notas Oficiales</h2>
              <p className="text-blue-100/90 text-xs mt-1 max-w-2xl">
                Supervisión centralizada de libretas académicas por grado y aula. Audite calificaciones de los 22 cursos e imprima las boletas oficiales en formato de 1 sola hoja.
              </p>
            </div>
            {alumnosDelGradoSeleccionado.length > 0 && (
              <button
                onClick={() => handleOpenBoleta(alumnosDelGradoSeleccionado, 0, gradoSeleccionado?.name || '', gradoSeleccionado?.id || '', cursosDelGradoSeleccionado)}
                className="bg-blue-600 hover:bg-blue-500 text-white font-black text-xs px-5 py-2.5 rounded-xl shadow-lg flex items-center gap-2 transition active:scale-95 shrink-0"
              >
                <Eye className="w-4 h-4" />
                <span>Ver Boletas del Aula Completa (PDF)</span>
              </button>
            )}
          </div>

          {/* Panel de Control de Autorización y Publicación de Boletas a Estudiantes */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  Control de Autorización y Publicación a Estudiantes
                </h3>
                <p className="text-xs text-slate-500">
                  Active los bimestres que los alumnos pueden consultar en su boleta oficial. Los bimestres no autorizados aparecerán como &quot;En Espera&quot;.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleTodasBoletas(!todasAutorizadas)}
                className={`text-xs font-bold px-3.5 py-1.5 rounded-xl border transition flex items-center gap-1.5 cursor-pointer ${
                  todasAutorizadas 
                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                {todasAutorizadas ? 'Poner Todas en Espera' : 'Autorizar Todas las Boletas'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {bimestresList.map((b: any) => (
                <div key={b.id} className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 transition ${
                  b.autorizado ? 'bg-emerald-50/70 border-emerald-300' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-xs text-slate-900">Bimestre {b.number}</span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      b.autorizado ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {b.autorizado ? 'AUTORIZADO' : 'EN ESPERA'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleBimestre(b.id, b.autorizado)}
                    className={`w-full py-1.5 text-[11px] font-bold rounded-lg border transition cursor-pointer ${
                      b.autorizado 
                        ? 'bg-white text-slate-700 hover:bg-slate-100 border-slate-300' 
                        : 'bg-emerald-600 text-white hover:bg-emerald-700 border-emerald-600 shadow-2xs'
                    }`}
                  >
                    {b.autorizado ? 'Bloquear / Poner en Espera' : 'Autorizar y Publicar'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Selector de Grados */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-3">
              Seleccionar Aula / Grado Académico
            </h3>
            <div className="flex flex-wrap gap-2">
              {(data.grados || []).map((g: any) => {
                const count = (data.todosAlumnos || []).filter((a: any) =>
                  a.matriculas?.some((m: any) => m.gradoId === g.id)
                ).length;
                const isSelected = (gradoSeleccionado?.id === g.id) || (selectedGradoId === g.id);
                return (
                  <button
                    key={g.id}
                    onClick={() => setSelectedGradoId(g.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 border ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-md scale-[1.02]'
                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    <span>{g.name}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      isSelected ? 'bg-blue-900 text-blue-100' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {count} alum.
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nómina de Alumnos del Grado Seleccionado */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3 bg-slate-50/50">
              <div>
                <h3 className="font-black text-slate-900 text-base">
                  Alumnos Matriculados: <span className="text-blue-900">{gradoSeleccionado?.name}</span>
                </h3>
                <p className="text-slate-500 text-xs">
                  {alumnosDelGradoSeleccionado.length} alumnos registrados en esta aula ({cursosDelGradoSeleccionado.length} asignaturas curriculares)
                </p>
              </div>

              {alumnosDelGradoSeleccionado.length > 0 && (
                <button
                  onClick={() => handleOpenBoleta(alumnosDelGradoSeleccionado, 0, gradoSeleccionado?.name || '', gradoSeleccionado?.id || '', cursosDelGradoSeleccionado)}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-sm flex items-center gap-1.5 transition active:scale-95"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Explorar Boletas ({alumnosDelGradoSeleccionado.length} Alumnos)</span>
                </button>
              )}
            </div>

            {alumnosDelGradoSeleccionado.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <GraduationCap className="w-12 h-12 mx-auto mb-2 opacity-30 text-blue-700" />
                <p className="font-bold text-slate-600 text-sm">No hay alumnos matriculados en este grado</p>
                <p className="text-xs text-slate-400 mt-1">Selecciona otra aula en el panel superior</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 font-black uppercase text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="p-3 text-center w-12">N°</th>
                      <th className="p-3">Apellidos y Nombres</th>
                      <th className="p-3">Usuario / PIN</th>
                      <th className="p-3">Grado</th>
                      <th className="p-3 text-center w-36">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {alumnosDelGradoSeleccionado.map((al: any, idx: number) => (
                      <tr key={al.id} className="hover:bg-blue-50/40 transition">
                        <td className="p-3 text-center font-bold text-slate-400">{idx + 1}</td>
                        <td className="p-3 font-bold text-slate-900 uppercase">
                          {al.lastName}, {al.firstName}
                        </td>
                        <td className="p-3 font-mono font-bold text-blue-900">
                          {al.username}
                        </td>
                        <td className="p-3 text-slate-600 font-medium">
                          {gradoSeleccionado?.name}
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => handleOpenBoleta(alumnosDelGradoSeleccionado, idx, gradoSeleccionado?.name || '', gradoSeleccionado?.id || '', cursosDelGradoSeleccionado)}
                            className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-black px-3 py-1.5 rounded-lg shadow-sm transition inline-flex items-center gap-1.5 active:scale-95"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver Boleta</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PESTAÑA: CALENDARIO ESCOLAR INSTITUCIONAL */}
      {activeTab === 'calendario' && (
        <CalendarWidget 
          role="DIRECTOR"
          events={calendarEvents}
          title="Calendario y Agenda Institucional"
          subtitle="Visualización y cronograma oficial de fechas, evaluaciones y eventos escolares de la institución."
        />
      )}

      {/* Modal para Inspección de Comprobante / Voucher por Dirección */}
      {previewVoucher && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <div>
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-purple-600" />
                  <h4 className="font-bold text-sm text-slate-900">Auditoría de Comprobante de Pago</h4>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Estudiante: <strong className="text-slate-800">{previewVoucher.alumno}</strong> • {previewVoucher.concepto}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewVoucher(null)}
                className="p-1.5 rounded-xl hover:bg-slate-200 text-slate-600 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-auto flex-1 flex flex-col items-center justify-center bg-slate-900/5 min-h-[320px]">
              <img 
                src={previewVoucher.url} 
                alt="Voucher de pago" 
                className="max-w-full max-h-[60vh] rounded-xl object-contain shadow-md"
              />
              <div className="mt-3 flex items-center gap-4 text-xs bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-2xs">
                <span>Monto: <strong className="text-slate-900">S/. {previewVoucher.monto.toFixed(2)}</strong></span>
                <span>N° Operación: <strong className="font-mono text-purple-900">{previewVoucher.op || 'No especificado'}</strong></span>
              </div>
            </div>

            <div className="p-3 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
              <button
                type="button"
                onClick={() => setPreviewVoucher(null)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs px-4 py-2 rounded-xl transition"
              >
                Cerrar
              </button>

              {previewVoucher.estado === 'PENDIENTE_VALIDACION' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await handleAprobarPago(previewVoucher.id);
                      setPreviewVoucher(null);
                    }}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition shadow"
                  >
                    Aprobar Pago
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRechazarModal({ 
                      pagoId: previewVoucher.id, 
                      alumno: previewVoucher.alumno, 
                      concepto: previewVoucher.concepto 
                    })}
                    className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition shadow"
                  >
                    Rechazar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
