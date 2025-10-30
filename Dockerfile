# Use official Node.js image
FROM node:22-alpine

# Set working directory
WORKDIR /app

# Allow overriding Node heap size at build time and export it so child processes inherit it.
# Default to 4GB which is usually enough for building Nest monorepos.
ARG NODE_OPTIONS="--max-old-space-size=4096"
ENV NODE_OPTIONS=${NODE_OPTIONS}

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies (use npm ci for deterministic installs when lockfile is present)
RUN npm install --legacy-peer-deps

# Copy all source code
COPY . .

# Build all apps one by one
RUN npm run build:all

# Expose port for gateway 
EXPOSE 3000

# Start all microservices concurrently in staging
CMD ["npm", "run", "start:dev"]


