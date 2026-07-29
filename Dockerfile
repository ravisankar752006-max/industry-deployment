# Multi-Stage Dockerfile for High-Performance Cloud Deployment
# Stage 1: Build Dependencies
FROM node:20-alpine AS dependencies
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# Stage 2: Final Production Environment
FROM node:20-alpine AS runner
WORKDIR /app

# Environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Create non-root system user for container security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S clouduser -u 1001 -G nodejs

# Copy dependencies and application code
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .

# Set owner permissions
RUN chown -R clouduser:nodejs /app

# Switch to non-root user
USER clouduser

# Expose application port
EXPOSE 3000

# Native Docker Healthcheck
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000/healthz || exit 1

# Start Application
CMD ["node", "server.js"]
