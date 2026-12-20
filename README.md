# FitTrack-IWT

[Open FitTrack-IWT](https://fittrack-iwt.vercel.app)

Track workouts, steps, water, BMI and weekly meals. The planner uses Indian dishes with editable portions, daily costs in INR and estimated macronutrients.

## Vercel PHP deployment

The PHP deployment uses the Vercel community PHP runtime. The existing guest release stores data in the browser. Guest records and local accounts are not copied to the hosted database.

1. Provision a separate MySQL database with a certificate-verified TLS endpoint.
2. Set the private environment variable `FITTRACK_MYSQL` to a JSON object containing `host`, `port`, `database`, `user`, `password` and optionally `ca` (PEM text). Keep it outside Git. Set it in a trusted local shell and in Vercel's Production environment.
3. Run `php setup-cloud.php` with PHP 8.4, OpenSSL and PDO MySQL. It installs the schema and starter foods, then checks the session table. It does not transfer personal data.
4. Deploy with `vercel --prod` after setup succeeds. The build copies only static assets to the output directory. Requests to the homepage go to `api/index.php`. Without a database configuration the PHP deployment disables registration and login.

## PHP and MySQL version for Windows

1. Install MySQL 8 and PHP 8.4 with PDO MySQL enabled. Use a writable PHP session directory.
2. From a MySQL administrator prompt in this folder, run `SOURCE accounts.sql`, then `SOURCE nutrition.sql`. On first creation MySQL prints the generated application password. Save only that password as a plain UTF-8 file without BOM at `%LOCALAPPDATA%\FitTrack\db.key`. Never commit the key.
3. Run `php -S 127.0.0.1:8087 index.php` from this folder and visit http://127.0.0.1:8087/. The optional Windows launcher expects PHP at `%LOCALAPPDATA%\FitTrack\php\php.exe`.
4. Register with an email, password, height, weight and fitness goal. MySQL stores account profiles, password hashes and foods. Workout logs and weekly plans stay in the browser by account.

The PHP development server is for local use only. Hosted sessions are stored in MySQL and expire after two hours of inactivity.

## Estimates

Food values and prices vary. The planner uses [Health Canada adult energy equations](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html). The 5% goal adjustment is a planner setting. Users can supply their own target.

Manrope and Lucide licenses are included in `public`.
