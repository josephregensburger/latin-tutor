FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY lib/package.json lib/
RUN npm ci
COPY lib lib

FROM dependencies AS web
COPY apps/web apps/web
EXPOSE 3000
CMD ["npm", "run", "dev", "-w", "apps/web", "--", "--hostname", "0.0.0.0", "--port", "3000"]

FROM dependencies AS api
COPY apps/api apps/api
COPY prisma.config.ts ./
COPY services/db/prisma services/db/prisma
COPY migrations migrations
RUN npm run db:generate
EXPOSE 3001
CMD ["npm", "run", "dev", "-w", "apps/api", "--", "--hostname", "0.0.0.0", "--port", "3001"]
