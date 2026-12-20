# FitTrack

[Open the guest site](https://fittrack-omwaghale45.vercel.app)

Track workouts, steps, water, BMI and weekly meals. The planner uses Indian dishes with editable portions, daily costs in INR and estimated macronutrients.

## Vercel guest site

Run `node build.mjs` with Node 20+ to create the static site in `dist`. Vercel uses the build and output settings in `vercel.json`. All guest data stays in local browser storage. Use a private device. Clearing site data removes that browser's records. The hosted guest site does not provide sign-in or sync.

## PHP and MySQL version for Windows

1. Install MySQL 8 and PHP 8.4 with PDO MySQL enabled. Use a writable PHP session directory.
2. From a MySQL administrator prompt in this folder, run `SOURCE accounts.sql`, then `SOURCE nutrition.sql`. On first creation MySQL prints the generated application password. Save only that password as a plain UTF-8 file without BOM at `%LOCALAPPDATA%\FitTrack\db.key`. Never commit the key.
3. Run `php -S 127.0.0.1:8087 index.php` from this folder and visit http://127.0.0.1:8087/. The optional Windows launcher expects PHP at `%LOCALAPPDATA%\FitTrack\php\php.exe`.
4. Register with an email, password, height, weight and fitness goal. MySQL stores account profiles, password hashes and foods. Workout logs and weekly plans stay in the browser by account.

The PHP development server is for local use only. A hosted account service requires a PHP backend, persistent sessions and a hosted MySQL database.

## Estimates

Food values and prices vary. The planner uses [Health Canada adult energy equations](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html). The 5% goal adjustment is a planner setting. Users can supply their own target.

Manrope and Lucide licenses are included in `public`.
