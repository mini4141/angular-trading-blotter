# Built from the repo root after `nx build simulator` (a single esbuild bundle, no node_modules).
FROM node:22.21-alpine
WORKDIR /app
ENV NODE_ENV=production NODE_OPTIONS=--max-old-space-size=256
COPY dist/apps/simulator/main.js ./
USER node
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=6 CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "main.js"]
