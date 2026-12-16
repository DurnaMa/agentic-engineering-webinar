# Build context: project-tres/. Builds the game and packs it into Caddy.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
# All tsconfig files: tsconfig.json references each of them and the build fails if one is missing.
COPY index.html vite.config.ts tsconfig*.json ./
COPY public ./public
COPY src ./src
# Public values only (they end up in the browser anyway). Never pass the secret key here.
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_GAME_SERVER_URL
RUN test -n "$VITE_SUPABASE_URL" && test -n "$VITE_SUPABASE_PUBLISHABLE_KEY" \
      && test -n "$VITE_GAME_SERVER_URL" && npx vite build

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
