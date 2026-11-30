# Build del frontend Pixecodex
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci
COPY . .

ARG VITE_CATALOGO_URL=http://localhost:8081
ARG VITE_COMPRAS_URL=http://localhost:8082
ARG VITE_INVENTARIOS_URL=http://localhost:8083
ARG VITE_VENTAS_URL=http://localhost:8084
ARG VITE_IDENTIDAD_URL=http://localhost:8085
ARG VITE_REPORTES_URL=http://localhost:8086

ENV VITE_CATALOGO_URL=${VITE_CATALOGO_URL} \
    VITE_COMPRAS_URL=${VITE_COMPRAS_URL} \
    VITE_INVENTARIOS_URL=${VITE_INVENTARIOS_URL} \
    VITE_VENTAS_URL=${VITE_VENTAS_URL} \
    VITE_IDENTIDAD_URL=${VITE_IDENTIDAD_URL} \
    VITE_REPORTES_URL=${VITE_REPORTES_URL}

RUN npm run build

# Servir la SPA con fallback para rutas de React Router
FROM nginx:alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
