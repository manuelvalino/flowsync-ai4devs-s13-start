# Imagen de la API. Aquí no hay ninguna variable de entorno con valor: la
# configuración entra al arrancar el contenedor, no al construir la imagen.

# --- construcción: todas las dependencias y compilación a build/ -------------
FROM node:24-alpine AS build
WORKDIR /app

# Los manifiestos primero: `npm ci` solo se repite si cambian.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# --- final: solo build/ y sus dependencias de producción ---------------------
FROM node:24-alpine
WORKDIR /app

# build/ ya trae su package.json y su package-lock.json.
COPY --from=build /app/build ./

# Se conserva `pino-pretty` (dependencia de desarrollo y a la vez opcional del
# framework), que config/logger.ts importa cuando NODE_ENV no es production.
# Por eso no se añade `--omit=optional`.
RUN npm ci --omit=dev && npm cache clean --force

USER node
EXPOSE 3333
CMD ["node", "bin/server.js"]
