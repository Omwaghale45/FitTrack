# FitTrack-IWT

[Open FitTrack-IWT](https://fittrack-iwt.vercel.app)

Track workouts, steps, water, BMI and weekly meals. The planner uses Indian dishes with editable portions, daily costs in INR and estimated macronutrients.

## Live deployment

Vercel serves the frontend at https://fittrack-iwt.vercel.app. Its rewrites send homepage, login, registration and nutrition requests to the FitTrack PHP service on Railway. PHP connects to MySQL on the same Railway private network. Local accounts and earlier guest records have not been transferred.

1. Create a Railway project with a MySQL service and an empty web service. No public MySQL port is needed.
2. In the web service, reference the MySQL service variables `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD` and `MYSQLDATABASE`. Set `PORT=8080`. Use the private hostname ending in `.railway.internal`.
3. Deploy the repository with `railway up --service fittrack-web`. The Docker image runs PHP 8.4 and Apache. Startup installs the tables and seed foods if missing and checks MySQL session storage.
4. Generate an HTTPS domain for the web service on port 8080. Set both rewrite destinations in `vercel.json` to its HTTPS root, then deploy with `vercel --prod`. Keep database credentials only on Railway.

Railway free usage is limited. Check the Railway usage dashboard before demonstrations. After idle periods the first request may take longer.

## PHP and MySQL version for Windows

1. Install MySQL 8 and PHP 8.4 with PDO MySQL enabled. Use a writable PHP session directory.
2. From a MySQL administrator prompt in this folder, run `SOURCE accounts.sql`, then `SOURCE nutrition.sql`. On first creation MySQL prints the generated application password. Save only that password as a plain UTF-8 file without BOM at `%LOCALAPPDATA%\FitTrack\db.key`. Never commit the key.
3. Run `php -S 127.0.0.1:8087 index.php` from this folder and visit http://127.0.0.1:8087/. The optional Windows launcher expects PHP at `%LOCALAPPDATA%\FitTrack\php\php.exe`.
4. Register with an email, password, height, weight and fitness goal. MySQL stores account profiles, password hashes and foods. Workout logs and weekly plans stay in the browser by account.

The PHP development server is for local use only. Hosted sessions are stored in MySQL and expire after two hours of inactivity.

## Estimates

Food values and prices vary. The planner uses [Health Canada adult energy equations](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html). The 5% goal adjustment is a planner setting. Users can supply their own target.

Manrope and Lucide licenses are included in `public`.

