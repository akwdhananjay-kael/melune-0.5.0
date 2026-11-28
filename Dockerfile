# Melune server + web app. Build:  docker build -t melune .
# No npm dependencies: the image is the Node runtime plus this repository's server/ and the built web app.
FROM node:22-slim AS build
WORKDIR /src
COPY build.mjs ./
COPY *.js *.css *.html ./
COPY shared ./shared
COPY pwa ./pwa
RUN node build.mjs

FROM node:22-slim
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8787 \
    MELUNE_DB_PATH=/data/melune.db \
    MELUNE_STATIC_DIR=/app/web
WORKDIR /app
COPY server ./server
COPY --from=build /src/dist ./web
RUN rm -f web/artifact.html && mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/v1/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "--no-warnings", "server/index.js"]
