<?php
// Run from a trusted terminal. This never reads data from the local MySQL server.
declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require __DIR__.'/cloud.php';
try {
    $db = hostedDb();
    $sql = file_get_contents(__DIR__.'/accounts.sql')."\n".file_get_contents(__DIR__.'/nutrition.sql');
    // The hosting provider owns the database and its user accounts.
    $sql = preg_replace('/^(?:CREATE DATABASE|USE |CREATE USER|GRANT |--).*$/m', '', $sql);
    foreach (explode(';', $sql) as $statement) {
        if (trim($statement) !== '') $db->exec($statement);
    }
    $db->exec('CREATE TABLE IF NOT EXISTS fittrack_sessions (
        token CHAR(64) PRIMARY KEY,
        payload BLOB NOT NULL,
        expires BIGINT NOT NULL,
        INDEX by_expiry(expires)
    )');
    $sessions = new AccountSessions();
    $id = bin2hex(random_bytes(32));
    $sessions->write($id, 'connection-test');
    if ($sessions->read($id) !== 'connection-test') throw new RuntimeException();
    $sessions->destroy($id);
    echo 'MySQL ready. Starter foods: '.$db->query("SELECT COUNT(*) FROM foods WHERE owner_id='shared'")->fetchColumn().PHP_EOL;
} catch (Throwable $error) {
    fwrite(STDERR, "MySQL setup failed. Check TLS, database access and table permissions. Code: ".$error->getCode().PHP_EOL);
    exit(1);
}
