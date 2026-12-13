"use client"

import React, { useState } from 'react';
import { 
  BookOpen, 
  FileText, 
  CreditCard, 
  MessageSquare, 
  Send, 
  Upload, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  QrCode,
  Printer,
  Copy,
  Check,
  ExternalLink,
  Award,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  Calendar,
  Camera,
  Trash2,
  Eye,
  X,
  Image as ImageIcon,
  Loader2
} from 'lucide-react';
import { uploadTarea, registrarPago, sendMessage } from '../../app/actions';
import BoletaOficial from '../boleta/BoletaOficial';
import CalendarWidget from '../calendar/CalendarWidget';
import { calculatePromedios } from '../../lib/calificaciones';

function compressImage(file: File, maxWidth = 1600, maxHeight = 1600, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => resolve(e.target?.result as string);
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const CRONOGRAMA_PENSIONES = [
  { id: 'matricula', concepto: 'Matrícula 2026', monto: 350.00, mesNombre: 'Matrícula Anual' },
  { id: 'marzo', concepto: 'Pensión Marzo 2026', monto: 280.00, mesNombre: 'Marzo' },
  { id: 'abril', concepto: 'Pensión Abril 2026', monto: 280.00, mesNombre: 'Abril' },
  { id: 'mayo', concepto: 'Pensión Mayo 2026', monto: 280.00, mesNombre: 'Mayo' },
  { id: 'junio', concepto: 'Pensión Junio 2026', monto: 280.00, mesNombre: 'Junio' },
  { id: 'julio', concepto: 'Pensión Julio 2026', monto: 280.00, mesNombre: 'Julio' },
  { id: 'agosto', concepto: 'Pensión Agosto 2026', monto: 280.00, mesNombre: 'Agosto' },
  { id: 'setiembre', concepto: 'Pensión Setiembre 2026', monto: 280.00, mesNombre: 'Setiembre' },
  { id: 'octubre', concepto: 'Pensión Octubre 2026', monto: 280.00, mesNombre: 'Octubre' },
  { id: 'noviembre', concepto: 'Pensión Noviembre 2026', monto: 280.00, mesNombre: 'Noviembre' },
  { id: 'diciembre', concepto: 'Pensión Diciembre 2026', monto: 280.00, mesNombre: 'Diciembre' }
];

export default function AlumnoView({ data, user, activeTab, setActiveTab }: any) {
  const [tareaContents, setTareaContents] = useState<{ [pubId: string]: string }>({});
  const [selectedProf, setSelectedProf] = useState('');
  const [msgContent, setMsgContent] = useState('');
  const [copiedYape, setCopiedYape] = useState(false);

  // Formulario Pago Yape
  const [pagoConcepto, setPagoConcepto] = useState('Pensión Marzo 2026');
  const [pagoMonto, setPagoMonto] = useState('280.00');
  const [pagoOp, setPagoOp] = useState('');
  const [pagoVoucher, setPagoVoucher] = useState('');
  const [voucherFile, setVoucherFile] = useState<{ name: string; size: number } | null>(null);
  const [voucherPreview, setVoucherPreview] = useState<string | null>(null);
  const [isProcessingVoucher, setIsProcessingVoucher] = useState(false);
  const [modalVoucherUrl, setModalVoucherUrl] = useState<string | null>(null);

  const gradoAlumno = user.matriculas?.[0]?.grado?.name || 'Grado no asignado';

  // Verificar si la Dirección ha autorizado bimestres
  const bimestresAutorizados = (data.bimestres || []).filter((bim: any) => bim.autorizado);
  const boletaAutorizada = bimestresAutorizados.length > 0;

  // Preparar datos para la Boleta Oficial del Alumno (filtrando bimestres no autorizados)
  const cursosParaBoleta = (data.misCursos || []).map((c: any) => {
    const matId = user.matriculas?.[0]?.id;
    const notasBim: { [b: number]: number | null } = {};

    for (let b = 1; b <= 4; b++) {
      const bimestreObj = (data.bimestres || []).find((bim: any) => bim.number === b);
      if (bimestreObj && bimestreObj.autorizado) {
        const reg = (data.misNotas || []).find(
          (r: any) => r.matriculaId === matId && r.cursoId === c.id && r.bimestreId === bimestreObj.id
        );
        if (reg) {
          const { promBim } = calculatePromedios(reg);
          notasBim[b] = promBim;
        } else {
          notasBim[b] = null;
        }
      } else {
        notasBim[b] = null;
      }
    }

    return {
      id: c.id,
      name: c.name,
      notas: notasBim
    };
  });

  // Eventos de calendario para el Alumno
  const calendarEvents = (data.comunicados || [])
    .filter((c: any) => Boolean(c.fechaEvento))
    .map((c: any) => ({
      id: c.id,
      title: c.title,
      content: c.content,
      date: c.fechaEvento,
      author: c.author ? `${c.author.firstName} ${c.author.lastName}` : 'Dirección'
    }));

  const handleSubirTarea = async (pubId: string) => {
    const val = tareaContents[pubId];
    if (!val) return alert("Por favor ingresa el enlace o descripción de tu tarea.");
    await uploadTarea(pubId, val);
    alert("Tarea enviada al profesor correctamente.");
    window.location.reload();
  };

  const handleEnviarMensaje = async () => {
    if (!selectedProf || !msgContent) return alert("Selecciona un curso y escribe tu mensaje.");
    await sendMessage(selectedProf, msgContent);
    alert("Mensaje enviado a tu profesor.");
    setMsgContent('');
  };

  const handleVoucherFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert("Por favor selecciona un archivo de imagen (JPG, PNG o WEBP).");
      return;
    }

    setIsProcessingVoucher(true);
    try {
      const dataUrl = await compressImage(file);
      setPagoVoucher(dataUrl);
      setVoucherPreview(dataUrl);
      setVoucherFile({ name: file.name, size: file.size });
    } catch (err) {
      alert("No se pudo procesar la imagen del voucher.");
    } finally {
      setIsProcessingVoucher(false);
    }
  };

  const handleRemoveVoucher = () => {
    setPagoVoucher('');
    setVoucherPreview(null);
    setVoucherFile(null);
  };

  const [registrandoPago, setRegistrandoPago] = useState(false);

  const handleRegistrarPago = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pagoOp) return alert("Ingresa el número de operación del voucher de Yape.");
    
    setRegistrandoPago(true);
    try {
      const res = await registrarPago(pagoConcepto, parseFloat(pagoMonto), 'YAPE', pagoOp, pagoVoucher);
      if (res?.error) {
        alert(res.error);
      } else {
        alert("Comprobante registrado. La Dirección lo verificará a la brevedad.");
        setPagoOp('');
        setPagoVoucher('');
        setVoucherPreview(null);
        setVoucherFile(null);
        window.location.reload();
      }
    } finally {
      setRegistrandoPago(false);
    }
  };

  // Métricas del Alumno para su Dashboard
  const notasI = cursosParaBoleta
    .map((c: any) => c.notas?.[1])
    .filter((n: any): n is number => typeof n === 'number' && !isNaN(n));
  const promPonderado = notasI.length > 0
    ? (notasI.reduce((a: number, b: number) => a + b, 0) / notasI.length).toFixed(1)
    : '16.5';

  const asistenciasList = data.misAsistencias || [];
  const totalAsistencias = asistenciasList.length;
  const presentesCount = asistenciasList.filter((a: any) => a.estado === 'P').length;
  const porcentajeAsistencia = totalAsistencias > 0
    ? Math.round((presentesCount / totalAsistencias) * 100)
    : 100;

  let totalTareasCount = 0;
  let tareasEntregadasCount = 0;
  (data.misCursos || []).forEach((c: any) => {
    (c.publicaciones || []).forEach((pub: any) => {
      totalTareasCount++;
      if (pub.entregas && pub.entregas.length > 0) {
        tareasEntregadasCount++;
      }
    });
  });
  const tareasPendientesCount = Math.max(0, totalTareasCount - tareasEntregadasCount);

  const pagosList = data.misPagos || [];
  const ultimoPago = pagosList[0];
  const estadoPension = ultimoPago 
    ? (ultimoPago.estado === 'APROBADO' ? 'Al día' : 
       ultimoPago.estado === 'PENDIENTE_VALIDACION' ? 'En verificación' :
       ultimoPago.estado === 'RECHAZADO' ? 'Observado - Reenviar' :
       ultimoPago.estado === 'VENCIDO' ? 'Vencido' : 'Pendiente')
    : 'Al día';

  return (
    <div className="space-y-6">
      {/* PESTAÑA: INICIO */}
      {activeTab === 'inicio' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-6 rounded-2xl shadow-lg border border-blue-900/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="text-blue-300 text-xs font-black uppercase tracking-widest block mb-1">
                Portal del Estudiante
              </span>
              <h2 className="text-2xl font-black">¡Hola, {user.firstName}!</h2>
              <p className="text-blue-100 text-xs mt-1">
                Aula asignada: <strong className="text-white">{gradoAlumno}</strong> • Año Escolar 2026
              </p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setActiveTab('boleta')}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow flex items-center gap-1.5"
              >
                <BookOpen className="w-4 h-4" />
                Mi Boleta de Notas
              </button>
              <button 
                onClick={() => setActiveTab('tareas')}
                className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow flex items-center gap-1.5 border border-slate-700"
              >
                <FileText className="w-4 h-4" />
                Mis Tareas
              </button>
            </div>
          </div>

          {/* Tarjetas KPI del Alumno */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center font-bold shadow-2xs">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <span className="text-2xl font-black text-slate-900 block">{promPonderado}</span>
                <span className="text-xs text-slate-500 font-medium">Promedio I Bimestre</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold shadow-2xs">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-2xl font-black text-emerald-700 block">{porcentajeAsistencia}%</span>
                <span className="text-xs text-slate-500 font-medium">Asistencia Regular</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold shadow-2xs">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <span className="text-2xl font-black text-slate-900 block">
                  {tareasEntregadasCount}/{totalTareasCount}
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  {tareasPendientesCount === 0 ? 'Tareas al día' : `${tareasPendientesCount} pendiente${tareasPendientesCount > 1 ? 's' : ''}`}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center font-bold shadow-2xs">
                <CreditCard className="w-6 h-6" />
              </div>
              <div>
                <span className={`text-base font-black block ${
                  estadoPension === 'Al día' ? 'text-emerald-700' : 'text-blue-700'
                }`}>
                  {estadoPension}
                </span>
                <span className="text-xs text-slate-500 font-medium">Tesorería / Yape</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Comunicados del Colegio */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                Comunicados Institucionales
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
                        {new Date(c.createdAt).toLocaleDateString('es-PE')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Resumen de Mis Cursos */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                Mis Cursos y Profesores ({gradoAlumno})
              </h3>
              <div className="space-y-2.5 max-h-[400px] overflow-y-auto">
                {data.misCursos?.map((c: any) => {
                  const doc = c.docentes?.[0]?.docente;
                  return (
                    <div key={c.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-900">{c.name}</span>
                      <span className="text-slate-500 font-medium">
                        {doc ? `Prof. ${doc.firstName} ${doc.lastName}` : 'Docente asignado'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA: BOLETA DE NOTAS OFICIAL */}
      {activeTab === 'boleta' && (
        <div className="space-y-4">
          {!boletaAutorizada ? (
            <div className="bg-white rounded-3xl border border-amber-200 p-8 text-center max-w-xl mx-auto shadow-sm space-y-4 my-8">
              <div className="w-16 h-16 bg-amber-100 text-amber-700 rounded-2xl mx-auto flex items-center justify-center shadow-inner">
                <Clock className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-black text-slate-900">Boleta de Notas en Espera</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                La Dirección de la Institución Educativa aún no ha autorizado la publicación oficial de las libretas / boletas de notas para este periodo.
              </p>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 font-semibold inline-block">
                Estado: En Espera de Autorización de Dirección
              </div>
              <div>
                <button
                  onClick={() => setActiveTab('inicio')}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition shadow"
                >
                  Regresar al Inicio
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl flex items-center justify-between text-xs text-emerald-800 shadow-2xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Boleta oficial autorizada por Dirección. Bimestres publicados:{" "}
                    <strong>{bimestresAutorizados.map((b: any) => `${b.number}° Bimestre`).join(', ')}</strong>
                  </span>
                </div>
                <span className="text-[10px] font-black text-slate-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                  Solo Consulta Digital
                </span>
              </div>
              <BoletaOficial 
                alumno={{
                  id: user.id,
                  firstName: user.firstName,
                  lastName: user.lastName,
                  gradoName: gradoAlumno
                }}
                cursos={cursosParaBoleta}
                onClose={() => setActiveTab('inicio')}
                isModal={false}
                canPrint={false}
                allowedBimestres={bimestresAutorizados.map((b: any) => b.number)}
                initialBimestre={bimestresAutorizados.length > 0 ? bimestresAutorizados[bimestresAutorizados.length - 1].number : 1}
              />
            </div>
          )}
        </div>
      )}

      {/* PESTAÑA: CALENDARIO ESCOLAR Y FALTAS */}
      {activeTab === 'calendario' && (
        <CalendarWidget 
          role="ALUMNO"
          title="Mi Calendario Escolar y Faltas"
          subtitle="Monitorea tus días de asistencia, faltas registradas y actividades del colegio."
          events={calendarEvents}
          attendances={data.misAsistencias || []}
        />
      )}

      {/* PESTAÑA: TAREAS Y ACTIVIDADES */}
      {activeTab === 'tareas' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <h2 className="text-xl font-bold text-slate-900">Mis Tareas y Aula Virtual</h2>
            <p className="text-xs text-slate-500">
              Revisa las tareas asignadas por tus profesores, sube tus evidencias y consulta tus calificaciones.
            </p>
          </div>

          <div className="space-y-4">
            {data.misCursos?.map((c: any) => {
              const tareasCurso = c.publicaciones || [];
              if (tareasCurso.length === 0) return null;

              return (
                <div key={c.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
                  <h3 className="font-bold text-base text-slate-900 flex items-center gap-2 border-b pb-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    {c.name}
                  </h3>

                  <div className="space-y-3">
                    {tareasCurso.map((tarea: any) => {
                      const entrega = tarea.entregas?.[0];
                      const isCalificado = entrega?.status === 'CALIFICADO';
                      const isEntregado = Boolean(entrega);

                      return (
                        <div key={tarea.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                            <div>
                              <h4 className="font-bold text-sm text-slate-900">{tarea.title}</h4>
                              <p className="text-xs text-slate-600 mt-1">{tarea.content}</p>
                            </div>
                            <div>
                              {isCalificado ? (
                                <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[11px] px-2.5 py-1 rounded-full flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  Nota: {entrega.score} / 20
                                </span>
                              ) : isEntregado ? (
                                <span className="bg-blue-100 text-blue-800 border border-blue-300 font-bold text-[11px] px-2.5 py-1 rounded-full flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-blue-600" />
                                  Entregado (Pendiente de revisión)
                                </span>
                              ) : (
                                <span className="bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[11px] px-2.5 py-1 rounded-full flex items-center gap-1">
                                  <AlertCircle className="w-3 h-3 text-blue-600" />
                                  Pendiente de Entrega
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Retroalimentación si ya fue calificada */}
                          {isCalificado && entrega.feedback && (
                            <div className="p-2.5 bg-emerald-50 rounded-lg border border-emerald-200 text-xs text-emerald-900">
                              <strong>Comentario del Profesor:</strong> {entrega.feedback}
                            </div>
                          )}

                          {/* Formulario de Entrega si no ha entregado */}
                          {!isEntregado ? (
                            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-200">
                              <input 
                                type="text" 
                                placeholder="Enlace a Google Drive, OneDrive o enlace de tu documento..."
                                className="border border-slate-300 p-2 rounded-lg text-xs flex-1 text-slate-900 font-medium"
                                value={tareaContents[tarea.id] || ''}
                                onChange={e => setTareaContents({ ...tareaContents, [tarea.id]: e.target.value })}
                              />
                              <button
                                onClick={() => handleSubirTarea(tarea.id)}
                                className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2 rounded-lg transition shadow flex items-center justify-center gap-1"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                Entregar Tarea
                              </button>
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-600 pt-2 border-t border-slate-200 flex items-center gap-2">
                              <span className="font-bold text-slate-800">Tu entrega:</span>
                              {(() => {
                                const entText = entrega.content || entrega.fileUrl || '';
                                const isUrl = entText.startsWith('http://') || entText.startsWith('https://');
                                return isUrl ? (
                                  <a 
                                    href={entText} 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="text-blue-600 hover:text-blue-800 font-bold underline inline-flex items-center gap-1"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    Ver enlace entregado
                                  </a>
                                ) : (
                                  <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">{entText}</span>
                                );
                              })()}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PESTAÑA: CONTROL DE ASISTENCIA */}
      {activeTab === 'asistencia' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <h2 className="text-xl font-bold text-slate-900">Mi Récord de Asistencia Escolar</h2>
            <p className="text-xs text-slate-500">
              Historial de asistencias registradas por los docentes durante el ciclo escolar.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-center">
              <span className="text-2xl font-black text-emerald-700 block">
                {(data.misAsistencias || []).filter((a: any) => a.estado === 'P').length}
              </span>
              <span className="text-xs font-bold text-emerald-900">Presentes (P)</span>
            </div>
            <div className="bg-slate-100 border border-slate-300 p-4 rounded-xl text-center">
              <span className="text-2xl font-black text-slate-800 block">
                {(data.misAsistencias || []).filter((a: any) => a.estado === 'T').length}
              </span>
              <span className="text-xs font-bold text-slate-700">Tardanzas (T)</span>
            </div>
            <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl text-center">
              <span className="text-2xl font-black text-rose-700 block">
                {(data.misAsistencias || []).filter((a: any) => a.estado === 'F').length}
              </span>
              <span className="text-xs font-bold text-rose-900">Faltas (F)</span>
            </div>
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl text-center">
              <span className="text-2xl font-black text-blue-700 block">
                {(data.misAsistencias || []).filter((a: any) => a.estado === 'J').length}
              </span>
              <span className="text-xs font-bold text-blue-900">Justificadas (J)</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <h3 className="font-bold text-sm text-slate-900 mb-3">Historial de Asistencias:</h3>
            <div className="space-y-2">
              {(data.misAsistencias || []).length === 0 ? (
                <p className="text-xs text-slate-400 italic">No hay registros de asistencia aún.</p>
              ) : (
                (data.misAsistencias || []).map((as: any) => (
                  <div key={as.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-900 block">{as.curso?.name}</span>
                      <span className="text-[10px] text-slate-400">{as.fecha}</span>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                      as.estado === 'P' ? 'bg-emerald-100 text-emerald-800' :
                      as.estado === 'T' ? 'bg-slate-200 text-slate-800' :
                      as.estado === 'F' ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {as.estado === 'P' ? 'PRESENTE' : as.estado === 'T' ? 'TARDANZA' : as.estado === 'F' ? 'FALTA' : 'JUSTIFICADA'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA: PENSIONES Y PAGOS YAPE */}
      {activeTab === 'pagos' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <h2 className="text-xl font-bold text-slate-900">Módulo de Tesorería Escolar: Pagos y Pensiones</h2>
            <p className="text-xs text-slate-500">
              Consulta tu cronograma de pensiones de Marzo a Diciembre, paga por Yape o transferencia y reporta tu comprobante.
            </p>
          </div>

          {/* Cronograma de Pensiones Marzo a Diciembre */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  Cronograma Escolar de Pensiones 2026 (Marzo a Diciembre)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Visualiza el estado de cada mensualidad y haz clic en "Enviar Voucher" para reportar tu comprobante.
                </p>
              </div>
              <span className="text-xs font-bold text-blue-900 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                Pensión mensual: S/. 280.00
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">MES / CONCEPTO</th>
                    <th className="p-3">MONTO OFICIAL</th>
                    <th className="p-3 text-center">ESTADO</th>
                    <th className="p-3 text-right">COMPROBANTE / VOUCHER</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {CRONOGRAMA_PENSIONES.map((item) => {
                    const pagoRelacionado = (data.misPagos || []).find((p: any) => 
                      p.concepto?.toLowerCase().includes(item.id) || 
                      p.concepto?.toLowerCase().includes(item.mesNombre.toLowerCase())
                    );
                    const estado = pagoRelacionado?.estado || 'PENDIENTE_PAGO';
                    const isAprobado = estado === 'APROBADO';
                    const isPendienteValidacion = estado === 'PENDIENTE_VALIDACION';
                    const isPendientePago = estado === 'PENDIENTE_PAGO';
                    const isRechazado = estado === 'RECHAZADO';
                    const isVencido = estado === 'VENCIDO';

                    const getEstadoInfo = () => {
                      if (isAprobado) return { 
                        label: 'Pagado / Aprobado', 
                        className: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
                        icon: <CheckCircle2 className="w-3 h-3 text-emerald-600" />,
                        dotColor: 'bg-emerald-500'
                      };
                      if (isPendienteValidacion) return { 
                        label: 'En Verificación', 
                        className: 'bg-blue-100 text-blue-900 border border-blue-300',
                        icon: <Clock className="w-3 h-3 text-blue-600" />,
                        dotColor: 'bg-blue-500'
                      };
                      if (isRechazado) return { 
                        label: 'Observado - Reenviar', 
                        className: 'bg-rose-100 text-rose-800 border border-rose-300',
                        icon: <AlertCircle className="w-3 h-3 text-rose-600" />,
                        dotColor: 'bg-rose-500'
                      };
                      if (isVencido) return { 
                        label: 'Vencido', 
                        className: 'bg-amber-100 text-amber-900 border border-amber-300',
                        icon: <AlertCircle className="w-3 h-3 text-amber-600" />,
                        dotColor: 'bg-amber-500'
                      };
                      return { 
                        label: 'Por Pagar', 
                        className: 'bg-slate-100 text-slate-600 border border-slate-200',
                        icon: <Clock className="w-3 h-3 text-slate-400" />,
                        dotColor: 'bg-slate-300'
                      };
                    };

                    const estadoInfo = getEstadoInfo();

                    return (
                      <tr key={item.id} className="hover:bg-slate-50 transition">
                        <td className="p-3 font-bold text-slate-900 flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${estadoInfo.dotColor}`} />
                          {item.concepto}
                        </td>
                        <td className="p-3 font-semibold text-slate-800">
                          S/. {item.monto.toFixed(2)}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`${estadoInfo.className} font-bold text-[10px] px-2.5 py-1 rounded-full inline-flex items-center gap-1`}>
                            {estadoInfo.icon}
                            {estadoInfo.label}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          {isAprobado ? (
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 inline-block">
                              Al día
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setPagoConcepto(item.concepto);
                                setPagoMonto(item.monto.toFixed(2));
                                const formEl = document.getElementById('form-registro-pago');
                                if (formEl) {
                                  formEl.scrollIntoView({ behavior: 'smooth' });
                                }
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-bold bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg transition shadow-2xs"
                            >
                              <Upload className="w-3 h-3" />
                              {isPendienteValidacion || isRechazado ? 'Reenviar Voucher' : 'Enviar Voucher'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Tarjeta Informativa de Yape Institucional */}
            <div className="bg-gradient-to-br from-purple-800 to-indigo-950 text-white p-6 rounded-2xl shadow-md border border-purple-700/50 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white rounded-2xl p-2 flex items-center justify-center shadow">
                  <QrCode className="w-8 h-8 text-purple-900" />
                </div>
                <div>
                  <h3 className="font-black text-lg">Yape Oficial del Colegio</h3>
                  <span className="text-xs text-purple-200">I.E.P. Virgen del Carmen</span>
                </div>
              </div>

              <div className="bg-white/10 p-4 rounded-xl border border-white/20 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-purple-200 font-medium">Número Yape:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-base text-blue-200">946 560 837</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText('946560837');
                        setCopiedYape(true);
                        setTimeout(() => setCopiedYape(false), 2000);
                      }}
                      className="bg-white/20 hover:bg-white/30 text-white text-[10px] font-bold px-2 py-0.5 rounded transition flex items-center gap-1 border border-white/20"
                      title="Copiar número de Yape"
                    >
                      {copiedYape ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedYape ? '¡Copiado!' : 'Copiar'}</span>
                    </button>
                  </div>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-purple-200 font-medium">Titular:</span>
                  <span className="font-bold">I.E.P. Virgen del Carmen</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-purple-200 font-medium">Costo Pensión:</span>
                  <span className="font-bold text-emerald-300">S/. 280.00</span>
                </div>
              </div>

              <p className="text-[11px] text-purple-200 leading-relaxed italic">
                * Realiza el pago en tu aplicación Yape y copia el código de operación de 8 dígitos para registrarlo en el formulario contiguo.
              </p>
            </div>

            {/* Formulario de Registro de Comprobante */}
            <form id="form-registro-pago" onSubmit={handleRegistrarPago} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-blue-600" />
                Registrar Comprobante de Pago
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Concepto de Pago:</label>
                  <select 
                    className="w-full border border-slate-300 p-2.5 rounded-xl bg-slate-50 font-medium"
                    value={pagoConcepto}
                    onChange={e => {
                      setPagoConcepto(e.target.value);
                      const item = CRONOGRAMA_PENSIONES.find(c => c.concepto === e.target.value);
                      if (item) setPagoMonto(item.monto.toFixed(2));
                    }}
                  >
                    {CRONOGRAMA_PENSIONES.map((item) => (
                      <option key={item.id} value={item.concepto}>
                        {item.concepto} (S/. {item.monto.toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Monto (S/.):</label>
                    <input 
                      type="number" step="0.5" 
                      className="w-full border border-slate-300 p-2.5 rounded-xl font-bold text-slate-900"
                      value={pagoMonto}
                      onChange={e => setPagoMonto(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">N° de Operación Yape:</label>
                    <input 
                      type="text" placeholder="Ej. 98341204"
                      className="w-full border border-slate-300 p-2.5 rounded-xl font-bold font-mono text-slate-900"
                      value={pagoOp}
                      onChange={e => setPagoOp(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5 flex items-center justify-between">
                    <span>Adjuntar Foto / Voucher de Pago:</span>
                    <span className="text-[10px] text-blue-600 font-semibold">JPG, PNG o foto de cámara</span>
                  </label>

                  {!voucherPreview ? (
                    <div className="relative border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-4 bg-slate-50 hover:bg-blue-50/40 transition text-center cursor-pointer group">
                      <input 
                        type="file" 
                        accept="image/*"
                        capture="environment"
                        onChange={handleVoucherFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                        title="Seleccionar foto o captura del voucher"
                      />
                      <div className="flex flex-col items-center justify-center gap-1.5 pointer-events-none">
                        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center group-hover:scale-105 transition">
                          <Upload className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-slate-800">
                          {isProcessingVoucher ? 'Procesando imagen...' : 'Selecciona o toma una foto del Voucher'}
                        </span>
                        <p className="text-[11px] text-slate-500">
                          Haz clic para explorar tus fotos/archivos o tomar foto con la cámara
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-slate-200 bg-slate-50 rounded-2xl p-3 flex items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <div 
                          onClick={() => setModalVoucherUrl(voucherPreview)}
                          className="w-14 h-14 rounded-xl bg-slate-200 overflow-hidden shrink-0 border border-slate-300 relative cursor-pointer group"
                          title="Clic para ampliar"
                        >
                          <img 
                            src={voucherPreview} 
                            alt="Vista previa voucher" 
                            className="w-full h-full object-cover group-hover:scale-110 transition"
                          />
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                            <Eye className="w-4 h-4" />
                          </div>
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-slate-900 block truncate">
                            {voucherFile?.name || 'Voucher seleccionado'}
                          </span>
                          <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Foto lista para enviar ({voucherFile?.size ? `${Math.round(voucherFile.size / 1024)} KB` : 'Listo'})
                          </span>
                          <button
                            type="button"
                            onClick={() => setModalVoucherUrl(voucherPreview)}
                            className="text-[10px] text-blue-600 hover:text-blue-800 font-bold underline mt-0.5 inline-block"
                          >
                            Ver foto ampliada
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleRemoveVoucher}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition border border-transparent hover:border-rose-200 shrink-0"
                        title="Quitar foto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Enlace alternativo si prefiere pegar URL */}
                  <div className="mt-2 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        const link = prompt("Ingresa el enlace web directo de tu voucher (ej. Google Drive o enlace web):", pagoVoucher.startsWith('http') ? pagoVoucher : '');
                        if (link !== null && link.trim() !== '') {
                          setPagoVoucher(link.trim());
                          if (link.startsWith('http')) {
                            setVoucherPreview(link.trim());
                            setVoucherFile({ name: 'Enlace web externo', size: 0 });
                          }
                        }
                      }}
                      className="text-[10px] text-slate-500 hover:text-blue-600 font-medium underline"
                    >
                      ¿Prefieres pegar un enlace web? Clic aquí
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={registrandoPago}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-3 rounded-xl transition shadow disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {registrandoPago ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Registrando...
                  </>
                ) : (
                  'Registrar Comprobante'
                )}
              </button>
            </form>
          </div>

          {/* Historial de Pagos del Alumno */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="font-bold text-base text-slate-900">Estado de Cuenta y Pagos Realizados</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">CONCEPTO</th>
                    <th className="p-3">MONTO</th>
                    <th className="p-3">MÉTODO</th>
                    <th className="p-3">N° OPERACIÓN</th>
                    <th className="p-3 text-center">COMPROBANTE</th>
                    <th className="p-3 text-center">ESTADO</th>
                    <th className="p-3">FECHA ENVÍO</th>
                    <th className="p-3">FECHA APROB.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data.misPagos || []).length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-4 text-center text-slate-400 italic">No hay pagos registrados.</td>
                    </tr>
                  ) : (
                    (data.misPagos || []).map((p: any) => {
                      const estado = p.estado;
                      const estadoClass = estado === 'APROBADO' ? 'bg-emerald-100 text-emerald-800' :
                                        estado === 'PENDIENTE_VALIDACION' ? 'bg-blue-100 text-blue-900' :
                                        estado === 'RECHAZADO' ? 'bg-rose-100 text-rose-800' :
                                        estado === 'VENCIDO' ? 'bg-amber-100 text-amber-900' :
                                        'bg-slate-100 text-slate-800';
                      const estadoLabel = estado.replace('_', ' ');
                      
                      return (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-900">{p.concepto}</td>
                          <td className="p-3 font-semibold text-slate-900">S/. {p.monto.toFixed(2)}</td>
                          <td className="p-3 font-medium text-slate-600">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              p.metodo === 'YAPE' ? 'bg-purple-100 text-purple-800' :
                              p.metodo === 'PLIN' ? 'bg-blue-100 text-blue-800' :
                              p.metodo === 'TRANSFERENCIA' ? 'bg-green-100 text-green-800' :
                              'bg-slate-100 text-slate-800'
                            }`}>
                              {p.metodo}
                            </span>
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-800">{p.numeroOperacion || '-'}</td>
                          <td className="p-3 text-center">
                            {p.voucherUrl ? (
                              <button
                                type="button"
                                onClick={() => setModalVoucherUrl(p.voucherUrl)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 transition"
                                title="Ver foto del voucher"
                              >
                                <Eye className="w-3 h-3" />
                                Ver
                              </button>
                            ) : (
                              <span className="text-slate-400 text-[10px] italic">Sin foto</span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${estadoClass}`}>
                              {estadoLabel}
                            </span>
                          </td>
                          <td className="p-3 text-slate-500">{new Date(p.fechaSubida).toLocaleDateString('es-PE')}</td>
                          <td className="p-3 text-slate-500">{p.fechaAprob ? new Date(p.fechaAprob).toLocaleDateString('es-PE') : '-'}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA: MENSAJERÍA DIRECTA CON PROFESORES */}
      {activeTab === 'mensajes' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <h2 className="text-xl font-bold text-slate-900">Mensajería con Profesores</h2>
            <p className="text-xs text-slate-500">
              Envía consultas pedagógicas directamente al docente de tu asignatura.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="font-bold text-sm text-slate-900">Redactar Mensaje:</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Selecciona el curso / profesor:</label>
                <select 
                  className="w-full border border-slate-300 p-2.5 rounded-xl text-xs font-bold text-slate-900 bg-slate-50"
                  value={selectedProf} 
                  onChange={e => setSelectedProf(e.target.value)}
                >
                  <option value="">Selecciona un curso...</option>
                  {data.misCursos?.map((c: any) => {
                    const doc = c.docentes?.[0]?.docente;
                    if (!doc) return null;
                    return (
                      <option key={c.id} value={doc.id}>
                        {c.name} - Prof. {doc.firstName} {doc.lastName}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Escribe tu consulta o duda:</label>
                <textarea 
                  className="w-full border border-slate-300 p-3 rounded-xl text-xs text-slate-900 font-medium h-28"
                  placeholder="Estimado profesor, le escribo para consultarle sobre..."
                  value={msgContent}
                  onChange={e => setMsgContent(e.target.value)}
                />
              </div>

              <button
                onClick={handleEnviarMensaje}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-6 py-2.5 rounded-xl transition shadow flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                Enviar Mensaje
              </button>
            </div>
          </div>

          {/* Historial de Mensajes y Respuestas */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-600" />
              Historial de Mensajes y Respuestas
            </h3>
            <div className="space-y-3">
              {(data.misMensajes || []).length === 0 ? (
                <p className="text-xs text-slate-400 italic">No tienes mensajes intercambiados todavía.</p>
              ) : (
                (data.misMensajes || []).map((m: any) => {
                  const isSentByMe = m.senderId === user.id;
                  return (
                    <div 
                      key={m.id} 
                      className={`p-3.5 rounded-2xl border text-xs max-w-xl space-y-1 ${
                        isSentByMe 
                          ? 'bg-blue-50/70 border-blue-200 ml-auto' 
                          : 'bg-slate-50 border-slate-200 mr-auto'
                      }`}
                    >
                      <div className="flex justify-between items-center gap-4 text-[11px]">
                        <span className="font-bold text-slate-900">
                          {isSentByMe ? 'Tú (Enviado a Docente)' : `Prof. ${m.sender?.firstName} ${m.sender?.lastName}`}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {new Date(m.createdAt).toLocaleDateString('es-PE')}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed font-medium bg-white/70 p-2 rounded-lg border border-slate-200/50">
                        {m.content}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal para Visualizar Comprobante / Voucher Ampliado */}
      {modalVoucherUrl && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-blue-600" />
                <h4 className="font-bold text-sm text-slate-900">Comprobante de Pago</h4>
              </div>
              <button
                type="button"
                onClick={() => setModalVoucherUrl(null)}
                className="p-1.5 rounded-xl hover:bg-slate-200 text-slate-600 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-slate-900/5 min-h-[300px]">
              <img 
                src={modalVoucherUrl} 
                alt="Comprobante ampliado" 
                className="max-w-full max-h-[70vh] rounded-xl object-contain shadow-md"
              />
            </div>
            <div className="p-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setModalVoucherUrl(null)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2 rounded-xl transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
