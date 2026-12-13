# Stage 1: установка зависимостей и сборка фронтенда
FROM node:22-alpine AS build

WORKDIR /workspace
RUN npm install --global pnpm@10.34.9

# Сначала манифесты — слой кэшируется, пока не менялись зависимости
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/frontend/package.json ./apps/frontend/
COPY packages/ui/package.json ./packages/ui/
COPY packages/schemas/package.json ./packages/schemas/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY packages/typescript-config/package.json ./packages/typescript-config/
RUN pnpm install --frozen-lockfile --ignore-scripts

# Затем исходники
COPY . .

ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=${VITE_API_URL}
RUN pnpm --filter frontend build

# Stage 2: только рантайм — раздача статики через Caddy
FROM caddy:2-alpine AS runtime
COPY configs/docker/frontend/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /workspace/apps/frontend/dist /srv
EXPOSE 80