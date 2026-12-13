# Stage 1: установка зависимостей и сборка workspace-пакетов
FROM node:22-alpine AS build

WORKDIR /workspace
RUN npm install --global pnpm@10.34.9

# Сначала манифесты — слой кэшируется, пока не менялись зависимости
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/backend/package.json ./apps/backend/
COPY apps/frontend/package.json ./apps/frontend/
COPY packages/database/package.json ./packages/database/
COPY packages/schemas/package.json ./packages/schemas/
COPY packages/ui/package.json ./packages/ui/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY packages/typescript-config/package.json ./packages/typescript-config/
RUN pnpm install --frozen-lockfile --ignore-scripts

# Затем исходники
COPY . .
RUN pnpm --filter backend build

# Stage 2: только рантайм — собранный dist и node_modules с прод-зависимостями
FROM node:22-alpine AS runtime

WORKDIR /workspace
RUN npm install --global pnpm@10.34.9

COPY --from=build /workspace/pnpm-lock.yaml /workspace/pnpm-workspace.yaml /workspace/package.json ./
COPY --from=build /workspace/apps/backend/package.json ./apps/backend/
COPY --from=build /workspace/packages/database/package.json ./packages/database/
COPY --from=build /workspace/packages/schemas/package.json ./packages/schemas/
COPY --from=build /workspace/packages/ui/package.json ./packages/ui/
COPY --from=build /workspace/packages/eslint-config/package.json ./packages/eslint-config/
COPY --from=build /workspace/packages/typescript-config/package.json ./packages/typescript-config/
RUN pnpm install --frozen-lockfile --ignore-scripts --prod

COPY --from=build /workspace/apps/backend/dist ./apps/backend/dist

USER node
EXPOSE 3000
CMD ["node", "apps/backend/dist/serve.js"]