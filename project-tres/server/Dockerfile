# Build context: project-tres/ (the server shares the game rules from src/game).
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY src/game ./src/game
COPY src/multiplayer ./src/multiplayer
COPY src/pacing ./src/pacing
COPY server/src ./server/src
RUN npx esbuild server/src/main.ts --bundle --platform=node --target=node24 --format=esm \
      --outfile=server/dist/main.mjs \
      --banner:js="import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);"

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/server/dist/main.mjs ./main.mjs
# Runs as the unprivileged "node" user that the official image provides.
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8787/health || exit 1
CMD ["node", "main.mjs"]
