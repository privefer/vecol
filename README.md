# VECOL — Sistema Escolar Integrado (Multi-Colegio)

**VECOL** es una plataforma integral de gestión académica escolar, control de asistencia, registro auxiliar de evaluación según el Currículo Nacional (CNEB/Minedu), boleta oficial de notas en PDF, aula virtual y módulo de pensiones.

Arquitectura multi-colegio desacoplada con soporte para múltiples instituciones educativas (I.E.P. Virgen del Carmen y nuevos colegios por añadir).

---

## 🚀 Inicio Rápido en Producción

### 1. Requisitos
- Node.js 18+ (recomendado Node.js 20+)
- npm 9+

### 2. Comandos Principales
```bash
# Modo desarrollo
npm run dev

# Compilar para producción
npm run build

# Ejecutar en producción (Puerto 3000 por defecto)
npm start

# Ejecutar suite de pruebas de seguridad y lógica
npm test
```

El sistema estará disponible en:
**http://localhost:3000**

---

## 🔒 Arquitectura de Seguridad Implementada

1. **Sesiones Criptográficas Firmadas (HMAC-SHA256)**:
   - Los tokens de sesión están protegidos criptográficamente contra alteraciones (`Anti-tampering`) utilizando claves de 256 bits y verificación en tiempo constante (`timingSafeEqual`).
   - Cookies protegidas con directivas `HttpOnly`, `SameSite=Lax` y `Path=/`.

2. **Mitigación de Fuerza Bruta (Rate Limiting)**:
   - Protección activa en el inicio de sesión que bloquea ataques automatizados tras 5 intentos fallidos consecutivos por usuario o IP.

3. **Control de Acceso Basado en Roles (RBAC)**:
   - **DIRECTOR**: Control total, nóminas del colegio, aprobación y auditoría de comprobantes de pago.
   - **AUXILIAR**: Control oficial de asistencia diaria en lote o individual por salón y comunicados.
   - **DOCENTE**: Registro auxiliar con autoguardado en tiempo real, aula virtual y calificaciones de sus cursos asignados.
   - **ALUMNO**: Consulta de Boleta Oficial, entrega de tareas, envío de comprobantes y mensajería escolar.

4. **Validación Estricta de Calificaciones**:
   - Rango numérico estricto entre 0 y 20.
   - Lista blanca de campos permitidos (`cuaderno`, `tareas`, `participacion`, `actitud`, `examenMensual`, `examenBimestral`).
   - Cálculo pedagógico proporcional: los registros calculan promedios parciales sin penalizar con ceros.

5. **Cabeceras de Seguridad HTTP**:
   - `X-Frame-Options: SAMEORIGIN` (Protección contra Clickjacking).
   - `X-Content-Type-Options: nosniff` (Protección contra MIME sniffing).
   - `Referrer-Policy: strict-origin-when-cross-origin`.
   - `X-XSS-Protection: 1; mode=block`.
   - `Permissions-Policy`.

---

## 📋 Roles del Sistema y Acceso de Prueba

El sistema implementa control de acceso basado en roles (RBAC):

| Rol | Descripción | Permisos |
| :--- | :--- | :--- |
| **Director** | Gestión institucional | Nóminas, cursos, auditoría y reportes generales |
| **Auxiliar** | Asistencia y disciplina | Registro de asistencia diaria y comunicados |
| **Docente** | Registro académico | Calificaciones, aula virtual y asistencias de curso |
| **Estudiante** | Portal del alumno | Boleta de notas, tareas y comunicados |

*Para entornos de desarrollo, ejecute las migraciones y cree usuarios mediante Prisma Studio o los scripts de seed incluidos.*

---

## 🗄️ Estructura del Proyecto

```text
vecol/
├── package.json             # Scripts de arranque y compilación del monorepo
├── docker-compose.yml       # Configuración para base de datos PostgreSQL opcional
├── .env.example             # Plantilla de variables de entorno
├── README.md                # Documentación del proyecto
└── apps/
    └── web/                 # Aplicación Next.js 14 (App Router)
        ├── .env.example     # Plantilla de entorno local
        ├── prisma/
        │   └── schema.prisma # Esquema de base de datos multi-colegio
        ├── src/
        │   ├── app/         # Páginas, layout y server actions
        │   ├── components/  # Vistas por rol y Boleta Oficial imprimible
        │   └── lib/         # Autenticación criptográfica y lógica de negocio
        └── tests/           # Suite de pruebas automatizadas
```
# Force deploy
