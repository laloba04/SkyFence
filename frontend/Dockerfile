FROM node:20-alpine AS build
WORKDIR /app
COPY --chown=node:node package*.json ./
RUN npm install
COPY --chown=node:node . .
RUN npm run build

FROM node:20-alpine
# npm solo hace falta para instalar serve: fuera de la imagen final, sus
# dependencias vulnerables tampoco llegan
RUN npm install -g serve \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
WORKDIR /app
COPY --from=build --chown=node:node /app/dist ./dist
USER node
EXPOSE 8080
CMD ["serve", "-s", "dist", "-l", "8080"]
