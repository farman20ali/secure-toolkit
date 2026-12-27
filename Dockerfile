FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ENV VITE_BASE_PATH=/
RUN npm run build

FROM nginx:1.27-alpine AS runtime
ARG APP_VERSION=0.1.2
LABEL org.opencontainers.image.title="Secure Toolkit" \
      org.opencontainers.image.description="Privacy-first security laboratory and developer IT toolkit (50+ local-first utilities, zero telemetry)" \
      org.opencontainers.image.version="${APP_VERSION}" \
      org.opencontainers.image.authors="alienhub" \
      org.opencontainers.image.url="https://hub.docker.com/r/alienhub/secure-toolkit" \
      org.opencontainers.image.source="https://github.com/farman20ali/secure-toolkit" \
      org.opencontainers.image.licenses="MIT"
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
