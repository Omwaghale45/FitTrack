<?php
declare(strict_types=1);
// Local development router. Only serve FitTrack assets directly.
if (!defined("HOSTED") && PHP_SAPI === "cli-server") {
    if (($_SERVER["HTTP_HOST"] ?? "") !== "127.0.0.1:8087") {
        http_response_code(403);
        exit();
    }
    $path = parse_url($_SERVER["REQUEST_URI"], PHP_URL_PATH);
    if (
        preg_match(
            '~^/(?:app\.js|profile\.js|diet\.js|style\.css|diet\.css|public/(?:hills\.svg|font\.woff2))$~D',
            $path,
        )
    ) {
        return false;
    }
    if (!in_array($path, ["/", "/index.php", "/index.html"], true)) {
        http_response_code(404);
        exit();
    }
}
session_name("fittrack_session");
if (defined('HOSTED')) {
    if (getenv('FITTRACK_MYSQL') || (getenv('RAILWAY_PROJECT_ID') && getenv('MYSQLHOST'))) {
        session_set_save_handler(new AccountSessions(), true);
        ini_set('session.gc_probability','1');
        ini_set('session.gc_divisor','50');
    } else {
        session_save_path(sys_get_temp_dir());
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            http_response_code(503);
            exit('MySQL setup pending. Registration and sign-in are disabled.');
        }
    }
}
session_set_cookie_params(["secure"=>defined('HOSTED'),"httponly" => true, "samesite" => "Lax", "path" => "/"]);
session_start();
header("Cache-Control: no-store");
header("X-Frame-Options: DENY");
header("X-Content-Type-Options: nosniff");
$_SESSION["csrf"] ??= bin2hex(random_bytes(32));
function db(): PDO
{
    if (defined('HOSTED')) return hostedDb();
    $key = trim(file_get_contents(getenv("LOCALAPPDATA") . "/FitTrack/db.key"));
    return new PDO(
        "mysql:host=127.0.0.1;port=3306;dbname=fittrack_auth;charset=utf8mb4",
        "fittrack_app",
        $key,
        [PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION],
    );
}
function escape(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, "UTF-8");
}
function redirectHome(): never
{
    header("Location: /", true, 303);
    exit();
}
require __DIR__.'/nutrition.php';
if (isset($_GET['nutrition'])) nutritionRequest();
$register = isset($_GET["register"]);
$error = "";
$email = $name = "";
if ($_SERVER["REQUEST_METHOD"] === "POST") {
    if (!hash_equals($_SESSION["csrf"], (string) ($_POST["csrf"] ?? ""))) {
        http_response_code(403);
        exit('Session expired. <a href="/">Return to FitTrack</a>');
    }
    if (isset($_POST["logout"])) {
        $_SESSION = [];
        session_destroy();
        setcookie(session_name(), "", time() - 3600, "/");
        redirectHome();
    }
    $email = strtolower(trim((string) ($_POST["email"] ?? "")));
    $name = trim((string) ($_POST["name"] ?? ""));
    $password = (string) ($_POST["password"] ?? "");
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
        $error = "Enter a valid email address.";
    } elseif ($register && ($name === "" || strlen($name) > 80)) {
        $error = "Enter your name (up to 20 characters).";
    } elseif (strlen($password) < 8 || strlen($password) > 72 || str_contains($password, chr(0))) {
        $error = "Use a password between 8 and 72 bytes.";
    } elseif ($register && !validProfile($_POST)) {
        $error = "Check your height, weight and fitness goal.";
    } elseif ($register && $password !== ($_POST["confirm"] ?? "")) {
        $error = "Passwords do not match.";
    } else {
        try {
            $db = db();
            if ($register) {
                $db->beginTransaction();
                $id = bin2hex(random_bytes(16));
                $stmt = $db->prepare(
                    "INSERT INTO users (id,name,email,password_hash) VALUES (?,?,?,?)",
                );
                $stmt->execute([$id, $name, $email, password_hash($password, PASSWORD_DEFAULT)]);
                saveProfile($db, $id, $_POST);
                $db->commit();
            } else {
                $stmt = $db->prepare("SELECT id,name,password_hash FROM users WHERE email=?");
                $stmt->execute([$email]);
                $user = $stmt->fetch(PDO::FETCH_ASSOC);
                if (!$user || !password_verify($password, $user["password_hash"])) {
                    $error = "Incorrect email or password.";
                } else {
                    $id = $user["id"];
                    $name = $user["name"];
                }
            }
            if (!$error) {
                session_regenerate_id(true);
                $_SESSION = ["id" => $id, "name" => $name, "csrf" => bin2hex(random_bytes(32))];
                redirectHome();
            }
        } catch (PDOException $ex) {
            if (isset($db) && $db->inTransaction()) $db->rollBack();
            $error =
                ($ex->errorInfo[1] ?? 0) === 1062
                    ? "This email is registered. Sign in instead."
                    : "Could not access MySQL. Check the connection and run nutrition.sql for registration.";
        }
    }
}
if (isset($_SESSION["id"])) {
    require __DIR__ . "/dashboard.php";
    exit();
}
?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>FitTrack-IWT | <?= $register ? "Register" : "Sign in" ?></title>
    <link rel="stylesheet" href="style.css" />
    <style>
      body {
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 24px;
      }
      main {
        width: min(940px, 100%);
        display: grid;
        grid-template-columns: 1fr 1fr;
        border-radius: 24px;
        overflow: hidden;
        background: white;
        box-shadow: 0 12px 48px #173a2910;
      }
      aside {
        padding: 42px;
        background: #e2f4e9 url(public/hills.svg) 75% bottom/auto 39% no-repeat;
        position: relative;
      }
      aside:after {
        content: "";
        position: absolute;
        inset: 60% 0 0;
        background: linear-gradient(#e2f4e9, transparent 30%);
      }
      aside h1 {
        margin: 45px 0 12px;
      }
      section {
        padding: 46px;
      }
      h2 {
        font-size: 27px;
      }
      form {
        margin: 23px 0;
        gap: 16px;
      }
      input {
        padding: 13px;
        font-size: 15px;
      }
      a {
        color: var(--green);
      }
      [role="alert"] {
        color: #ad3925;
      }
      @media (max-width: 760px) {
        main {
          grid-template-columns: 1fr;
        }
        aside {
          padding: 22px;
          background-size: auto 100%;
          background-position: 70% bottom;
        }
        aside:after,
        aside h1,
        aside p {
          display: none;
        }
        section {
          padding: 24px;
        }
        body {
          padding: 12px;
        }
      }
    </style>
  </head>
  <body>
    <main>
      <aside>
        <strong class="logo">
          <i data-icon="activity"></i>
          FitTrack-IWT
        </strong>
        <h1>
          Make every
          <br />
          day count.
        </h1>
        <p>Plan your meals, log your workouts and follow your progress.</p>
      </aside>
      <section>
        <h2><?= $register ? "Create your account" : "Welcome back" ?></h2>
        <form method="post">
          <input type="hidden" name="csrf" value="<?= $_SESSION["csrf"] ?>" />
          <?php if ( $register ): ?>
          <label>
            Name
            <input name="name" autocomplete="name" maxlength="20" required value="<?= escape( $name, ) ?>" />
          </label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <label>Height (cm)<input name="height" type="number" min="1" max="300" step="0.1" required value="<?= escape((string)($_POST['height']??'')) ?>"></label>
            <label>Weight (kg)<input name="weight" type="number" min="0.1" max="1000" step="0.1" required value="<?= escape((string)($_POST['weight']??'')) ?>"></label>
          </div>
          <label>Fitness goal<select name="goal" required>
            <option value="">Choose a goal</option>
            <?php foreach (GOALS as $goal): ?>
            <option <?= ($_POST['goal']??'')===$goal?'selected':'' ?>><?= $goal ?></option>
            <?php endforeach; ?>
          </select></label>
          <small>Your measurements and goal are saved with your account.</small>
          <?php endif; ?>
          <label>
            Email
            <input
              type="email"
              name="email"
              autocomplete="username"
              required
              maxlength="254"
              value="<?= escape( $email, ) ?>"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autocomplete="<?= $register ? "new" : "current" ?>-password"
              required
              minlength="8"
              maxlength="72"
              placeholder="At least 8 characters"
            />
          </label>
          <?php if ( $register ): ?>
          <label>
            Confirm password
            <input type="password" name="confirm" autocomplete="new-password" required />
          </label>
          <?php endif; ?> <?php if ($error): ?>
          <div role="alert"><?= escape($error) ?></div>
          <?php endif; ?>
          <button class="primary"><?= $register ? "Create account" : "Sign in" ?></button>
        </form>
        <?= $register ? 'Already registered? <a href="/">Sign in</a>' : 'New to FitTrack? <a href="/?register">Create account</a>' ?>
        <br />
        <br />
        <small>Workouts and diet plans stay in this browser on this device.</small>
      </section>
    </main>
  </body>
</html>


