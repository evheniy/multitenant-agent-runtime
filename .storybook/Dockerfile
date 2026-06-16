FROM node:24-alpine AS build

WORKDIR /app
COPY . .
RUN corepack enable
RUN yarn install --immutable
RUN yarn build


FROM node:24-alpine AS runtime


RUN corepack enable
RUN npm install -g @vyriy/static

WORKDIR /app
COPY --chown=node:node --from=build /app/storybook-static .

ENV HOST=0.0.0.0
ENV PORT=6006

USER node

EXPOSE 6006

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/" || exit 1

CMD ["vs", "."]
