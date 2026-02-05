# Build stage
FROM node:20-alpine AS builder

RUN apk add --no-cache bash curl openssl

WORKDIR /app

# Install Inworld CLI globally
RUN npm install -g @inworld/cli

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm install

# Generate Prisma client
RUN npx prisma generate

# Copy source
COPY . .

# Build TypeScript
RUN npm run build

# Production stage
FROM node:20-alpine

RUN apk add --no-cache bash curl openssl

WORKDIR /app

# Install Inworld CLI globally
RUN npm install -g @inworld/cli

# Copy from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package*.json ./

# Create data directories
RUN mkdir -p data/audio data/voices data/agents

EXPOSE 5012

# Run migrations and start
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
