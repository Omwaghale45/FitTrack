<?php
// Production connections use the database service's TLS endpoint.
function hostedDb(): PDO
{
    static $connection;
    if ($connection) return $connection;
    // Railway encrypts traffic inside a project with WireGuard. Never use this
    // connection path for an external or public database endpoint.
    if (getenv('RAILWAY_PROJECT_ID') && getenv('MYSQLHOST')) {
        $host = getenv('MYSQLHOST');
        $database = getenv('MYSQLDATABASE');
        if (!preg_match('/^[a-z0-9-]+\.railway\.internal$/D', $host)
            || !preg_match('/^[a-zA-Z0-9_-]+$/D', $database)) {
            throw new RuntimeException('Expected a Railway private MySQL endpoint');
        }
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
            $host, (int)(getenv('MYSQLPORT') ?: 3306), $database);
        return $connection = new PDO($dsn, getenv('MYSQLUSER'), getenv('MYSQLPASSWORD'), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_TIMEOUT => 8,
        ]);
    }
    $config = json_decode(getenv('FITTRACK_MYSQL') ?: '{}', true, 16, JSON_THROW_ON_ERROR);
    if (empty($config['host'])) throw new RuntimeException('Missing database configuration');
    $ca = $config['ca'] ?? '';
    if ($ca) {
        $caFile = tempnam(sys_get_temp_dir(), 'mysql-ca-');
        file_put_contents($caFile, $ca);
        register_shutdown_function(static fn() => unlink($caFile));
    } else {
        $caFile = ini_get('openssl.cafile') ?: openssl_get_cert_locations()['default_cert_file'];
        foreach (['/etc/pki/tls/certs/ca-bundle.crt','/etc/ssl/certs/ca-certificates.crt'] as $file) {
            if (is_file($file)) $caFile = $file;
        }
    }
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $config['host'], $config['port'], $config['database']);
    $connection = new PDO($dsn, $config['user'], $config['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_TIMEOUT => 8,
        PDO::MYSQL_ATTR_SSL_CA => $caFile,
        PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT => true,
    ]);
    if (!$connection->query("SHOW SESSION STATUS LIKE 'Ssl_cipher'")->fetchColumn(1)) {
        throw new RuntimeException('Encrypted database connection required');
    }
    return $connection;
}

// Vercel requests can run on different machines. Keep sessions in MySQL.
final class AccountSessions implements SessionHandlerInterface, SessionUpdateTimestampHandlerInterface
{
    public function open(string $path, string $name): bool { return true; }
    public function close(): bool { return true; }

    public function read(string $id): string {
        $query = hostedDb()->prepare('SELECT payload FROM fittrack_sessions WHERE token=? AND expires>UNIX_TIMESTAMP()');
        $query->execute([hash('sha256', $id)]);
        return (string)$query->fetchColumn();
    }
    public function validateId(string $id): bool { return $this->read($id) !== ''; }
    public function write(string $id, string $data): bool {
        $sql = 'INSERT INTO fittrack_sessions(token,payload,expires) VALUES(?,?,?)
            ON DUPLICATE KEY UPDATE payload=?,expires=?';
        $expires = time()+7200;
        return hostedDb()->prepare($sql)->execute([hash('sha256',$id),$data,$expires,$data,$expires]);
    }
    public function updateTimestamp(string $id, string $data): bool {
        return hostedDb()->prepare('UPDATE fittrack_sessions SET expires=? WHERE token=?')
            ->execute([time()+7200,hash('sha256',$id)]);
    }
    public function destroy(string $id): bool {
        return hostedDb()->prepare('DELETE FROM fittrack_sessions WHERE token=?')
            ->execute([hash('sha256',$id)]);
    }
    public function gc(int $max_lifetime): int {
        return hostedDb()->exec('DELETE FROM fittrack_sessions WHERE expires<=UNIX_TIMESTAMP()');
    }
}

