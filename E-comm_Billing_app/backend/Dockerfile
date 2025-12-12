FROM node:18-alpine
# install curl for healthchecks
RUN apk add --no-cache curl
WORKDIR /usr/src/app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY src ./src
EXPOSE 4000
CMD ["node","src/index.js"]
