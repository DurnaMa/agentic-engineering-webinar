import { TOTAL_DAYS } from "./logic/progress.js";

const STATUS_LABELS = {
  locked: "verriegelt",
  available: "spielbar",
  waiting: "freigeschaltet, wartet auf ein vorheriges Türchen",
  solved: "gelöst"
};

const STATUS_SHORT = {
  locked: "zu",
  available: "offen",
  waiting: "wartet",
  solved: "gelöst"
};

const STATUS_ICONS = {
  locked: "🔒",
  available: "✨",
  waiting: "⏳",
  solved: "✓"
};

const TILE_LABELS = {
  locked: "",
  available: "Öffnen",
  waiting: "Wartet",
  solved: "Ansehen"
};

const TASK_TYPE_LABELS = {
  mc: "Multiple-Choice",
  text: "Texteingabe",
  speedclick: "Geschicklichkeit"
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function extractEmoji(value) {
  const match = String(value).match(/\p{Extended_Pictographic}/u);
  return match ? match[0] : "🎁";
}

function stripEmoji(value) {
  return String(value)
    .replace(/[\p{Extended_Pictographic}️‍]/gu, "")
    .trim();
}

export function initUI(game) {
  const calendar = document.querySelector("#calendar");
  const progressText = document.querySelector("#progress-text");
  const progressPercent = document.querySelector("#progress-percent");
  const progressBar = document.querySelector("#progress-bar");
  const progressTrack = document.querySelector(".progress-track");
  const introDialog = document.querySelector("#intro-dialog");
  const introStart = document.querySelector("#intro-start");
  const taskDialog = document.querySelector("#task-dialog");
  const taskContent = document.querySelector("#task-content");
  const taskClose = document.querySelector("#task-close");
  const resetButton = document.querySelector("#reset-button");
  const resetDialog = document.querySelector("#reset-dialog");
  const resetCancel = document.querySelector("#reset-cancel");
  const resetConfirm = document.querySelector("#reset-confirm");
  const liveRegion = document.querySelector("#live-region");
  let lastOpenedDay = null;

  function announce(message) {
    liveRegion.textContent = "";
    window.setTimeout(() => {
      liveRegion.textContent = message;
    }, 60);
  }

  function renderProgress() {
    const count = game.getSolvedCount();
    const percent = game.getProgressPercent();

    progressText.textContent = `${count} von ${TOTAL_DAYS} gelöst`;
    progressPercent.textContent = `${percent} %`;
    progressBar.style.width = `${percent}%`;
    progressTrack.setAttribute("aria-valuenow", String(count));
    progressTrack.setAttribute("aria-valuetext", `${count} von ${TOTAL_DAYS} Türchen gelöst`);
  }

  function createTile({ day, size }) {
    const status = game.getDayState(day);
    const button = document.createElement("button");

    button.type = "button";
    button.className = `tile tile--${size} tile--${status}`;
    button.dataset.day = String(day);
    button.setAttribute("aria-label", `Türchen ${day}, ${STATUS_LABELS[status]}`);
    if (status === "locked") button.setAttribute("aria-disabled", "true");

    const top = document.createElement("span");
    top.className = "tile__top";

    const statusLabel = document.createElement("span");
    statusLabel.className = "tile__status";
    statusLabel.textContent = STATUS_SHORT[status];

    const icon = document.createElement("span");
    icon.className = "tile__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = STATUS_ICONS[status];

    top.append(statusLabel, icon);

    const dayNumber = document.createElement("span");
    dayNumber.className = "tile__day";
    dayNumber.textContent = String(day);

    const label = document.createElement("span");
    label.className = "tile__label";
    label.textContent = TILE_LABELS[status];

    button.append(top, dayNumber, label);
    return button;
  }

  function renderGrid() {
    calendar.replaceChildren(...game.getGrid().map(createTile));
  }

  function render() {
    renderGrid();
    renderProgress();
  }

  function openDialog() {
    if (!taskDialog.open) taskDialog.showModal();
  }

  function bindCloseButtons() {
    taskContent.querySelectorAll('[data-action="close"]').forEach((button) => {
      button.addEventListener("click", () => taskDialog.close());
    });
  }

  function renderWaiting(day, requiredDay) {
    taskContent.innerHTML = `
      <p class="eyebrow">Türchen ${day}</p>
      <h2 id="task-title">Noch nicht ganz so weit</h2>
      <p>Dieses Türchen ist schon freigeschaltet, aber die Türchen davor fehlen noch. Löse zuerst Türchen ${requiredDay}.</p>
      <button class="button button-primary" type="button" data-action="close">Verstanden</button>
    `;
    bindCloseButtons();
  }

  function renderSolved(task, day) {
    taskContent.innerHTML = `
      <p class="eyebrow">Türchen ${day}</p>
      <h2 id="task-title">Bereits gelöst</h2>
      <p class="reward-text">${escapeHtml(task.reward)}</p>
      <button class="button button-primary" type="button" data-action="close">Schließen</button>
    `;
    bindCloseButtons();
    taskContent.querySelector('[data-action="close"]')?.focus();
  }

  function renderUpcomingGame(task, day) {
    taskContent.innerHTML = `
      <p class="eyebrow">Türchen ${day}</p>
      <h2 id="task-title">${escapeHtml(task.question)}</h2>
      <p class="task-meta">${TASK_TYPE_LABELS[task.type] ?? "Aufgabe"}</p>
      <p>Dieses Mini-Game wird im nächsten Epic freigeschaltet. Der Kalender funktioniert bereits – hier fehlt nur noch die Spielansicht.</p>
      <button class="button button-primary" type="button" data-action="close">Schließen</button>
    `;
    bindCloseButtons();
  }

  function showReward(task, day) {
    const emoji = extractEmoji(task.reward);
    const text = stripEmoji(task.reward) || "Geschafft!";

    taskContent.innerHTML = `
      <p class="eyebrow">Türchen ${day} gelöst</p>
      <h2 id="task-title">Geschafft!</h2>
      <div class="reward">
        <span class="reward__emoji" aria-hidden="true">${emoji}</span>
        <p class="reward-text">${escapeHtml(text)}</p>
      </div>
      <button class="button button-primary" type="button" data-action="close">Weiter</button>
    `;
    bindCloseButtons();
    taskContent.querySelector('[data-action="close"]')?.focus();
  }

  function renderMc(task, day) {
    taskContent.innerHTML = `
      <p class="eyebrow">Türchen ${task.day}</p>
      <h2 id="task-title">${escapeHtml(task.question)}</h2>
      <p class="task-meta">${TASK_TYPE_LABELS[task.type] ?? "Aufgabe"}</p>
      <div class="options" role="group" aria-label="Antwortmöglichkeiten">
        ${task.options
          .map(
            (option, index) => `
          <button class="option" type="button" data-index="${index}">
            <span class="option-letter">${String.fromCharCode(65 + index)}</span>
            <span>${escapeHtml(option)}</span>
          </button>
        `
          )
          .join("")}
      </div>
      <p class="feedback" id="feedback" role="status"></p>
    `;

    const optionButtons = [...taskContent.querySelectorAll(".option")];
    const feedback = taskContent.querySelector("#feedback");
    let answered = false;

    optionButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (answered) return;

        const index = Number(button.dataset.index);

        if (index === task.correctIndex) {
          answered = true;
          const solved = game.completeDay(day);
          render();

          if (solved) {
            announce(`Richtig! Türchen ${day} ist gelöst.`);
            showReward(task, day);
          } else {
            renderSolved(task, day);
          }
          return;
        }

        button.classList.add("is-wrong");
        feedback.textContent = "Das war leider nicht richtig. Versuch es noch einmal!";
        window.setTimeout(() => button.classList.remove("is-wrong"), 500);
      });
    });
  }

  function openTask(day) {
    const result = game.openDay(day);
    const task = result.task;

    if (!task) return;

    if (result.status === "locked") {
      announce(`Türchen ${day} ist noch verriegelt.`);
      return;
    }

    if (result.status === "waiting") {
      renderWaiting(day, result.requiredDay ?? day - 1);
    } else if (result.status === "solved") {
      renderSolved(task, day);
    } else if (task.type === "mc") {
      renderMc(task, day);
    } else {
      renderUpcomingGame(task, day);
    }

    lastOpenedDay = day;
    openDialog();

    if (task.type === "mc" && result.status === "available") {
      taskContent.querySelector(".option")?.focus();
    } else {
      taskContent.querySelector('[data-action="close"]')?.focus();
    }
  }

  calendar.addEventListener("click", (event) => {
    const tile = event.target.closest(".tile");
    if (!tile) return;
    if (tile.getAttribute("aria-disabled") === "true") return;
    openTask(Number(tile.dataset.day));
  });

  taskClose.addEventListener("click", () => taskDialog.close());

  taskDialog.addEventListener("click", (event) => {
    if (event.target === taskDialog) taskDialog.close();
  });

  taskDialog.addEventListener("close", () => {
    if (lastOpenedDay === null) return;
    const tile = calendar.querySelector(`[data-day="${lastOpenedDay}"]`);
    tile?.focus();
  });

  resetButton.addEventListener("click", () => {
    if (!resetDialog.open) resetDialog.showModal();
  });

  resetCancel.addEventListener("click", () => resetDialog.close());

  resetDialog.addEventListener("click", (event) => {
    if (event.target === resetDialog) resetDialog.close();
  });

  resetConfirm.addEventListener("click", () => {
    game.reset();
    render();
    resetDialog.close();
    announce("Der Fortschritt wurde zurückgesetzt.");
  });

  introStart.addEventListener("click", () => {
    game.markIntroSeen();
    introDialog.close();
  });

  introDialog.addEventListener("cancel", () => {
    game.markIntroSeen();
  });

  introDialog.addEventListener("click", (event) => {
    if (event.target === introDialog) {
      game.markIntroSeen();
      introDialog.close();
    }
  });

  introDialog.addEventListener("close", () => {
    const nextDay = game.getNextDay();
    if (nextDay === null) return;
    const tile = calendar.querySelector(`[data-day="${nextDay}"]`);
    tile?.focus();
  });

  render();

  if (!game.getState().introSeen) {
    introDialog.showModal();
  }
}
