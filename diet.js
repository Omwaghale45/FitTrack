const planner = $("#planner");
let weeks = {},
  storageOK = true;
try {
  weeks = JSON.parse(localStorage[dietKey] || "{}");
} catch {
  storageOK = false;
}
let weekOffset = 0,
  selected = (date().getDay() + 6) % 7;
const monday = () => 7 * weekOffset - ((date().getDay() + 6) % 7);
const weekId = () => key(monday());
const plan = () => weeks[weekId()];
const shortDate = (n) =>
  date(monday() + n).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const safe = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const settings = {
  diet: "Vegetarian",
  goal: "Balanced",
  gym: "Evening",
  count: 4,
  budget: 220,
  avoid: "",
  target: "",
};
function choices(group, p) {
  const avoid = p.avoid
    .toLowerCase()
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  return meals.filter(
    (m) =>
      m.group === group &&
      (p.diet === "Mixed" || m.diet === "plant" || (p.diet === "Vegetarian" && m.diet === "veg")) &&
      !avoid.some((x) => (m.name + " " + m.portion).toLowerCase().includes(x)),
  );
}
function schedule(p) {
  const morning = p.gym === "Morning",
    evening = p.gym === "Evening";
  const slots = [
    ["08:30", morning ? "Post-workout breakfast" : "Breakfast", "breakfast"],
    ["13:00", "Lunch", "main"],
    ["20:00", evening ? "Post-workout dinner" : "Dinner", "main"],
  ];
  if (p.count >= 4)
    slots.push(
      morning
        ? ["06:30", "Pre-workout", "snack"]
        : ["17:00", evening ? "Pre-workout" : "Evening snack", "snack"],
    );
  if (p.count >= 5)
    slots.push(morning ? ["17:00", "Evening snack", "snack"] : ["11:00", "Morning snack", "snack"]);
  if (p.count >= 6)
    slots.push(morning ? ["11:00", "Morning snack", "snack"] : ["21:30", "Late snack", "snack"]);
  return slots.sort();
}
const nutrients = ["cost", "kcal", "protein", "carbs", "fat"];
function readFoods(list) {
  return list.map((item) => {
    const food = { ...item };
    for (const field of nutrients) food[field] = Number(food[field]);
    return food;
  });
}
let meals = readFoods(nutrition.foods || []);
const round = (n) => Math.round(n * 100) / 100;
function serving(food, quantity) {
  const row = { ...food, unit: food, quantity, portion: quantity + " × " + food.portion };
  for (const field of nutrients) row[field] = round(food[field] * quantity);
  return row;
}

// Health Canada adult estimated energy requirement coefficients, in cm and kg.
function calorieTarget(p) {
  if (p.target) return Number(p.target);
  const coefficients = {
    Male: [
      [753.07, 6.5, 14.1],
      [581.47, 8.3, 14.94],
      [1004.82, 6.52, 15.91],
      [-517.88, 15.61, 19.11],
    ],
    Female: [
      [584.9, 5.72, 11.71],
      [575.77, 6.6, 12.14],
      [710.25, 6.54, 12.34],
      [511.83, 9.07, 12.56],
    ],
  };
  const index = ["Inactive", "Low active", "Active", "Very active"].indexOf(p.activity);
  if (!coefficients[p.sex] || index < 0 || !p.age || p.age < 19)
    throw Error("Enter an adult age, sex and activity level, or supply a calorie target.");
  const [base, h, w] = coefficients[p.sex][index];
  const ageFactor = p.sex === "Male" ? 10.83 : 7.01;
  const maintenance = base + h * state.height + w * state.weight - ageFactor * p.age;
  const factor = { "Muscle gain": 1.05, "Fat loss": 0.95, Maintenance: 1 }[p.goal];
  return Math.round(maintenance * factor);
}

