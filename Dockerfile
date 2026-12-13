# Dockerfile para despliegue en Railway/Render/Fly.io
# Multi-stage build optimizado para monorepo con workspaces

# ============================================
# STAGE 1: Base & Dependencies
# ============================================
FROM node:20-alpine AS base

# Instalar dependencias del sistema necesarias para Prisma
RUN apk add --no-cache \
    openssl \
    libc6-compat

WORKDIR /app

# Copiar todos los package.json para aprovechar cache de capas
COPY package*.json ./
COPY apps/web/package*.json ./apps/web/
COPY apps/api/package*.json ./apps/api/
COPY packages/database/package*.json ./packages/database/

# Instalar dependencias del monorepo (incluyendo devDependencies para build)
RUN npm ci --workspaces --include-workspace-root

# ============================================
# STAGE 2: Generate Prisma Client
# ============================================
FROM base AS prisma-generate

WORKDIR /app

# Copiar schemas de Prisma
COPY apps/web/prisma ./apps/web/prisma/
COPY packages/database/schema.prisma ./packages/database/schema.prisma

# Generar Prisma Client para ambos proyectos
RUN cd apps/web && npx prisma generate
RUN cd packages/database && npx prisma generate

# ============================================
# STAGE 3: Build Application
# ============================================
FROM prisma-generate AS builder

WORKDIR /app

# Copiar código fuente completo
COPY . .

# Build de la aplicación Next.js
RUN cd apps/web && npm run build

# ============================================
# STAGE 4: Production Runtime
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
COPY --from=builder /app/packages/database/schema.prisma ./packages/database/schema.prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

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
CMD ["sh", "-c", "cd /app/apps/web && npx prisma migrate deploy && node server.js"]