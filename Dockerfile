# Dockerfile para despliegue en Railway/Render/Fly.io
# Multi-stage build de la aplicación web (apps/web)

# ============================================
# STAGE 1: Base & Dependencies
# ============================================
FROM node:20-alpine AS base

RUN apk add --no-cache \
    openssl \
    libc6-compat \
    python3 \
    make \
    g++

WORKDIR /app/apps/web

# Install only the web app (it has its own package-lock.json)
COPY apps/web/package*.json ./
# postinstall runs `prisma generate`, so the schema must exist before npm ci
COPY apps/web/prisma ./prisma
RUN npm ci

# ============================================
# STAGE 2: Build Application
# ============================================
FROM base AS builder

WORKDIR /app/apps/web

COPY apps/web ./

RUN npx prisma generate
RUN npm run build

# ============================================
# STAGE 3: Production Runtime
# ============================================
FROM node:20-alpine AS runner

# Instalar runtime dependencies
RUN apk add --no-cache \
    openssl \
    libc6-compat \
    tzdata

# Configurar zona horaria America/Lima
ENV TZ=America/Lima
RUN ln -snf /usr/share/zoneinfo/$TZ /etc/localtime && echo $TZ > /etc/timezone

WORKDIR /app

ENV NODE_ENV=production

# Crear usuario no-root para seguridad
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copiar archivos necesarios desde builder (output standalone)
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder /app/apps/web/.next/standalone ./apps/web/
COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /app/apps/web/prisma ./apps/web/prisma
COPY --from=builder /app/apps/web/node_modules/.prisma ./apps/web/node_modules/.prisma
COPY --from=builder /app/apps/web/node_modules/@prisma ./apps/web/node_modules/@prisma
COPY --from=builder /app/apps/web/node_modules/prisma ./apps/web/node_modules/prisma

# Crear directorio para base de datos y uploads
RUN mkdir -p /app/data /app/uploads && chown -R nextjs:nodejs /app/data /app/uploads

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

# Comando de inicio: migraciones + servidor
CMD ["sh", "-c", "cd /app/apps/web && node node_modules/prisma/build/index.js migrate deploy && node server.js"]