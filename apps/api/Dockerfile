# MindsEYE Geo Intelligence — API image
# Build context: repository root
#   docker build -f apps/api/Dockerfile -t mindseye-api .

FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/
RUN npm ci

COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build -w packages/shared && npm run build -w apps/api

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/
RUN npm ci --omit=dev

COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/packages/shared/package.json packages/shared/package.json
COPY --from=build /app/apps/api/dist apps/api/dist
COPY apps/api/src/migrations apps/api/src/migrations

WORKDIR /app/apps/api
EXPOSE 4200

# Apply migrations then serve. DATABASE_URL/REDIS_URL/JWT_SECRET via env.
CMD ["sh", "-c", "npm run migration:run:prod && npm run start:prod"]
