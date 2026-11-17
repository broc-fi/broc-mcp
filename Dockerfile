# Stage 1: Build TypeScript
FROM node:22-slim AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY tsconfig.json ./
COPY scripts ./scripts
COPY src ./src
RUN npm run build

# Stage 2: Lean Cloud Run production image
FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV BROC_DISABLE_LOCAL_FILE_READ=1

COPY package.json package-lock.json* ./
RUN npm install --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY .claude-plugin ./.claude-plugin
COPY .codex-plugin ./.codex-plugin
COPY skills ./skills
COPY agents ./agents

EXPOSE 8080
CMD ["node", "dist/http.js"]
