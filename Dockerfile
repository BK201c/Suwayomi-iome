FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine AS runtime

COPY docker/nginx.conf.template /etc/nginx/suwayomi.conf.template
COPY docker/05-suwayomi-proxy.sh /docker-entrypoint.d/05-suwayomi-proxy.sh

RUN sed -i 's/\r$//' /docker-entrypoint.d/05-suwayomi-proxy.sh \
    && chmod +x /docker-entrypoint.d/05-suwayomi-proxy.sh

COPY --from=builder /app/build /usr/share/nginx/html

ENV SUWAYOMI_SERVER_URL=http://suwayomi:4567

EXPOSE 80
