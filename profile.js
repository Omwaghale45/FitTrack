// Height is stored in centimetres. Weight is stored in kilograms.
function calculateBMI(heightCm, weightKg) {
  const heightMetres = heightCm / 100;
  return (weightKg / (heightMetres * heightMetres)).toFixed(1);
}

function measurementFields() {
  return `
    <div class="pair">
      <label>Height (cm)
        <input name="height" type="number" min="1" max="300" step="0.1"
          placeholder="175" value="${state.height ?? ""}" required>
      </label>
      <label>Weight (kg)
        <input name="weight" type="number" min="0.1" max="1000" step="0.1"
          placeholder="70" value="${state.weight ?? ""}" required>
      </label>
    </div>
    <output aria-live="polite"></output>
    ${selectField("goal", "Fitness goal", ["Maintenance", "Muscle gain", "Fat loss"], state.goal)}
    <small>${nutrition.guest ? "Guest mode. Saved only in this browser." : "Saved to your account."} Regenerate a week to apply changes.</small>
  `;
}

function showBMI() {
  const height = form.elements.height;
  const weight = form.elements.weight;
  const result = form.querySelector("output");

  function updateResult() {
    if (height.validity.valid && weight.validity.valid) {
      result.textContent = "BMI " + calculateBMI(height.valueAsNumber, weight.valueAsNumber);
    } else {
      result.textContent = "";
    }
  }

  height.oninput = updateResult;
  weight.oninput = updateResult;
  updateResult();
}

async function saveMeasurements(data) {
  await saveNutrition("profile", { height: data.height, weight: data.weight, goal: data.goal });
  state.goal = data.goal;
  state.height = Number(data.height);
  state.weight = Number(data.weight);
  state.profilePromptSeen = true;
}

function openProfile() {
  const nameField = '<label>Name<input name="person" maxlength="20" required></label>';
  openForm("Your profile", nameField + measurementFields(), (data) => {
    state.name = data.person.trim() || state.name;
    return saveMeasurements(data);
  });
  form.elements.person.value = state.name;
  showBMI();
}

function openGoals() {
  let fields = "";
  for (let i = 0; i < titles.length; i++) {
    const label = titles[i] + " (" + units[i] + ")";
    fields += number("goal" + i, label, state.goals[i], 1, 99999);
  }
  openForm("Daily goals", fields, (data) => {
    state.goals = state.goals.map((goal, i) => Number(data["goal" + i]));
  });
}

$("#profile").onclick = openProfile;
$("#goals").onclick = openGoals;
$("#bmi").onclick = () => {
  openForm("BMI calculator", measurementFields(), saveMeasurements);
  showBMI();
};

// Ask once on this browser. A user can skip and return through the profile menu.
if (!state.profilePromptSeen && !state.height && !state.weight) {
  openForm("Add your measurements", measurementFields(), saveMeasurements);
  showBMI();
  const skip = document.createElement("button");
  skip.type = "button";
  skip.textContent = "Maybe later";
  skip.onclick = () => dialog.close();
  form.append(skip);
  dialog.addEventListener(
    "close",
    () => {
      state.profilePromptSeen = true;
      render();
    },
    { once: true },
  );
}
