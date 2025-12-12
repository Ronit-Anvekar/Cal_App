FROM nginx:stable-alpine
# install curl for healthchecks
RUN apk add --no-cache curl
COPY index.html /usr/share/nginx/html/index.html
COPY styles.css /usr/share/nginx/html/styles.css
COPY app.js /usr/share/nginx/html/app.js
COPY conf/default.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
