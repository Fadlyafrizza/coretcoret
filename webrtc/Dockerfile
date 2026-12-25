FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY src ./src

ENV SIGNALING_HOST=0.0.0.0
ENV SIGNALING_PORT=4000
EXPOSE 4000

CMD ["bun", "run", "src/server.ts"]
