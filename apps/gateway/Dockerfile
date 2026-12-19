# Built from the repo root after `nx build gateway` (the image holds the bundle and its production dependencies only).
FROM node:22.21-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY dist/apps/gateway/package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force
COPY dist/apps/gateway/ ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --retries=6 CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
CMD ["node", "main.js"]
