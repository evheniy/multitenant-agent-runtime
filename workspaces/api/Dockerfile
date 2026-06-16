FROM node:24-alpine AS build

WORKDIR /app
COPY . .
RUN corepack enable
RUN yarn install --immutable
RUN yarn build

FROM node:24-alpine AS runtime

WORKDIR /app
COPY --chown=node:node --from=build /app/dist/api .

ENV NODE_ENV=production
ENV PORT=4000
ENV HOST=0.0.0.0
ENV LOG_LEVEL=warn

USER node

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/healthcheck" || exit 1

CMD ["node", "index.js"]
