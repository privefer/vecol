"use client"

import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  FileText, 
  MessageSquare, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Eye, 
  Plus, 
  Send,
  Calendar,
  Save,
  Check,
  Printer,
  Sparkles,
  Award,
  Users,
  ExternalLink,
  User,
  Radio
} from 'lucide-react';
import { 
  saveNota, 
  createPublicacion, 
  calificarEntrega, 
  sendMessage,
  sendDocenteComunicado 
} from '../../app/actions';
import CalendarWidget from '../calendar/CalendarWidget';
import { calculatePromedios } from '../../lib/calificaciones';

export default function DocenteView({ data, user, activeTab, setActiveTab }: any) {
  const [selectedBimestre, setSelectedBimestre] = useState<number>(1);
  const [expandedGrado, setExpandedGrado] = useState<string | null>(null);
  const [registrosNotas, setRegistrosNotas] = useState<any[]>(data.registrosNotas || []);
  const [fechaAsistencia, setFechaAsistencia] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  // Sincronizar registrosNotas si data cambia externamente
  useEffect(() => {
    if (data.registrosNotas) {
      setRegistrosNotas(data.registrosNotas);
    }
  }, [data.registrosNotas]);

  // Actualizar registrosNotas de forma reactiva en tiempo real al escribir notas
  const handleScoreChange = (
    matriculaId: string, 
    cursoId: string, 
    bimestreNumber: number, 
    field: string, 
    valStr: string
  ) => {
    const bimestreObj = (data.bimestres || []).find((b: any) => b.number === bimestreNumber);
    const bimId = bimestreObj ? bimestreObj.id : `bim-${bimestreNumber}`;
    const numVal = valStr === '' || isNaN(parseFloat(valStr)) ? null : parseFloat(valStr);

    setRegistrosNotas(prev => {
      const idx = prev.findIndex(
        (r: any) => r.matriculaId === matriculaId && 
                    r.cursoId === cursoId && 
                    (r.bimestreId === bimId || r.bimestre?.number === bimestreNumber)
      );

      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          [field]: numVal
        };
        return next;
      } else {
        return [
          ...prev,
          {
            id: `temp-${Date.now()}`,
            matriculaId,
            cursoId,
            bimestreId: bimId,
            bimestre: { number: bimestreNumber, id: bimId },
            [field]: numVal
          }
        ];
      }
    });
  };

  // Estados locales para formularios
  const [nuevaTareaTitulo, setNuevaTareaTitulo] = useState<{ [cursoId: string]: string }>({});
  const [nuevaTareaDesc, setNuevaTareaDesc] = useState<{ [cursoId: string]: string }>({});
  const [calificacionesTemp, setCalificacionesTemp] = useState<{ [entregaId: string]: { score: string; feedback: string } }>({});
  const [replyContent, setReplyContent] = useState<{ [senderId: string]: string }>({});

  // Agrupar cursos por Grado
  const cursosPorGrado = (data.docenteCursos || []).reduce((acc: any, cd: any) => {
    const gName = cd.curso.grado.name;
    if (!acc[gName]) acc[gName] = { gradoId: cd.curso.grado.id, cursos: [] };
    acc[gName].cursos.push(cd.curso);
    return acc;
  }, {});

  const gradosDocente = Object.entries(cursosPorGrado).map(([gName, val]: any) => ({
    id: val.gradoId,
    name: gName
  }));

  const [docenteGradoSeleccionado, setDocenteGradoSeleccionado] = useState<string>(
    gradosDocente[0]?.id || ''
  );
  const [docenteDestinoTipo, setDocenteDestinoTipo] = useState<'AULA' | 'ALUMNO'>('AULA');
  const [docenteAlumnoSeleccionado, setDocenteAlumnoSeleccionado] = useState<string>('');
  const [docenteComunicadoTitulo, setDocenteComunicadoTitulo] = useState<string>('');
  const [docenteComunicadoContenido, setDocenteComunicadoContenido] = useState<string>('');
  const [isEnviandoDocente, setIsEnviandoDocente] = useState<boolean>(false);

  // Alumnos del grado docente seleccionado
  const gradoActivoId = docenteGradoSeleccionado || gradosDocente[0]?.id;
  const alumnosDelGradoDocente = (data.alumnos || []).filter((a: any) =>
    a.matriculas?.some((m: any) => m.gradoId === gradoActivoId)
  );

  const handleEnviarDocente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docenteComunicadoContenido.trim()) {
      return alert("Escribe el contenido del mensaje o comunicado.");
    }
    if (docenteDestinoTipo === 'ALUMNO' && !docenteAlumnoSeleccionado) {
      return alert("Por favor, selecciona al alumno destinatario.");
    }
    setIsEnviandoDocente(true);
    try {
      const res = await sendDocenteComunicado(
        gradoActivoId,
        docenteComunicadoTitulo,
        docenteComunicadoContenido,
        docenteDestinoTipo === 'ALUMNO' ? docenteAlumnoSeleccionado : undefined
      );
      if (res?.error) {
        alert(res.error);
      } else {
        alert(docenteDestinoTipo === 'ALUMNO' ? "Mensaje enviado al alumno exitosamente." : "Comunicado emitido a todo el salón exitosamente.");
        setDocenteComunicadoTitulo('');
        setDocenteComunicadoContenido('');
        setDocenteAlumnoSeleccionado('');
        window.location.reload();
      }
    } catch (err: any) {
      alert("Error al enviar: " + err.message);
    } finally {
      setIsEnviandoDocente(false);
    }
  };

  // Calendario Escolar para Docente
  const calendarEvents = (data.comunicados || [])
    .filter((c: any) => Boolean(c.fechaEvento))
    .map((c: any) => ({
      id: c.id,
      title: c.title,
      content: c.content,
      date: c.fechaEvento,
      author: c.author ? `${c.author.firstName} ${c.author.lastName}` : 'Dirección'
    }));

  const misMensajesEnviados = (data.mensajes || []).filter((m: any) => m.senderId === user.id);

  // Mensajes agrupados por Grado
  const mensajesPorGrado = (data.mensajes || []).reduce((acc: any, m: any) => {
    const gName = m.sender?.matriculas?.[0]?.grado?.name || 'General';
    if (!acc[gName]) acc[gName] = [];
    acc[gName].push(m);
    return acc;
  }, {});

  return (
    <div className="space-y-6">

      {/* PESTAÑA: INICIO */}
      {activeTab === 'inicio' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-6 rounded-2xl shadow-lg border border-blue-900/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="text-blue-300 text-xs font-black uppercase tracking-widest block mb-1">
                Panel Docente
              </span>
              <h2 className="text-2xl font-black">Bienvenido(a), Prof. {user.firstName} {user.lastName}</h2>
              <p className="text-blue-100 text-xs mt-1">
                Gestión integral de registro auxiliar, control de asistencia, aula virtual y comunicación escolar.
              </p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setActiveTab('registros')}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow flex items-center gap-1.5"
              >
                <BookOpen className="w-4 h-4" />
                Registro Auxiliar
              </button>
              <button 
                onClick={() => setActiveTab('tareas')}
                className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow flex items-center gap-1.5 border border-slate-700"
              >
                <FileText className="w-4 h-4" />
                Aula Virtual
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Comunicados Oficiales */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                Comunicados de Dirección
              </h3>
              {data.comunicados?.length === 0 ? (
                <p className="text-slate-500 text-xs italic">No hay comunicados publicados.</p>
              ) : (
                <div className="space-y-3">
                  {data.comunicados?.map((c: any) => (
                    <div key={c.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                      <h4 className="font-bold text-slate-900 text-sm">{c.title}</h4>
                      <p className="text-xs text-slate-700 mt-1 leading-relaxed">{c.content}</p>
                      <span className="text-[10px] text-slate-500 font-semibold block mt-2">
                        {new Date(c.createdAt).toLocaleDateString('es-PE')} • {c.author.firstName} {c.author.lastName}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mensajes de Alumnos */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 max-h-[500px] overflow-y-auto">
              <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                Buzón de Alumnos (Por Grado)
              </h3>
              {Object.keys(mensajesPorGrado).length === 0 ? (
                <p className="text-slate-500 text-xs italic">No tienes mensajes pendientes de estudiantes.</p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(mensajesPorGrado).map(([gName, mensajes]: any) => (
                    <div key={gName} className="border border-slate-200 rounded-xl p-3 bg-slate-50">
                      <span className="text-[11px] font-black text-slate-800 uppercase tracking-wider block mb-2">
                        {gName}
                      </span>
                      <div className="space-y-2">
                        {mensajes.map((m: any) => (
                          <div key={m.id} className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs">
                            <div className="flex justify-between items-center text-xs font-bold text-slate-900">
                              <span>{m.sender.lastName}, {m.sender.firstName}</span>
                              <span className="text-[10px] text-slate-400 font-normal">
                                {new Date(m.createdAt).toLocaleDateString('es-PE')}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1">{m.content}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA: REGISTRO DE NOTAS */}
      {activeTab === 'registros' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Registro Auxiliar de Evaluación</h2>
              <p className="text-xs text-slate-500">
                Calificaciones en tiempo real, semáforo oficial (Azul $\ge 11$, Rojo $&lt; 11$) y cálculo de promedios.
              </p>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-black uppercase text-slate-400 px-2">Bimestre:</span>
              {[1, 2, 3, 4].map((bim) => (
                <button
                  key={bim}
                  onClick={() => setSelectedBimestre(bim)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                    selectedBimestre === bim
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                  }`}
                >
                  {bim === 1 ? 'I Bim' : bim === 2 ? 'II Bim' : bim === 3 ? 'III Bim' : 'IV Bim'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {Object.entries(cursosPorGrado).map(([gradoName, info]: any) => {
              const isExpanded = expandedGrado === gradoName;
              return (
                <div key={gradoName} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden transition-all">
                  <div 
                    className="bg-gradient-to-r from-slate-50 to-blue-50/50 hover:from-slate-100 hover:to-blue-100/60 px-5 py-4 cursor-pointer flex justify-between items-center transition-all border-b border-slate-200"
                    onClick={() => setExpandedGrado(isExpanded ? null : gradoName)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-black flex items-center justify-center text-xs shadow-sm">
                        {gradoName.slice(0, 2)}
                      </div>
                      <div>
                        <span className="font-black text-slate-900 text-sm tracking-tight block">{gradoName}</span>
                        <span className="text-[11px] text-blue-900 font-semibold">
                          {info.cursos.length} asignatura{info.cursos.length > 1 ? 's' : ''} a cargo
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-white text-slate-700 font-bold px-3 py-1 rounded-lg border border-slate-200 shadow-2xs">
                        {isExpanded ? 'Contraer' : 'Ver Registro'}
                      </span>
                      <span className="text-blue-900 text-xs font-bold w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
                        {isExpanded ? '▲' : '▼'}
                      </span>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-4 sm:p-6 space-y-8 bg-white">
                      {info.cursos.map((c: any) => {
                        const alumnosDelGrado = (data.alumnos || []).filter(
                          (a: any) => a.matriculas[0]?.gradoId === info.gradoId
                        );

                        // Calcular métricas del curso para este bimestre en tiempo real
                        const promsBimList = alumnosDelGrado.map((alumno: any) => {
                          const bimestreObj = (data.bimestres || []).find((b: any) => b.number === selectedBimestre);
                          const reg = (registrosNotas || []).find(
                            (r: any) => r.matriculaId === alumno.matriculas[0]?.id && 
                                        r.cursoId === c.id && 
                                        (bimestreObj ? (r.bimestreId === bimestreObj.id || r.bimestre?.number === selectedBimestre) : true)
                          ) || {};
                          const { promBim } = calculatePromedios(reg);
                          return promBim;
                        }).filter((p: number | null): p is number => typeof p === 'number' && p > 0);

                        const totalEvaluados = promsBimList.length;
                        const promedioGeneralAula = totalEvaluados > 0 
                          ? (promsBimList.reduce((a: number, b: number) => a + b, 0) / totalEvaluados).toFixed(1) 
                          : '-';
                        const aprobadosCount = promsBimList.filter((p: number) => p >= 11).length;
                        const desaprobadosCount = promsBimList.filter((p: number) => p < 11).length;
                        const tasaAprobacion = totalEvaluados > 0 ? Math.round((aprobadosCount / totalEvaluados) * 100) : 0;

                        return (
                          <div key={c.id} className="space-y-3">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 pb-2">
                              <h4 className="font-bold text-base text-slate-900 flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                                Asignatura: {c.name}
                              </h4>
                              <div className="flex items-center gap-2">
                                <span className="text-xs bg-blue-50 text-blue-900 border border-blue-200 px-2.5 py-1 rounded-lg font-bold">
                                  Bimestre {selectedBimestre}
                                </span>
                              </div>
                            </div>

                            {/* Ribbon de Métricas del Aula */}
                            <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-slate-50 via-blue-50/40 to-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                              <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                                <div className="flex items-center gap-1.5">
                                  <Users className="w-3.5 h-3.5 text-slate-500" />
                                  <span className="text-slate-600 font-medium">Alumnos:</span>
                                  <span className="font-bold text-slate-900">{alumnosDelGrado.length}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Award className="w-3.5 h-3.5 text-blue-600" />
                                  <span className="text-slate-600 font-medium">Promedio Aula:</span>
                                  <span className="font-black text-blue-900 bg-blue-100 px-2 py-0.5 rounded-md border border-blue-200">
                                    {promedioGeneralAula}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                                  <span className="text-emerald-800 font-medium">Aprobados:</span>
                                  <span className="font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                                    {aprobadosCount}
                                  </span>
                                </div>
                                {desaprobadosCount > 0 && (
                                  <div className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                                    <span className="text-rose-700 font-medium">Desaprobados:</span>
                                    <span className="font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-200">
                                      {desaprobadosCount}
                                    </span>
                                  </div>
                                )}
                                <div className="flex items-center gap-1.5">
                                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                                  <span className="text-slate-600 font-medium">% Logro:</span>
                                  <span className="font-bold text-blue-800">{tasaAprobacion}%</span>
                                </div>
                              </div>
                            </div>

                            <div className="overflow-x-auto rounded-xl border border-slate-300 shadow-2xs">
                              <table className="w-full text-xs text-left border-collapse">
                                <thead className="bg-slate-900 text-white font-black">
                                  <tr>
                                    <th className="border border-slate-700 p-2 text-center w-8">N°</th>
                                    <th className="border border-slate-700 p-2 min-w-[210px] sticky left-0 bg-slate-900 z-20 shadow-r border-r-2 border-slate-600">
                                      NOMBRES Y APELLIDOS
                                    </th>
                                    <th className="border border-slate-700 p-2 text-center text-[10px] w-14">CUADERNO</th>
                                    <th className="border border-slate-700 p-2 text-center text-[10px] w-14">TAREAS</th>
                                    <th className="border border-slate-700 p-2 text-center text-[10px] w-14">PARTICIP.</th>
                                    <th className="border border-slate-700 p-2 text-center text-[10px] w-14">ACTITUD</th>
                                    <th className="border border-slate-700 p-2 text-center text-[10px] bg-slate-800 text-blue-200 w-16">PROM CLASE</th>
                                    <th className="border border-slate-700 p-2 text-center text-[10px] w-14">EX. MENSUAL</th>
                                    <th className="border border-slate-700 p-2 text-center text-[10px] w-14">EX. BIMEST.</th>
                                    <th className="border border-slate-700 p-2 text-center text-[10px] bg-slate-800 text-blue-200 w-16">PROM EXAM.</th>
                                    <th className="border border-slate-700 p-2 text-center text-[10px] bg-blue-900 text-white w-16">PROM BIM</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {alumnosDelGrado.map((alumno: any, idx: number) => {
                                    const bimestreObj = (data.bimestres || []).find((b: any) => b.number === selectedBimestre);
                                    const reg = (registrosNotas || []).find(
                                      (r: any) => r.matriculaId === alumno.matriculas[0]?.id && 
                                                  r.cursoId === c.id && 
                                                  (bimestreObj ? (r.bimestreId === bimestreObj.id || r.bimestre?.number === selectedBimestre) : true)
                                    ) || {};

                                    const { promClase, promExam, promBim } = calculatePromedios(reg);

                                    return (
                                      <tr key={alumno.id} className="hover:bg-blue-50/30 transition-colors">
                                        <td className="border border-slate-200 p-2 text-center font-bold text-slate-500">{idx + 1}</td>
                                        <td className="border border-slate-200 p-2 font-semibold text-slate-900 whitespace-nowrap sticky left-0 bg-white z-10 shadow-r border-r-2 border-slate-300">
                                          {alumno.lastName}, {alumno.firstName}
                                        </td>
                                        <EditableScoreCell val={reg.cuaderno} matriculaId={alumno.matriculas[0]?.id} cursoId={c.id} bimestre={selectedBimestre} field="cuaderno" onScoreChange={handleScoreChange} />
                                        <EditableScoreCell val={reg.tareas} matriculaId={alumno.matriculas[0]?.id} cursoId={c.id} bimestre={selectedBimestre} field="tareas" onScoreChange={handleScoreChange} />
                                        <EditableScoreCell val={reg.participacion} matriculaId={alumno.matriculas[0]?.id} cursoId={c.id} bimestre={selectedBimestre} field="participacion" onScoreChange={handleScoreChange} />
                                        <EditableScoreCell val={reg.actitud} matriculaId={alumno.matriculas[0]?.id} cursoId={c.id} bimestre={selectedBimestre} field="actitud" onScoreChange={handleScoreChange} />
                                        
                                        {/* Promedio Clase con semáforo */}
                                        <td className={`border border-slate-200 p-2 text-center font-bold bg-slate-50 ${typeof promClase === 'number' && promClase < 11 ? 'text-rose-600' : 'text-blue-700'}`}>
                                          {promClase ?? '-'}
                                        </td>

                                        <EditableScoreCell val={reg.examenMensual} matriculaId={alumno.matriculas[0]?.id} cursoId={c.id} bimestre={selectedBimestre} field="examenMensual" onScoreChange={handleScoreChange} />
                                        <EditableScoreCell val={reg.examenBimestral} matriculaId={alumno.matriculas[0]?.id} cursoId={c.id} bimestre={selectedBimestre} field="examenBimestral" onScoreChange={handleScoreChange} />
                                        
                                        {/* Promedio Exámenes con semáforo */}
                                        <td className={`border border-slate-200 p-2 text-center font-bold bg-slate-50 ${typeof promExam === 'number' && promExam < 11 ? 'text-rose-600' : 'text-blue-700'}`}>
                                          {promExam ?? '-'}
                                        </td>

                                        {/* Promedio Bimestral Final */}
                                        <td className={`border border-slate-200 p-2 text-center font-black bg-blue-50/80 ${typeof promBim === 'number' && promBim < 11 ? 'text-rose-600' : 'text-blue-900'}`}>
                                          {promBim ?? '-'}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}



      {/* PESTAÑA: AULA VIRTUAL / TAREAS */}
      {activeTab === 'tareas' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <h2 className="text-xl font-bold text-slate-900">Aula Virtual: Gestión y Calificación de Tareas</h2>
            <p className="text-xs text-slate-500">
              Asigna actividades pedagógicas con fecha límite y califica las entregas con retroalimentación.
            </p>
          </div>

          <div className="space-y-6">
            {Object.entries(cursosPorGrado).map(([gradoName, info]: any) => (
              <div key={`tareas-${gradoName}`} className="bg-white rounded-2xl shadow-2xs border border-slate-200 overflow-hidden">
                <div className="bg-slate-100 px-5 py-3 border-b border-slate-200">
                  <h3 className="font-black text-slate-900 text-sm uppercase">{gradoName}</h3>
                </div>

                <div className="p-5 space-y-6">
                  {info.cursos.map((c: any) => {
                    const publicacionesCurso = (data.publicaciones || []).filter(
                      (p: any) => p.cursoId === c.id
                    );

                    const handleCrearTarea = async () => {
                      const t = nuevaTareaTitulo[c.id];
                      const d = nuevaTareaDesc[c.id];
                      if (!t) return alert("Ingresa un título para la tarea");
                      await createPublicacion(c.id, t, d || "");
                      alert("Tarea asignada correctamente a los alumnos.");
                      setNuevaTareaTitulo({ ...nuevaTareaTitulo, [c.id]: '' });
                      setNuevaTareaDesc({ ...nuevaTareaDesc, [c.id]: '' });
                      window.location.reload();
                    };

                    return (
                      <div key={c.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-4">
                        <div className="flex justify-between items-center">
                          <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-blue-600" />
                            Curso: {c.name}
                          </h4>
                        </div>

                        {/* Formulario Crear Tarea */}
                        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                          <span className="text-xs font-bold text-slate-800 block flex items-center gap-1">
                            <Plus className="w-3.5 h-3.5" />
                            Nueva Tarea para {c.name}
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input 
                              type="text" 
                              placeholder="Título de la tarea o ficha..."
                              className="border border-slate-300 p-2 rounded-lg text-xs text-slate-900 font-medium"
                              value={nuevaTareaTitulo[c.id] || ''}
                              onChange={e => setNuevaTareaTitulo({ ...nuevaTareaTitulo, [c.id]: e.target.value })}
                            />
                            <input 
                              type="text" 
                              placeholder="Instrucciones breves o enlace a compendio..."
                              className="border border-slate-300 p-2 rounded-lg text-xs text-slate-900 font-medium"
                              value={nuevaTareaDesc[c.id] || ''}
                              onChange={e => setNuevaTareaDesc({ ...nuevaTareaDesc, [c.id]: e.target.value })}
                            />
                          </div>
                          <button
                            onClick={handleCrearTarea}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-lg transition"
                          >
                            Asignar Tarea
                          </button>
                        </div>

                        {/* Lista de Tareas creadas y Entregas de Alumnos */}
                        {publicacionesCurso.length > 0 && (
                          <div className="space-y-3 pt-2">
                            <h5 className="text-xs font-bold text-slate-700">Entregas de los Estudiantes:</h5>
                            {publicacionesCurso.map((pub: any) => (
                              <div key={pub.id} className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                                <div className="flex justify-between items-center text-xs">
                                  <span className="font-bold text-slate-900">{pub.title}</span>
                                  <span className="text-[10px] text-slate-400">
                                    {new Date(pub.createdAt).toLocaleDateString('es-PE')}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600">{pub.content}</p>

                                {/* Lista de entregas de alumnos para esta tarea */}
                                <div className="mt-2 pt-2 border-t border-slate-100">
                                  {pub.entregas?.length === 0 ? (
                                    <p className="text-[11px] text-slate-400 italic">Sin entregas aún.</p>
                                  ) : (
                                    <div className="space-y-2">
                                      {pub.entregas?.map((ent: any) => {
                                        const currentScore = calificacionesTemp[ent.id]?.score ?? (ent.score ?? '');
                                        const currentFeedback = calificacionesTemp[ent.id]?.feedback ?? (ent.feedback ?? '');

                                        const handleCalificar = async () => {
                                          const sNum = parseFloat(String(currentScore));
                                          if (isNaN(sNum)) return alert("Ingresa una nota válida de 0 a 20");
                                          await calificarEntrega(ent.id, sNum, currentFeedback);
                                          alert("Calificación y retroalimentación guardadas.");
                                          window.location.reload();
                                        };

                                        const contentText = ent.content || ent.fileUrl || '';
                                        const isUrl = contentText.startsWith('http://') || contentText.startsWith('https://');

                                        return (
                                          <div key={ent.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                                            <div className="min-w-0 flex-1">
                                              <span className="font-bold text-slate-900 block">
                                                {ent.user?.lastName}, {ent.user?.firstName}
                                              </span>
                                              {isUrl ? (
                                                <a 
                                                  href={contentText} 
                                                  target="_blank" 
                                                  rel="noreferrer" 
                                                  className="text-[11px] text-blue-600 hover:text-blue-800 font-bold inline-flex items-center gap-1 mt-1 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200"
                                                >
                                                  <ExternalLink className="w-3 h-3" />
                                                  Ver archivo / enlace entregado
                                                </a>
                                              ) : (
                                                <span className="text-[11px] text-slate-700 block mt-1 bg-white px-2.5 py-1 rounded-md border border-slate-200 font-mono">
                                                  {contentText}
                                                </span>
                                              )}
                                              <span className="text-[10px] text-slate-400 block mt-1">
                                                Entregado el: {new Date(ent.submittedAt).toLocaleDateString('es-PE')}
                                              </span>
                                            </div>

                                            <div className="flex items-center gap-2">
                                              <input 
                                                type="number" min="0" max="20" placeholder="Nota"
                                                className="w-14 p-1.5 border border-slate-300 rounded font-bold text-center text-xs"
                                                value={currentScore}
                                                onChange={e => setCalificacionesTemp({
                                                  ...calificacionesTemp,
                                                  [ent.id]: { score: e.target.value, feedback: currentFeedback }
                                                })}
                                              />
                                              <input 
                                                type="text" placeholder="Comentario / Feedback..."
                                                className="p-1.5 border border-slate-300 rounded text-xs w-48"
                                                value={currentFeedback}
                                                onChange={e => setCalificacionesTemp({
                                                  ...calificacionesTemp,
                                                  [ent.id]: { score: currentScore, feedback: e.target.value }
                                                })}
                                              />
                                              <button
                                                onClick={handleCalificar}
                                                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-2.5 py-1.5 rounded transition"
                                              >
                                                Calificar
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PESTAÑA: MENSAJERÍA / CUADERNO DE CONTROL */}
      {activeTab === 'mensajes' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <h2 className="text-xl font-bold text-slate-900">Cuaderno de Control: Mensajería y Comunicados</h2>
            <p className="text-xs text-slate-500">
              Envía avisos a todo el salón o notas de control personalizadas a estudiantes de tus aulas asignadas.
            </p>
          </div>

          {/* Formulario de Emisión Docente */}
          <form onSubmit={handleEnviarDocente} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Send className="w-4 h-4 text-blue-600" />
              Redactar Comunicado o Mensaje Escolar
            </h3>

            {/* Apartado por Grados / Aulas */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-2">
                1. Selecciona el Aula / Grado:
              </label>
              <div className="flex flex-wrap gap-2">
                {gradosDocente.map((g: any) => {
                  const isSelected = (docenteGradoSeleccionado || gradosDocente[0]?.id) === g.id;
                  const countAlums = (data.alumnos || []).filter((a: any) =>
                    a.matriculas?.some((m: any) => m.gradoId === g.id)
                  ).length;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setDocenteGradoSeleccionado(g.id);
                        setDocenteAlumnoSeleccionado('');
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 border cursor-pointer ${
                        isSelected
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      <span>{g.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        isSelected ? 'bg-blue-900 text-blue-100' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {countAlums} alum.
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Destinatario: Todo el salón o Alumno específico */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-2">
                2. Destinatario:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDocenteDestinoTipo('AULA')}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-3 cursor-pointer ${
                    docenteDestinoTipo === 'AULA'
                      ? 'bg-blue-50 border-blue-600 text-blue-900 ring-2 ring-blue-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-xl">📢</span>
                  <div>
                    <span className="font-bold text-xs block">A Todo el Salón (Aula Completa)</span>
                    <span className="text-[10px] text-slate-500 block">
                      Se notificará a los {alumnosDelGradoDocente.length} alumnos del aula
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDocenteDestinoTipo('ALUMNO')}
                  className={`p-3 rounded-xl border text-left transition flex items-center gap-3 cursor-pointer ${
                    docenteDestinoTipo === 'ALUMNO'
                      ? 'bg-purple-50 border-purple-600 text-purple-900 ring-2 ring-purple-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-xl">👤</span>
                  <div>
                    <span className="font-bold text-xs block">A un Alumno en Específico</span>
                    <span className="text-[10px] text-slate-500 block">
                      Mensaje privado y nota de control directa
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* Selector de alumno cuando se elige alumno específico */}
            {docenteDestinoTipo === 'ALUMNO' && (
              <div className="p-3.5 bg-purple-50/60 rounded-xl border border-purple-200 space-y-1.5">
                <label className="text-xs font-bold text-purple-950 block">
                  Selecciona al estudiante destinatario:
                </label>
                <select
                  className="w-full border border-purple-300 p-2.5 rounded-xl text-xs font-bold text-slate-900 bg-white"
                  value={docenteAlumnoSeleccionado}
                  onChange={e => setDocenteAlumnoSeleccionado(e.target.value)}
                  required
                >
                  <option value="">-- Seleccionar Alumno del Aula --</option>
                  {alumnosDelGradoDocente.map((al: any) => (
                    <option key={al.id} value={al.id}>
                      {al.lastName}, {al.firstName} ({al.username})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Asunto y Contenido */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Asunto / Título (Opcional):</label>
                <input 
                  type="text" 
                  placeholder="Ej. Revisión de cuadernos / Tarea pendiente para mañana..."
                  className="w-full border border-slate-300 p-2.5 rounded-xl font-medium text-slate-900"
                  value={docenteComunicadoTitulo}
                  onChange={e => setDocenteComunicadoTitulo(e.target.value)}
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Mensaje o Comunicado:</label>
                <textarea 
                  rows={3}
                  placeholder="Estimados alumnos, se les recuerda que..."
                  className="w-full border border-slate-300 p-3 rounded-xl font-medium text-slate-900"
                  value={docenteComunicadoContenido}
                  onChange={e => setDocenteComunicadoContenido(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isEnviandoDocente}
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-6 py-2.5 rounded-xl transition shadow flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Send className="w-4 h-4" />
              {isEnviandoDocente ? 'Enviando...' : (
                docenteDestinoTipo === 'AULA' ? 'Enviar Comunicado a Todo el Salón' : 'Enviar Mensaje Privado al Alumno'
              )}
            </button>
          </form>

          {/* Historial de Mensajes Enviados por el Docente */}
          {misMensajesEnviados.length > 0 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Mis Comunicados y Mensajes Emitidos ({misMensajesEnviados.length})
              </h3>
              <div className="space-y-2.5">
                {misMensajesEnviados.map((m: any) => (
                  <div key={m.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="font-bold text-blue-900">
                        Destinatario: {m.receiver ? `${m.receiver.lastName}, ${m.receiver.firstName}` : 'Estudiante'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(m.createdAt).toLocaleDateString('es-PE')}
                      </span>
                    </div>
                    <p className="text-slate-700 bg-white p-2.5 rounded-lg border border-slate-100 leading-relaxed">
                      {m.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bandeja de Mensajes Recibidos de Alumnos */}
          <div className="space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Bandeja de Entrada: Mensajes Recibidos de Alumnos
            </h3>
            {Object.keys(mensajesPorGrado).length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-400">
                <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-40" />
                <p className="text-xs">No hay mensajes recibidos de alumnos.</p>
              </div>
            ) : (
              Object.entries(mensajesPorGrado).map(([gName, mensajes]: any) => (
                <div key={gName} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
                  <h3 className="font-bold text-base text-slate-900 border-b pb-2 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                    Aula: {gName}
                  </h3>
                  <div className="space-y-3">
                    {mensajes.map((m: any) => {
                      const handleResponder = async () => {
                        const rep = replyContent[m.senderId];
                        if (!rep) return alert("Escribe una respuesta");
                        await sendMessage(m.senderId, rep);
                        alert("Respuesta enviada al estudiante.");
                        setReplyContent({ ...replyContent, [m.senderId]: '' });
                      };

                      return (
                        <div key={m.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-slate-900">
                              {m.sender.lastName}, {m.sender.firstName}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(m.createdAt).toLocaleDateString('es-PE')}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
                            {m.content}
                          </p>
                          <div className="flex gap-2 pt-1">
                            <input 
                              type="text" 
                              placeholder="Escribir respuesta al alumno..."
                              className="border border-slate-300 p-2 rounded-lg text-xs flex-1 text-slate-900"
                              value={replyContent[m.senderId] || ''}
                              onChange={e => setReplyContent({ ...replyContent, [m.senderId]: e.target.value })}
                            />
                            <button
                              type="button"
                              onClick={handleResponder}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-3 py-2 rounded-lg transition flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              Responder
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* PESTAÑA: CALENDARIO ESCOLAR DOCENTE */}
      {activeTab === 'calendario' && (
        <CalendarWidget 
          role="DOCENTE"
          events={calendarEvents}
          title="Calendario Escolar"
          subtitle="Cronograma oficial de actividades cívicas, feriados y evaluaciones bimestrales."
        />
      )}
    </div>
  );
}

// Celda editable de nota en tiempo real con semáforo Minedu (Azul >= 11, Rojo < 11) y autoguardado
function EditableScoreCell({ 
  val, 
  matriculaId, 
  cursoId, 
  bimestre, 
  field, 
  onScoreChange 
}: any) {
  const [value, setValue] = useState<string>(val !== null && val !== undefined ? String(val) : '');
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setValue(val !== null && val !== undefined ? String(val) : '');
  }, [val]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVal = e.target.value;
    setValue(newVal);
    if (onScoreChange) {
      onScoreChange(matriculaId, cursoId, bimestre, field, newVal);
    }
  };

  const persistScore = async (valToSave: string) => {
    setIsSaving(true);
    try {
      await saveNota(matriculaId, cursoId, bimestre, field, valToSave);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1200);
    } catch (err) {
      console.error('Error al guardar nota:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleBlur = () => {
    persistScore(value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      (e.target as HTMLInputElement).blur();
    }
  };

  const numVal = parseFloat(value);
  const isRed = !isNaN(numVal) && numVal < 11;
  const isBlue = !isNaN(numVal) && numVal >= 11;

  return (
    <td className={`border border-slate-200 p-0 text-center relative ${justSaved ? 'bg-emerald-50/80' : ''} transition-colors`}>
      <input 
        type="number" 
        min="0" 
        max="20" 
        step="1"
        className={`w-full h-full p-2 text-center text-xs font-black focus:outline-none focus:bg-blue-50 bg-transparent transition-colors ${
          isRed ? 'text-rose-600 font-black' : isBlue ? 'text-blue-700 font-black' : 'text-slate-900'
        }`}
        value={value}
        onChange={handleChange}
        onFocus={e => e.target.select()}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder="-"
      />
      {isSaving && (
        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping pointer-events-none" />
      )}
      {justSaved && (
        <span className="absolute bottom-0.5 right-0.5 text-[8px] text-emerald-600 font-bold pointer-events-none">✓</span>
      )}
    </td>
  );
}
