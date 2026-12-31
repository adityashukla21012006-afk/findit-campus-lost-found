# Stage 1: Use a lightweight Node.js Alpine image to build the React/Vite bundle.
FROM node:22-alpine AS build

# Set the working directory for installing packages and compiling assets.
WORKDIR /app

# Copy package manifests first to leverage Docker layer caching for dependencies.
COPY package.json package-lock.json ./

# Install exact locked dependencies reproducibly.
RUN npm ci

# Copy the remaining frontend source code and public assets.
COPY . .

# Compile the production static bundle into /app/dist.
RUN npm run build

# Stage 2: Serve compiled static files using a minimal Nginx Alpine image.
FROM nginx:1.27-alpine

# Install custom Nginx config (SPA fallback, /api reverse proxy, /health, security headers).
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy only the built static bundle from Stage 1 (excludes Node.js and node_modules).
COPY --from=build /app/dist /usr/share/nginx/html

# Document the HTTP port served inside the container.
EXPOSE 80
