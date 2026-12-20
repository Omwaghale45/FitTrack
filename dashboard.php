<?php if (!isset($_SESSION["id"])) {
    header("Location: /");
    exit();
} ?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>FitTrack-IWT | Online Fitness Tracker</title>
    <link rel="stylesheet" href="style.css" />
    <link rel="stylesheet" href="diet.css" />
    <script id="nutrition" type="application/json"><?= json_encode(nutritionData($_SESSION['id']), JSON_HEX_TAG) ?></script>
    <script defer src="app.js"></script>
    <script defer src="diet.js"></script>
    <script defer src="profile.js"></script>
  </head>
  <body data-account="<?= $_SESSION["id"] ?>" data-name="<?= escape($_SESSION["name"]) ?>">
    <header>
      <div class="wrap row">
        <strong class="logo">
          <i data-icon="activity"></i>
          FitTrack-IWT
        </strong>
        <nav>
          <button class="selected" id="home">
            <i data-icon="layout-dashboard"></i>
            Dashboard
          </button>
          <button id="historyBtn">
            <i data-icon="dumbbell"></i>
            Workouts
          </button>
          <button id="dietBtn">
            <i class="leaf"></i>
            Diet Planner
          </button>
          <button id="bmi">
            <i data-icon="calculator"></i>
            BMI Calculator
          </button>
          <button id="timer">
            <i data-icon="timer"></i>
            Timer
            <span id="running"></span>
          </button>
        </nav>
        <div class="row">
          <button id="theme" aria-label="Toggle dark mode"><i data-icon="moon"></i></button>
          <button id="profile" aria-label="Profile and goals">
            <span id="avatar"></span>
            <i data-icon="chevron-down"></i>
          </button>
          <button form="logout">Sign out</button>
        </div>
      </div>
    </header>
    <main class="wrap">
      <section class="hero">
        <div class="date">
          <i data-icon="calendar-days"></i>
          <time></time>
        </div>
        <h1>
          Welcome back,
          <span id="person"></span>
          !
        </h1>
        <p>Every step counts. Keep your momentum going.</p>
        <button class="primary" id="add">
          <i data-icon="plus"></i>
          Log workout
        </button>
      </section>
      <div class="row heading">
        <h2>Today's overview</h2>
        <button id="goals">
          <i data-icon="pencil"></i>
          Edit goals
        </button>
      </div>
      <section id="cards"></section>
      <button id="dietToday" class="panel row"></button>
      <div class="panels">
        <section class="panel">
          <div class="row">
            <h2>Weekly activity</h2>
            <select id="metric" aria-label="Chart metric">
              <option>Active minutes</option>
              <option>Steps</option>
              <option>Calories</option>
              <option>Water</option>
            </select>
          </div>
          <div id="chart"></div>
        </section>
        <section class="panel">
          <div class="row">
            <h2>Today's workouts</h2>
            <button id="view">
              View all
              <i data-icon="arrow-right"></i>
            </button>
          </div>
          <div id="recent"></div>
        </section>
      </div>
      <footer class="row"><span id="status"></span></footer>
    </main>
    <section class="wrap" id="planner" hidden></section>
    <dialog>
      <div class="row">
        <h2 id="title"></h2>
        <button aria-label="Close" id="close"><i data-icon="x"></i></button>
      </div>
      <form></form>
    </dialog>
    <form id="logout" method="post" hidden>
      <input type="hidden" name="csrf" value="<?= $_SESSION[ "csrf" ] ?>" />
      <input type="hidden" name="logout" value="1" />
    </form>
  </body>
</html>

