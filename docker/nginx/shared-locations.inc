# Locations of both servers (default.conf and client.conf). Not named *.conf, so nginx does not load it on its own.

# Never expose dotfiles (.git, .env, .htaccess, ...), even under an allowed path
location ~ /\.(?!well-known/) {
    deny all;
}

location = /api {
    return 301 /api/;
}

# API: every /api/ request is handed to the PHP front controller. The original REQUEST_URI is
# preserved so Symfony strips the /api base itself and routes match the old Silex URLs.
location ^~ /api/ {
    include fastcgi_params;
    fastcgi_param SCRIPT_FILENAME /var/www/html/api/index.php;
    fastcgi_param SCRIPT_NAME /api/index.php;
    fastcgi_pass php:9000;
}
