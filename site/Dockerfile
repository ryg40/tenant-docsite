# The site image: a standalone Next.js build that runs as a non-root user.
FROM node:24.22.1-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:24.22.1-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
# git gives the date of the last update of a docs page (lib/updated.ts). It only reads the docs checkout.
RUN apk add --no-cache git
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/server-guard.cjs ./server-guard.cjs
USER node
EXPOSE 3000
CMD ["node", "--require", "./server-guard.cjs", "server.js"]
# The commit of the build, as the label org.opencontainers.image.revision. Last, so a new commit keeps the layer cache.
# A tree with uncommitted changes: the label names the base commit only. See README.md, "Start and stop the stack".
ARG IMAGE_REVISION=unknown
LABEL org.opencontainers.image.revision=$IMAGE_REVISION
