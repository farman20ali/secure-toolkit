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
      org.opencontainers.image.version="${APP_VERSION}" \
      org.opencontainers.image.authors="alienhub"
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
