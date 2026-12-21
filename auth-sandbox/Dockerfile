FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-fund --no-audit
COPY auth.ts server.ts ./
COPY public ./public
ENV NODE_ENV=production
USER node
CMD ["node", "server.ts"]
