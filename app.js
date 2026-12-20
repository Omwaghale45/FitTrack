const $ = (selector) => document.querySelector(selector);
const dialog = $("dialog"),
  form = $("dialog form");
const icon = (name) => '<i data-icon="' + name + '"></i>';

function date(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d;
}
const key = (n) => date(n).toLocaleDateString("sv-SE");
// Each signed-in user has separate fitness and diet records on this device.
const account = document.body.dataset.account,
  fitnessKey = "fitTrack:" + account,
  dietKey = "fitWeeks:" + account;
const day = (n) => (state.days[key(n)] ??= { water: 0, steps: 0, logs: [] });
let state;
try {
  state = JSON.parse(localStorage[fitnessKey] || "null");
} catch {}
if (!state) state = { name: document.body.dataset.name, goals: [10000, 600, 60, 8], days: {} };
const nutrition = JSON.parse($("#nutrition").textContent);
if (nutrition.guest) {
  try {
    nutrition.foods.push(...JSON.parse(localStorage.guestFoods || "[]"));
  } catch {
    nutrition.error = "Could not read saved foods.";
  }
}
if (nutrition.profile) {
  state.height = Number(nutrition.profile.height);
  state.weight = Number(nutrition.profile.weight);
  state.goal = nutrition.profile.goal;
}
async function saveNutrition(action, data) {
  if (nutrition.guest) {
    if (action === "food") {
      const saved = JSON.parse(localStorage.guestFoods || "[]");
      saved.push(data);
      localStorage.guestFoods = JSON.stringify(saved);
      nutrition.foods.push(data);
    }
    return nutrition;
  }
  const csrf = $("#logout input[name=csrf]").value;
  const response = await fetch("/?nutrition=" + action, {
    method: "POST",
    body: new URLSearchParams({ ...data, csrf }),
  });
  const result = await response.json();
  if (result.error) throw Error(result.error);
  return result;
}
const types = ["Running", "Strength training", "Walking", "Cycling", "Yoga", "Swimming", "Other"];
const colors = ["#0aaf79", "#ff813d", "#9063ea", "#399af4"];
const symbols = ["footprints", "flame", "timer", "droplets"];
const titles = ["Steps", "Calories", "Active time", "Water"];
const units = ["steps", "kcal", "min", "glasses"];
const fmt = (n) => n.toLocaleString("en-US");
function totals(d) {
  return [
    d.steps,
    d.logs.reduce((s, w) => s + w.kcal, 0),
    d.logs.reduce((s, w) => s + w.minutes, 0),
    d.water,
  ];
}
function render() {
  const today = day(),
    values = totals(today);
  document.body.classList.toggle("dark", !!state.dark);
  $("#theme").innerHTML = icon(state.dark ? "sun" : "moon");
  $("#person").textContent = state.name.split(" ")[0];
  $("#avatar").textContent = state.name.slice(0, 1).toUpperCase();
  $("time").textContent = date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  $("#cards").innerHTML = values
    .map((value, i) => {
      const percent = Math.min(100, Math.round((value / state.goals[i]) * 100));
      return `<article class="card" style="--c:${colors[i]};--progress:${percent}%">
    <div class="item"><span class="round">${icon(symbols[i])}</span>${titles[i]}</div>
    <div class="controls">${i === 0 ? '<button id="steps" aria-label="Update steps">' + icon("pencil") + "</button>" : i === 3 ? '<button id="less" aria-label="Remove glass">' + icon("minus") + '</button><button id="more" aria-label="Add glass">' + icon("plus") + "</button>" : ""}</div>
    <div class="value">${fmt(value)}</div><small>of ${fmt(state.goals[i])} ${units[i]}</small>
    <div class="ring"><span>${percent}%</span></div></article>`;
    })
    .join("");
  $("#more").onclick = () => {
    day().water++;
    render();
  };
  $("#less").onclick = () => {
    day().water = Math.max(0, day().water - 1);
    render();
  };
  $("#steps").onclick = () =>
    openForm(
      "Update steps",
      number("steps", "Steps today", today.steps, 0, 99999),
      (data) => (day().steps = +data.steps),
    );
  $("#recent").innerHTML =
    today.logs
      .slice(0, 3)
      .map((w, i) => entry(w, i))
      .join("") || "<br>No workouts logged today.";
  $("#recent")
    .querySelectorAll("button")
    .forEach((b, i) => (b.onclick = () => workout(today.logs[i])));
  chart();

  $("#status").textContent = "Saved in this browser";
  try {
    localStorage[fitnessKey] = JSON.stringify(state);
  } catch {
    $("#status").textContent = "Browser storage unavailable. Changes will be lost on reload.";
  }
}
// Show the last seven days, ending today.
function chart() {
  const metric = [2, 0, 1, 3][$("#metric").selectedIndex];
  const values = Array.from({ length: 7 }, (_, i) => totals(day(i - 6))[metric]);
  const step = Math.max(1, Math.ceil(Math.max(...values) / 4));
  $("#chart").innerHTML =
    Array.from(
      { length: 5 },
      (_, i) => `<div class="line" style="bottom:${i * 25}%"><small>${fmt(i * step)}</small></div>`,
    ).join("") +
    values
      .map(
        (v, i) =>
          `<div class="column" title="${v} ${units[metric]}"><div class="bar" style="height:${(25 * v) / step}%"></div><small>${date(i - 6).toLocaleDateString("en", { weekday: "short" })}</small></div>`,
      )
      .join("");
}
function entry(w, i) {
  return `<div class="entry row"><div class="item"><span class="round" style="--c:${colors[i % 4]}">${icon(w.type === "Strength training" ? "dumbbell" : w.type === "Walking" ? "footprints" : "activity")}</span><div>${w.type}<small>${w.minutes} min · ${w.kcal} kcal</small></div></div><button type="button" aria-label="Edit workout">${icon("pencil")}</button></div>`;
}
function show(title, html) {
  $("#title").textContent = title;
  form.innerHTML = html;
  form.onsubmit = (e) => e.preventDefault();

  dialog.showModal();
}
function openForm(title, fields, save) {
  show(title, fields + '<button class="primary">Save</button>');
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await save(Object.fromEntries(new FormData(form)));
    } catch (error) {
      alert(error.message);
      return;
    }
    dialog.close();
    render();
  };
}
function number(name, label, value = "", min = 1, max = 9999) {
  return `<label>${label}<input type="number" name="${name}" min="${min}" max="${max}" value="${value}" required></label>`;
}
function workout(w) {
  openForm(
    w ? "Edit workout" : "Log workout",
    '<label>Exercise<select name="type">' +
      types.map((t) => "<option>" + t + "</option>").join("") +
      "</select></label>" +
      number("minutes", "Duration (minutes)", w?.minutes, 1, 1440) +
      number("kcal", "Calories burned (kcal)", w?.kcal, 0) +
      (w ? '<button id="delete" type="button">Delete workout</button>' : ""),
    (data) => {
      const item = { type: data.type, minutes: +data.minutes, kcal: +data.kcal };
      if (w) Object.assign(w, item);
      else day().logs.unshift(item);
    },
  );
  if (w) {
    form.elements.type.value = w.type;
    $("#delete").onclick = () => {
      if (!confirm("Delete this workout?")) return;
      for (const d of Object.values(state.days)) d.logs = d.logs.filter((item) => item !== w);
      dialog.close();
      render();
    };
  }
}
$("#view").onclick = $("#historyBtn").onclick = () => {
  show("Workout history", "");
  Object.keys(state.days)
    .sort()
    .reverse()
    .forEach((k) => {
      const logs = state.days[k].logs;
      if (!logs.length) return;
      const group = document.createElement("section");
      group.innerHTML = "<strong>" + k + "</strong>" + logs.map(entry).join("");
      group.querySelectorAll("button").forEach((b, i) => (b.onclick = () => workout(logs[i])));
      form.append(group);
    });
  if (!form.children.length) form.textContent = "No workouts yet.";
};
let elapsed = 0,
  started = null;
function tick() {
  const seconds = Math.floor((elapsed + (started === null ? 0 : Date.now() - started)) / 1000);
  const text = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  $("#running").textContent = started === null ? "" : "•";
  if ($("#clock")) $("#clock").textContent = text;
  if ($("#toggle"))
    $("#toggle").textContent = started !== null ? "Pause" : elapsed ? "Resume" : "Start";
}
$("#timer").onclick = () => {
  show(
    "Workout timer",
    '<output id="clock"></output><button class="primary" id="toggle"></button><button id="reset">Reset</button>',
  );
  $("#toggle").onclick = () => {
    if (started === null) started = Date.now();
    else {
      elapsed += Date.now() - started;
      started = null;
    }
    tick();
  };
  $("#reset").onclick = () => {
    started = null;
    elapsed = 0;
    tick();
  };
  tick();
};
setInterval(tick, 250);
$("#add").onclick = () => workout();
$("#close").onclick = () => dialog.close();
$("#theme").onclick = () => {
  state.dark = !state.dark;
  render();
};
$("#metric").onchange = chart;
$("#home").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
let current = key();
setInterval(() => {
  if (key() !== current) {
    current = key();
    render();
  }
}, 1000);
render();
