FROM node:24-alpine AS build

WORKDIR /app
COPY . .
RUN corepack enable
RUN yarn install --immutable
RUN yarn build:worker

FROM node:24-alpine AS runtime

WORKDIR /app
COPY --chown=node:node --from=build /app/dist/worker .

ENV NODE_ENV=production
ENV TEMPORAL_ADDRESS=temporal:7233
ENV TEMPORAL_TASK_QUEUE=agent-runs
ENV TEMPORAL_NAMESPACE=default
ENV TEMPORAL_WORKFLOWS_PATH=/app/workflows.js

USER node

CMD ["node", "index.js"]
