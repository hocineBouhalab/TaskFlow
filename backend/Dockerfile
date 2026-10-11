FROM node:20-alpine as deps
WORKDIR /app

COPY package*.json prisma ./

RUN npm ci

FROM node:20-alpine as builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npx prisma generate
RUN npm run build

RUN npm prune --production

FROM node:20-alpine as runner
WORKDIR /app

ENV NODE_ENV=production

USER node

COPY --chown=node:node package*.json ./
COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node --from=builder /app/prisma ./prisma

EXPOSE 5000

CMD ["node", "dist/server.js"]
