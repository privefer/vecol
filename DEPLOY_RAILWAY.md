# 🚀 Guía de Despliegue en Railway - VECOL

**Versión:** 2.5  
**Plataforma:** Railway.app  
**Base de datos:** PostgreSQL (Railway)  
**Usuarios máximos:** 10 (plan gratuito)  
**Tiempo estimado:** 15-20 minutos

---

## 📋 Prerrequisitos

1. **Cuenta en Railway** - https://railway.app (gratis con $5/mes crédito)
2. **Repositorio GitHub** - Código subido a GitHub
3. **Variables de entorno listas** - Ver `.env.production.template`

---

## 🗄️ Paso 1: Crear Proyecto y Base de Datos en Railway

### 1.1 Crear nuevo proyecto
1. Ir a https://railway.app/dashboard
2. Click **"New Project"**
3. Seleccionar **"Empty Project"**
4. Nombre: `vecol-test`

### 1.2 Agregar PostgreSQL
1. En el proyecto, click **"+ New"**
2. Seleccionar **"Database"** → **"PostgreSQL"**
3. Esperar a que se aprovisionene (1-2 min)
4. Click en la base de datos → **Variables** → Copiar `DATABASE_URL`

---

## 🔧 Paso 2: Configurar Variables de Entorno

En el proyecto (pestaña **Variables**), agregar:

```bash
# Base de datos (se auto-llena al agregar PostgreSQL)
DATABASE_URL=postgresql://user:pass@host:port/db?schema=public

# Generar con: openssl rand -hex 32
SESSION_SECRET=tu_clave_secreta_de_64_caracteres_aqui

# Producción
NODE_ENV=production
COOKIE_SECURE=true
PORT=3000

# URL pública (cambiar después del deploy)
NEXT_PUBLIC_APP_URL=https://vecol-test.up.railway.app

# Colegio
COLEGIO_SLUG=virgen-del-carmen
COLEGIO_NOMBRE=I.E.P. Virgen del Carmen
COLEGIO_LEMA=El líder no nace, se hace; Institución Educativa Privada Virgen del Carmen, siempre un paso adelante
COLEGIO_DIRECCION=Av. Víctor Malásquez Mz. I Lote 2 – Pachacámac
COLEGIO_TELEFONO=946560837
COLEGIO_EMAIL=ivc_167@hotmail.com
COLEGIO_COLOR_PRINCIPAL=#7A4B29
COLEGIO_COLOR_SECUNDARIO=#E8C28A

# CRON para suspensión automática (generar clave segura)
CRON_SECRET=clave_secreta_para_cron_job_32_chars

# Opcional: Storage para vouchers (S3, Cloudinary, etc.)
# AWS_S3_BUCKET=
# AWS_S3_REGION=
# AWS_ACCESS_KEY_ID=
# AWS_SECRET_ACCESS_KEY=
```

---

## 🐳 Paso 3: Desplegar desde GitHub

### 3.1 Conectar repositorio
1. En Railway, click **"+ New"** → **"GitHub Repo"**
2. Seleccionar tu repositorio `vecol`
3. Configurar:
   - **Root Directory**: `/` (raíz del monorepo)
   - **Dockerfile Path**: `Dockerfile`
4. Click **"Deploy Now"**

### 3.2 Verificar build
El build tarda ~3-5 minutos. Ver logs para confirmar:
- ✅ `prisma generate` exitoso
- ✅ `next build` exitoso
- ✅ `prisma migrate deploy` ejecutado
- ✅ Servidor iniciado en puerto 3000

---

## 🌱 Paso 4: Ejecutar Seed Inicial

Una vez desplegado, en la pestaña **Variables** del servicio web:

1. Agregar temporalmente: `RUN_SEED=true`
2. En **Settings** → **Deploy** → **"Redeploy"**
3. Ver logs para confirmar:
   ```
   🌱 Iniciando seed de producción...
   ✅ Colegio creado: I.E.P. Virgen del Carmen
   ✅ Periodo 2026 creado y activado
   ✅ 4 Bimestres creados
   ✅ 11 grados y secciones creados
   ✅ 11 configuraciones de mensualidad creadas
   ✅ Seed de producción completado exitosamente!
   ```
4. **Quitar** `RUN_SEED=true` y redeploy

> **Alternativa**: Usar Railway CLI localmente:
> ```bash
> railway login
> railway link
> railway run --service=web "cd apps/web && npx prisma migrate deploy && node prisma/seed-production.js"
> ```

---

## 👥 Paso 5: Crear Usuarios de Prueba (Máx 10)

### Opción A: Via Panel Director (Recomendado)
1. Acceder a `https://tu-app.up.railway.app`
2. Login: **Directora** → `1000` / `1000`
3. Ir a **"Tesorería / Pagos"** → Verificar 11 mensualidades
4. Ir a **"Plana Docente & Aulas"** → Verificar docentes
5. Crear usuarios necesarios (máx 10 total)

### Opción B: Script SQL directo
```bash
# Conectar a BD via Railway CLI
railway connect postgresql

# Ejecutar inserts para usuarios de prueba
```

---

## ⏰ Paso 6: Configurar Cron Job Automático

### 6.1 En Railway (Cron Jobs nativo)
1. En el servicio web, pestaña **"Cron Jobs"**
2. Click **"+ New Cron Job"**
3. Configurar:
   - **Name**: `Suspensión Automática Mensual`
   - **Schedule**: `5 0 6 * *` (Día 6 a las 00:05 UTC = 19:05 Lima día anterior)
   - **Command**: `curl -X GET https://tu-app.up.railway.app/api/cron/suspension -H "Authorization: Bearer $CRON_SECRET"`

