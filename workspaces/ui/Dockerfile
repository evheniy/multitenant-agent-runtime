FROM node:24-alpine AS build

WORKDIR /app
COPY . .
RUN corepack enable
RUN yarn install --immutable
RUN sh workspaces/ui/bin/build.sh


FROM node:24-alpine AS runtime

RUN npm install -g @vyriy/static

WORKDIR /app
COPY --chown=node:node --from=build /app/dist/ui .

ENV HOST=0.0.0.0
ENV PORT=3000

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/" || exit 1

CMD ["vs", "."]
