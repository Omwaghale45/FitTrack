<?php
declare(strict_types=1);
define('HOSTED', true);
ini_set('display_errors', '0');
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
header('Strict-Transport-Security: max-age=31536000');
header('Cache-Control: private, no-store');
set_exception_handler(function(Throwable $error) {
    http_response_code(503);
    error_log('FitTrack-IWT: '.get_class($error).' code '.$error->getCode());
    echo 'Account service temporarily unavailable. Please try again later.';
});
require dirname(__DIR__).'/cloud.php';
require dirname(__DIR__).'/index.php';
