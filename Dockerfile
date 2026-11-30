FROM node:22-alpine AS builder

WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

FROM nginx:alpine AS runtime

COPY docker/nginx.conf.template /etc/nginx/suwayomi.conf.template
COPY docker/05-suwayomi-proxy.sh /docker-entrypoint.d/05-suwayomi-proxy.sh

RUN sed -i 's/\r$//' /docker-entrypoint.d/05-suwayomi-proxy.sh \
    && chmod +x /docker-entrypoint.d/05-suwayomi-proxy.sh

COPY --from=builder /app/build /usr/share/nginx/html

ENV SUWAYOMI_SERVER_URL=http://suwayomi:4567

EXPOSE 80
