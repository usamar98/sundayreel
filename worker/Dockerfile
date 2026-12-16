FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core ca-certificates && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production FFMPEG_PATH=/usr/bin/ffmpeg FFPROBE_PATH=/usr/bin/ffprobe REEL_MODE=cloud
WORKDIR /srv
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY worker ./worker
COPY lib ./lib
COPY tsconfig.json ./
USER node
CMD ["node_modules/.bin/tsx","worker/main.ts"]
