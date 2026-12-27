# Stap 1: de app bouwen
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stap 2: een kleine Node-server die de app serveert en de koppeling met je partner regelt.
# Geen extra pakketten: alleen Node zelf.
FROM node:22-alpine
WORKDIR /kompas
ENV NODE_ENV=production PORT=8080 DATA_DIR=/data STATIC_DIR=/kompas/dist
COPY server/server.mjs ./server.mjs
COPY --from=build /app/dist ./dist
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=60s --timeout=5s CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1
CMD ["node", "server.mjs"]
