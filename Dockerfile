FROM php:8.4-apache
RUN docker-php-ext-install pdo_mysql
WORKDIR /var/www
COPY accounts.sql nutrition.sql setup-cloud.php index.php cloud.php nutrition.php dashboard.php ./
COPY api/index.php html/index.php
COPY app.js diet.js profile.js style.css diet.css html/
COPY public html/public/
COPY railway-start.sh /usr/local/bin/fittrack-start
RUN sed -i 's/\r$//' /usr/local/bin/fittrack-start
CMD ["sh", "/usr/local/bin/fittrack-start"]
