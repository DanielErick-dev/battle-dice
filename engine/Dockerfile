# Built from the repository root: the rules are the frontend's own files.
FROM node:26-slim AS build
WORKDIR /repo/engine
COPY engine/package.json engine/package-lock.json ./
RUN npm ci
COPY engine/ ./
COPY frontend/src /repo/frontend/src
RUN npm run build

FROM node:26-slim
COPY --from=build /repo/engine/dist/server.mjs /app/server.mjs
USER node
ENV HOST=0.0.0.0 PORT=4100
EXPOSE 4100
CMD ["node", "/app/server.mjs"]
