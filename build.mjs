// Build the guest site from the same dashboard and starter foods as the PHP app.
import {readFileSync,writeFileSync,mkdirSync,cpSync} from "node:fs";
const read = file => readFileSync(file,"utf8");
const foods = read("nutrition.sql").split(/\r?\n/).filter(line=>line.startsWith("('")).map(line=>{
  const match = line.match(/^\('([^']+)','([^']+)','([^']+)','([^']+)',([\d.,]+)\)[,;]$/);
  if (!match) throw Error("Unexpected starter food row");
  const [,group,diet,name,portion,numbers]=match;
  const [cost,kcal,protein,carbs,fat]=numbers.split(",").map(Number);
  return {group,diet,name,portion,cost,kcal,protein,carbs,fat};
});
if (!foods.length) throw Error("Missing starter foods");
const html=read("dashboard.php")
  .replace(/^[\s\S]*?<!doctype html>/i,"<!doctype html>")
  .replace(/<script id="nutrition".*?<\/script>/,
    '<script id="nutrition" type="application/json">'+JSON.stringify({guest:true,foods}).replaceAll("<","\\u003c")+"</script>")
  .replace(/<body data-account=.*?>\s*<header>/,'<body data-account="guest" data-name="Guest"><header>')
  .replace('<button form="logout">Sign out</button>','<small title="Data stays in this browser">Guest</small>')
  .replace(/<form id="logout"[\s\S]*?<\/form>/,"");
if (html.includes("<?")) throw Error("Unprocessed PHP template");
mkdirSync("dist",{recursive:true});
for(const file of ["app.js","profile.js","diet.js","style.css","diet.css","public"]){
  cpSync(file,"dist/"+file,{recursive:true});
}
writeFileSync("dist/index.html",html);
console.log("Built FitTrack with",foods.length,"starter foods.");