> **Nota**: Railway usa UTC. Para ejecutar día 6 a las 00:05 America/Lima:
> - Lima = UTC-5 (horario estándar) / UTC-4 (horario verano)
> - Usar `5 5 6 * *` para 00:05 Lima (UTC-5)

### 6.2 Alternativa: GitHub Actions (Más confiable)
Crear `.github/workflows/suspension-cron.yml`:

```yaml
name: Suspensión Automática Mensual
on:
  schedule:
    - cron: '5 5 6 * *'  # Día 6 a las 00:05 America/Lima (UTC-5)
  workflow_dispatch:  # Permite ejecución manual

jobs:
  suspension:
    runs-on: ubuntu-latest
    steps:
      - name: Ejecutar suspensión
        run: |
          curl -X GET https://tu-app.up.railway.app/api/cron/suspension \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}"
        env:
          CRON_SECRET: ${{ secrets.CRON_SECRET }}
```

En GitHub: **Settings** → **Secrets** → **Actions** → `CRON_SECRET`

---

## ✅ Paso 7: Verificación Post-Despliegue

### Checklist funcional:

| Función | Test | Usuario |
|---------|------|---------|
| Login Director | `1000` / `1000` | Director |
| Panel Tesorería | Ver 11 mensualidades + filtros | Director |
| Aprobar pago | Click "Aprobar" → Historial | Director |
| Rechazar pago | Click "Rechazar" + motivo | Director |
| Login Alumno | `2026` / `2026` | Alumno |
| Cronograma pagos | Ver 5 estados visuales | Alumno |
| Registrar pago | Subir voucher + operación | Alumno |
| Health check | `GET /api/health` | Público |
| Cron suspensión | `GET /api/cron/suspension` | Cron job |

### URLs importantes:
- **App**: `https://vecol-test.up.railway.app`
- **Health**: `https://vecol-test.up.railway.app/api/health`
- **Cron**: `https://vecol-test.up.railway.app/api/cron/suspension`

---

## 💰 Costos Estimados (Plan Gratuito Railway)

| Recurso | Límite Gratis | Costo si excede |
|---------|---------------|-----------------|
| **Proyectos** | 1 | $5/mes cada uno |
| **Servicios Web** | 1 | $5/mes |
| **PostgreSQL** | 1 GB storage / 100h CPU/mes | $0.25/GB / $0.01/h |
| **Cron Jobs** | Incluido | - |
| **Ancho de banda** | 100 GB/mes | $0.10/GB |
| **Usuarios concurrentes** | ~10-20 | Scaling automático |

**Para 10 usuarios de prueba**: **$0/mes** (dentro de límites gratuitos)

---

## 🔧 Comandos Útiles Railway CLI

```bash
# Instalar CLI
npm i -g @railway/cli

# Login
railway login

# Vincular proyecto local
railway link

# Ver logs en tiempo real
railway logs --service=web

# Ejecutar comando en contenedor
railway run --service=web "cd apps/web && npx prisma studio"

# Ver variables de entorno
railway variables --service=web

# Redeploy
railway up --service=web

# Conectar a PostgreSQL
railway connect postgresql
```

---

## 🚨 Troubleshooting Común

| Error | Solución |
|-------|----------|
| `P1001: Can't reach database` | Verificar `DATABASE_URL` en Variables, redeploy |
| `Prisma Client not generated` | Agregar `postinstall: "prisma generate"` en package.json |
| `Migration failed` | `railway run "cd apps/web && npx prisma migrate deploy"` |
| `Port 3000 already in use` | Railway usa PORT env var automáticamente |
| `Cron job 401 Unauthorized` | Verificar `CRON_SECRET` coincide en Variables y Header |
| `Timezone incorrect` | Verificar `TZ=America/Lima` en Dockerfile |
| `File upload fails` | En producción usar S3; local usa volumen persistente |

---

## 📞 Soporte y Próximos Pasos

### Para escalar a producción:
1. **Dominio personalizado**: Settings → Domains → `vecol.edu.pe`
2. **SSL/TLS**: Automático en Railway
3. **Backups**: PostgreSQL → Backups → Daily (gratis)
4. **Monitoring**: Integrar Sentry, LogRocket
5. **CDN**: Cloudflare frente a Railway

### Archivos de configuración creados:
- `Dockerfile` - Multi-stage build optimizado
- `railway.json` - Configuración Railway
- `.dockerignore` - Exclusiones para build
- `apps/web/prisma/seed-production.js` - Seed producción
- `apps/web/src/app/api/health/route.ts` - Health check
- `apps/web/src/app/api/cron/suspension/route.ts` - Cron suspensión
- `.env.production.template` - Template variables

---

## ✅ Checklist Final Pre-Entrega

- [ ] Repositorio en GitHub con código actualizado
- [ ] Proyecto Railway creado con PostgreSQL
- [ ] Variables de entorno configuradas (incluyendo `SESSION_SECRET`, `CRON_SECRET`)
- [ ] Deploy exitoso (build + start)
- [ ] Seed ejecutado (colegio, periodos, mensualidades)
- [ ] Health check responde 200 OK
- [ ] Login Director funciona (`1000`/`1000`)
- [ ] Panel Tesorería muestra 11 mensualidades
- [ ] Login Alumno funciona (`2026`/`2026`)
- [ ] Cron job configurado y probado manualmente
- [ ] URLs de acceso documentadas
- [ ] Credenciales de prueba seguras documentadas

---

**¡Despliegue completado!** 🎓

**URL de prueba**: `https://vecol-test.up.railway.app`  
**Credenciales demo**: Ver tabla en sección Paso 5