function generate(p) {
  if (!state.height || !state.weight) throw Error("Save your measurements in Profile first.");
  p.height = state.height;
  p.weight = state.weight;
  p.customTarget = p.target;
  p.target = calorieTarget(p);
  if (p.target < 1) throw Error("Check your measurements and calorie target.");
  const slots = schedule(p);
  const pools = slots.map((slot) => choices(slot[2], p).filter((m) => m.kcal > 0));
  if (pools.some((pool) => !pool.length))
    throw Error("No matching dishes. Change the food filters.");
  const days = [];
  // Try different menus, scaling each by the energy needed for the day.
  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    let best = null,
      bestScore = -Infinity,
      cheapest = Infinity;
    for (let trial = 0; trial < 350; trial++) {
      const dishes = pools.map((pool) =>
        trial === 0
          ? pool.reduce((a, b) => (a.cost / a.kcal < b.cost / b.kcal ? a : b))
          : pool[Math.floor(Math.random() * pool.length)],
      );
      const scale = p.target / sum(dishes, "kcal");
      if (scale > 3 || scale < 0.4) continue;
      const rows = dishes.map((dish, i) => {
        const [time, label, group] = slots[i];
        const quantity = Math.round(scale * 20) / 20;
        return { ...serving(dish, quantity), time, label, group, status: "Planned" };
      });
      const cost = sum(rows, "cost");
      cheapest = Math.min(cheapest, cost);
      if (cost > p.budget) continue;
      const repeats = rows.filter((m, i) => days[dayIndex - 1]?.[i].name === m.name).length;
      const variety = new Set(rows.map((m) => m.name)).size;
      const protein = sum(rows, "protein");
      const score =
        variety * 50 -
        repeats * 12 +
        protein * (p.goal === "Muscle gain" ? 0.85 : 0.15) -
        Math.abs(sum(rows, "kcal") - p.target) * 0.2 -
        cost * 0.05 +
        Math.random() * 10;
      if (score > bestScore) {
        bestScore = score;
        best = rows;
      }
    }
    if (!best)
      throw Error(
        Number.isFinite(cheapest)
          ? "No matching menu within budget. Lowest estimate found: ₹" +
              cheapest +
              "/day. Try different meals or raise the budget."
          : "No suitable portions. Check your profile or change the meal count.",
      );
    days.push(best);
  }
  return { settings: p, days, checked: [] };
}
function weeklyTable(week) {
  const { days, settings: p } = week;
  const slots = [
    ...new Set(
      days
        .flat()
        .sort((a, b) => a.time.localeCompare(b.time))
        .map((m) => m.label),
    ),
  ];
  return `<section class="panel weekGrid"><div class="row"><h2>Seven-day menu</h2><strong>₹${sum(days.flat(), "cost")} / ₹${p.budget * 7}</strong></div>
 <small>${p.height ? p.height + " cm · " + p.weight + " kg · " + safe(p.goal) + " · " : ""}${p.target ? "Target " + p.target + " kcal · " : ""}₹${p.budget} per day · Select a dish to edit</small>
 <div class="scroll"><table><thead><tr><th>Day</th>${slots.map((s) => "<th>" + safe(s) + "</th>").join("")}<th>Daily totals</th></tr></thead>
 <tbody>${days
   .map(
     (
       rows,
       d,
     ) => `<tr class="${d === selected ? "currentDay" : ""}"><th><button data-day="${d}">${date(monday() + d).toLocaleDateString("en", { weekday: "short" })}</button></th>
 ${slots.map((slot) => "<td>" + rows.map((m, i) => (m.label !== slot ? "" : `<button data-cell="${d},${i}">${safe(m.name)}<small>${safe(m.portion)} · ${m.kcal} kcal</small></button>`)).join("") + "</td>").join("")}
 <td><strong>${sum(rows, "kcal")} kcal · ₹${sum(rows, "cost")}</strong><small>Protein ${sum(rows, "protein")} g · Carbs ${sum(rows, "carbs")} g · Fat ${sum(rows, "fat")} g</small></td></tr>`,
   )
   .join("")}</tbody></table></div></section>`;
}
function foodLibrary() {
  show(
    "Food library",
    `<button type="button" class="primary" id="newFood">+ Add food</button>
 <input id="searchFood" placeholder="Search foods" aria-label="Search foods">
 <small>Estimated nutrition per unit. Select a food to add to ${shortDate(selected)}.</small>
 <div id="foodList"></div>`,
  );
  function list() {
    $("#foodList").innerHTML = meals
      .map((m, i) =>
        m.name.toLowerCase().includes($("#searchFood").value.toLowerCase())
          ? `<button type="button" data-food="${i}">${safe(m.name)} · ${safe(m.portion)}<small>₹${m.cost} · ${m.kcal} kcal · Protein ${m.protein} g · Carbs ${m.carbs} g · Fat ${m.fat} g</small></button>`
          : "",
      )
      .join("");
    form.querySelectorAll("[data-food]").forEach(
      (b) =>
        (b.onclick = () => {
          const food = meals[+b.dataset.food];
          if (!plan())
            weeks[weekId()] = {
              settings: { ...settings, diet: "Mixed" },
              days: Array.from({ length: 7 }, () => []),
              checked: [],
            };
          if (!choices(food.group, plan().settings).includes(food)) {
            alert("This item is excluded by your week’s preferences.");
            return;
          }
          mealEditor(-1, false, food);
        }),
    );
  }
  list();
  $("#searchFood").oninput = list;
  $("#newFood").onclick = () => {
    show(
      "Add food",
      inputField("name", "Food name") +
        inputField("portion", "One unit (e.g. 100 g cooked)") +
        '<label>Type<select name="group"><option value="single">Individual food</option><option value="breakfast">Breakfast dish</option><option value="main">Lunch / dinner dish</option><option value="snack">Snack</option></select></label>' +
        '<label>Diet<select name="diet"><option value="plant">Vegan</option><option value="veg">Vegetarian with dairy</option><option value="mixed">Egg, meat or fish</option></select></label>' +
        '<small>Enter all values for one unit. Dishes can appear in automatic plans.</small><div class="pair">' +
        nutrientFields() +
        '</div><strong role="alert"></strong><button class="primary">Save to my library</button>',
    );
    form.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const result = await saveNutrition("food", Object.fromEntries(new FormData(form)));
        meals = readFoods(result.foods);
        foodLibrary();
      } catch (error) {
        form.querySelector("[role=alert]").textContent = error.message;
      }
    };
  };
}
function nutrientFields() {
  return ["Cost (₹)", "Calories (kcal)", "Protein (g)", "Carbs (g)", "Fat (g)"]
    .map((label, i) =>
      number(nutrients[i], label, "", 0).replace(" required", ' step="0.01" required'),
    )
    .join("");
}
function saveDiet() {
  try {
    localStorage[dietKey] = JSON.stringify(weeks);
    storageOK = true;
  } catch {
    storageOK = false;
  }
  drawDiet();
}
function selectField(name, label, options, value) {
  return (
    "<label>" +
    label +
    '<select name="' +
    name +
    '">' +
    options
      .map((x) => "<option " + (x == value ? "selected" : "") + ">" + x + "</option>")
      .join("") +
    "</select></label>"
  );
}
function inputField(name, label, value = "", type = "text") {
  return (
    "<label>" +
    label +
    '<input required maxlength="100" name="' +
    name +
    '" type="' +
    type +
    '" value="' +
    safe(value) +
    '"></label>'
  );
}
function setup(manual) {
  const p = plan()?.settings || settings;
  show(
    manual ? "Plan manually" : "Generate a week",
    "<strong>" +
      shortDate(0) +
      " – " +
      shortDate(6) +
      "</strong>" +
      selectField("diet", "Food preference", ["Vegetarian", "Vegan", "Mixed"], p.diet) +
      (manual
        ? ""
        : "<strong>" +
          (state.height
            ? state.height + " cm · " + state.weight + " kg"
            : "Add measurements in Profile") +
          "</strong>" +
          selectField(
            "goal",
            "Fitness goal",
            ["Maintenance", "Muscle gain", "Fat loss"],
            state.goal || p.goal,
          ) +
          "<small>Estimate for adults 19+ only, excluding pregnancy and breastfeeding. Use your own target instead if needed.</small>" +
          '<label>Age for estimate<input type="number" name="age" min="19" max="120" value="' +
          (p.age || "") +
          '"></label>' +
          selectField("sex", "Sex for estimate", ["Select", "Female", "Male"], p.sex) +
          selectField(
            "activity",
            "Activity level",
            ["Select", "Inactive", "Low active", "Active", "Very active"],
            p.activity,
          ) +
          "<small>Estimated maintenance calories adjusted by +5% for muscle gain or −5% for fat loss. Optional target overrides this.</small>" +
          selectField("gym", "Gym time", ["Morning", "Evening", "No fixed time"], p.gym) +
          selectField("count", "Meals per day", [3, 4, 5, 6], p.count)) +
      number("budget", "Daily food budget (₹)", p.budget) +
      '<label>Daily calorie target (optional)<input type="number" name="target" min="1" value="' +
      (p.customTarget || "") +
      '"></label>' +
      '<label>Exclude keywords (optional)<input name="avoid" placeholder="e.g. peanuts, soya" value="' +
      safe(p.avoid) +
      '"></label>' +
      "<small>Matches listed words only. Check ingredients for allergies. " +
      (manual
        ? "Start with seven empty days."
        : "Prices and nutrition are estimates. Adjust portions to your needs.") +
      '</small><strong id="problem" role="alert"></strong><button class="primary">' +
      (manual ? "Start empty week" : "Generate plan") +
      "</button>",
  );
  form.onsubmit = (e) => {
    e.preventDefault();
    const prefs = { ...settings, ...Object.fromEntries(new FormData(form)) };
    let next;
    try {
      next = manual
        ? { settings: prefs, days: Array.from({ length: 7 }, () => []), checked: [] }
        : generate(prefs);
    } catch (err) {
      $("#problem").textContent = err.message;
      return;
    }
    if (plan()?.days.flat().length && !confirm("Replace all meals and progress for this week?"))
      return;
    weeks[weekId()] = next;
    dialog.close();
    saveDiet();
  };
}
function mealEditor(index, replace = false, chosen = null) {
  const week = plan(),
    rows = week.days[selected],
    old = rows[index];
  const source = old || { time: "12:00", label: "Lunch", group: "main" };
  const pool = ["breakfast", "main", "snack", "single"]
    .flatMap((g) => choices(g, week.settings))
    .filter((m) => !replace || m.name !== old.name);
  pool.sort((a, b) => Number(b.group === source.group) - Number(a.group === source.group));
  show(
    !old ? "Add meal" : replace ? "Replace meal" : "Edit meal",
    "<small>" +
      shortDate(selected) +
      " · " +
      (replace ? "Replacing " + safe(old.name) : "Enter your own meal or choose a suggestion.") +
      "</small>" +
      '<label>Meal suggestions<select id="suggest"><option value="">Custom meal</option>' +
      pool
        .map((m, i) => '<option value="' + i + '">' + safe(m.name) + " · ₹" + m.cost + "</option>")
        .join("") +
      "</select></label>" +
      '<div class="pair">' +
      inputField("time", "Time", source.time, "time") +
      inputField("label", "Meal slot", source.label) +
      "</div>" +
      inputField("name", "Dish") +
      inputField("portion", "One unit / ingredients") +
      '<label>Quantity (units)<input type="number" name="quantity" step="0.01" min="0.01" max="100" required value="1"></label><small>Values per unit</small>' +
      '<div class="pair">' +
      nutrientFields() +
      "</div>" +
      '<small id="limit"></small><button class="primary">Save meal</button>' +
      (old && !replace ? '<button type="button" id="removeMeal">Delete meal</button>' : ""),
  );
  const fields = form.elements;
  const base = rows.reduce((sum, m) => sum + m.cost, 0) - (old?.cost || 0);
  function preview() {
    const qty = +fields.quantity.value;
    const total = round(base + Number(fields.cost.value) * qty);
    $("#limit").textContent =
      round(qty * fields.kcal.value) +
      " kcal · " +
      round(qty * fields.protein.value) +
      " g protein · Day total ₹" +
      total +
      " / ₹" +
      week.settings.budget +
      (total > week.settings.budget ? " · Over budget" : "");
  }
  function fill(m) {
    for (const k of ["name", "portion", "cost", "kcal", "protein", "carbs", "fat"])
      fields.namedItem(k).value = m?.[k] ?? "";
    preview();
  }
  fill(chosen || (replace ? null : old?.unit || old));
  if (chosen) $("#suggest").value = pool.indexOf(chosen);
  fields.quantity.value = replace ? 1 : (old?.quantity ?? 1);
  preview();
  $("#suggest").onchange = (e) => fill(pool[e.target.value]);
  form.querySelectorAll("input").forEach((input) => (input.oninput = preview));
  function finish() {
    rows.sort((a, b) => a.time.localeCompare(b.time));
    dialog.close();
    saveDiet();
  }
  if ($("#removeMeal"))
    $("#removeMeal").onclick = () => {
      if (confirm("Delete this meal?")) {
        rows.splice(index, 1);
        finish();
      }
    };
  form.onsubmit = (e) => {
    e.preventDefault();
    const { quantity, time, label, ...unit } = Object.fromEntries(new FormData(form));
    for (const k of nutrients) unit[k] = Number(unit[k]);
    const data = { ...serving(unit, Number(quantity)), time, label };
    if (
      base + data.cost > week.settings.budget &&
      !confirm("This exceeds your daily budget. Save anyway?")
    )
      return;
    data.status = replace || !old ? "Planned" : old.status;
    data.group = pool[$("#suggest").value]?.group || source.group;
    if (old) rows[index] = data;
    else rows.push(data);
    finish();
  };
}
const sum = (rows, k) => round(rows.reduce((s, m) => s + m[k], 0));
const eaten = (rows) => rows.filter((m) => m.status === "Eaten");
function groceries() {
  const week = plan(),
    items = new Map();
  for (const m of week.days.flat()) {
    if (m.status === "Skipped") continue;
    const item = m.name + " — " + m.portion;
    items.set(item, (items.get(item) || 0) + 1);
  }
  show(
    "Weekly shopping checklist",
    "<small>Servings to prepare, grouped by dish. Check off ingredients as you shop.</small>",
  );
  for (const [item, count] of items) {
    const label = document.createElement("label");
    label.className = "item";
    label.innerHTML = '<input type="checkbox">' + count + " × " + safe(item);
    const box = label.firstChild;
    box.checked = week.checked.includes(item);
    box.onchange = () => {
      week.checked = week.checked.filter((x) => x !== item);
      if (box.checked) week.checked.push(item);
      saveDiet();
    };
    form.append(label);
  }
  if (!items.size) form.textContent = "No meals to shop for yet.";
}
function drawDiet() {
  const today = weeks[key(-(date().getDay() + 6) % 7)]?.days[(date().getDay() + 6) % 7] || [];
  const next = today.find((m) => m.status === "Planned");
  $("#dietToday").innerHTML =
    '<span class="item"><i class="leaf"></i>Today’s diet</span><span>' +
    (today.length
      ? eaten(today).length +
        " / " +
        today.length +
        " eaten" +
        (next ? " · " + next.time + " " + safe(next.name) : "")
      : "Plan your week") +
    "</span>" +
    icon("arrow-right");
  const w = plan(),
    rows = w?.days[selected] || [],
    all = w?.days.flat() || [],
    done = eaten(rows);
  const cost = sum(rows, "cost");
  planner.innerHTML = `
  <div class="row dietHead"><div><small>MEAL PLANNING</small><h1>Weekly diet planner</h1></div>
  <div class="item"><button id="library">Food library</button><button id="manual">Plan manually</button><button class="primary" id="auto">${w ? "Regenerate" : "Generate week"}</button></div></div>
  <div class="panel weekBox"><div class="row"><button id="prev" aria-label="Previous week">←</button><strong>${shortDate(0)} – ${shortDate(6)} ${date(monday() + 6).getFullYear()}</strong><button id="next" aria-label="Next week">→</button></div>
  <div class="tabs">${Array.from({ length: 7 }, (_, i) => `<button data-day="${i}" class="${selected === i ? "primary" : ""}">${date(monday() + i).toLocaleDateString("en", { weekday: "short" })}<b>${date(monday() + i).getDate()}</b></button>`).join("")}</div></div>
  ${
    w
      ? `${weeklyTable(w)}<div class="panels">
  <section class="panel"><div class="row"><h2>${shortDate(selected)} · Meals</h2><button id="addMeal" class="selected">+ Add meal</button></div>
  ${
    rows
      .map(
        (m, i) => `<article class="meal">
  <div class="row"><small>${m.time} · ${safe(m.label)}</small><strong>₹${m.cost}</strong></div>
  <h3>${safe(m.name)}</h3><small>${safe(m.portion)} · ${m.kcal} kcal · ${m.protein} g protein</small>
  <div class="item"><select aria-label="Meal status" data-state="${i}">${["Planned", "Eaten", "Skipped"].map((s) => "<option " + (s === m.status ? "selected" : "") + ">" + s + "</option>").join("")}</select><button data-edit="${i}">Edit</button><button data-swap="${i}">Replace</button></div></article>`,
      )
      .join("") || "<p>Add your first meal for this day.</p>"
  }</section>
  <aside><section class="panel"><h2>Daily nutrition</h2><small>${done.length} / ${rows.length} meals eaten · ${w.settings.diet}</small>
  <div class="row stat"><small>Nutrient</small><small>Eaten / planned</small></div>
  ${[
    ["kcal", "Calories", "kcal"],
    ["protein", "Protein", "g"],
    ["carbs", "Carbs", "g"],
    ["fat", "Fat", "g"],
  ]
    .map(
      ([k, l, u]) =>
        `<div class="row stat">${l}<strong>${sum(done, k)} / ${sum(rows, k)} ${u}</strong></div><progress max="${sum(rows, k) || 1}" value="${sum(done, k)}"></progress>`,
    )
    .join("")}
  ${w.settings.target ? "<div>Calorie target · " + w.settings.target + " kcal</div>" : ""}
  <div class="row stat">Daily cost<strong>₹${cost} / ₹${w.settings.budget}</strong></div>${cost > w.settings.budget ? "Over budget" : ""}</section>
  <section class="panel"><h2>Week summary</h2><div class="stat">${eaten(all).length} eaten · ${all.filter((m) => m.status === "Skipped").length} skipped · ${all.length} scheduled</div><div class="stat">Estimated cost · ₹${sum(all, "cost")}</div>
  <button class="selected" id="shop">Shopping checklist →</button></section></aside></div>`
      : `<section class="panel intro"><i class="leaf"></i><h2>Plan seven days of Indian meals</h2><p>Set your budget and gym time for an automatic schedule, or build each day yourself.</p>
  <div class="examples">${[0, 7, 16]
    .filter((i) => meals[i])
    .map(
      (i) =>
        "<div><strong>" +
        safe(meals[i].name) +
        "</strong><br><small>₹" +
        meals[i].cost +
        " · " +
        meals[i].kcal +
        " kcal</small></div>",
    )
    .join("")}</div></section>`
  }
  <footer>${storageOK ? "Weekly plans are saved in this browser." : "Browser storage unavailable. Changes may be lost."} Prices and nutrition are estimates. Check portions and ingredients yourself.</footer>`;
  if (nutrition.error) planner.querySelector(".weekBox").append(nutrition.error);
  $("#library").onclick = foodLibrary;
  planner.querySelectorAll("[data-cell]").forEach(
    (b) =>
      (b.onclick = () => {
        const [d, i] = b.dataset.cell.split(",").map(Number);
        selected = d;
        drawDiet();
        mealEditor(i);
      }),
  );
  $("#auto").onclick = () => (state.height && state.weight ? setup(false) : openProfile());
  $("#manual").onclick = () => setup(true);
  $("#prev").onclick = () => {
    weekOffset--;
    drawDiet();
  };
  $("#next").onclick = () => {
    weekOffset++;
    drawDiet();
  };
  planner.querySelectorAll("[data-day]").forEach(
    (b) =>
      (b.onclick = () => {
        selected = +b.dataset.day;
        drawDiet();
      }),
  );
  if (!w) return;
  const completed = eaten(all);
  const report = document.createElement("div");
  report.className = "stat";
  report.textContent = all.length
    ? Math.round((100 * completed.length) / all.length) +
      "% complete · Daily average over 7 days: " +
      Math.round(sum(completed, "kcal") / 7) +
      " kcal, " +
      Math.round(sum(completed, "protein") / 7) +
      " g protein"
    : "No meals scheduled";
  $("#shop").before(report);
  $("#addMeal").onclick = () => mealEditor(-1);
  $("#shop").onclick = groceries;
  planner
    .querySelectorAll("[data-edit]")
    .forEach((b) => (b.onclick = () => mealEditor(+b.dataset.edit)));
  planner
    .querySelectorAll("[data-swap]")
    .forEach((b) => (b.onclick = () => mealEditor(+b.dataset.swap, true)));
  planner.querySelectorAll("[data-state]").forEach(
    (b) =>
      (b.onchange = () => {
        rows[b.dataset.state].status = b.value;
        saveDiet();
      }),
  );
}
function navigate() {
  const active = location.hash === "#diet";
  planner.hidden = !active;
  $("main").hidden = active;
  $("#home").classList.toggle("selected", !active);
  $("#dietBtn").classList.toggle("selected", active);
  drawDiet();
  window.scrollTo(0, 0);
}
$("#dietBtn").onclick = () => (location.hash = "diet");
$("#dietToday").onclick = () => {
  weekOffset = 0;
  selected = (date().getDay() + 6) % 7;
  location.hash = "diet";
};
$("#home").onclick = () => {
  location.hash = "";
  window.scrollTo(0, 0);
};
window.addEventListener("hashchange", navigate);
navigate();
