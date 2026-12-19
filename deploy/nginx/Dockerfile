# The two static builds as the Azure static website serves them: shell at /, order ticket at /order-ticket/.
FROM nginx:1.27-alpine
COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY dist/apps/shell/ /usr/share/nginx/html/
COPY dist/apps/order-ticket/ /usr/share/nginx/html/order-ticket/
