import {mkdirSync, cpSync} from "node:fs";

// Only the static UI belongs in dist. Vercel serves PHP through api/index.php.
mkdirSync("dist", {recursive: true});
for (const file of ["app.js", "profile.js", "diet.js", "style.css", "diet.css", "public"]) {
  cpSync(file, "dist/" + file, {recursive: true});
}
