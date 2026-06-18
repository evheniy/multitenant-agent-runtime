FROM node:24-slim AS build

WORKDIR /app
COPY . .
RUN corepack enable
RUN yarn install --immutable
RUN yarn build:sandbox

FROM node:24-alpine AS runtime

WORKDIR /sandbox
COPY --from=build /app/dist/sandbox/cli.js /sandbox/cli.js

USER node
CMD ["node", "/sandbox/cli.js"]
