FROM node:24-slim AS build

WORKDIR /app
COPY . .
RUN corepack enable
RUN yarn install --immutable
RUN yarn build:worker

FROM node:24-slim AS runtime

WORKDIR /app
COPY --chown=node:node --from=build /app/dist/worker .

RUN apt-get update \
  && apt-get install -y --no-install-recommends docker.io \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV TEMPORAL_ADDRESS=temporal:7233
ENV TEMPORAL_TASK_QUEUE=agent-runs
ENV TEMPORAL_NAMESPACE=default
ENV TEMPORAL_WORKFLOWS_PATH=/app/workflows.js

# The worker has no HTTP server, so health is measured by whether the Temporal
# frontend it depends on is reachable over TCP at TEMPORAL_ADDRESS.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "import('node:net').then((net)=>{const [host,port='7233']=(process.env.TEMPORAL_ADDRESS||'temporal:7233').split(':');const socket=net.connect(Number(port),host,()=>{socket.end();process.exit(0)});socket.on('error',()=>process.exit(1));socket.setTimeout(4000,()=>{socket.destroy();process.exit(1)})})"

CMD ["node", "index.js"]
