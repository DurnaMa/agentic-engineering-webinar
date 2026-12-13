import { TOTAL_DAYS } from "./logic/progress.js";
import { isMcAnswerCorrect, isTextAnswerCorrect } from "./logic/answers.js";
import {
  getClickableOrder,
  getSpeedclickSequence,
  isSequenceCorrect
} from "./logic/speedclick.js";
import { createSound } from "./sound.js";
import { initProfileUI } from "./profileUI.js";
import { STORAGE_KEY } from "./storage.js";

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

const SYMBOL_NAMES = {
  "🎁": "Geschenk",
  "⭐": "Stern",
  "🔔": "Glocke",
  "🕯": "Kerze",
  "❄": "Schneeflocke"
};

function symbolName(symbol) {
  return SYMBOL_NAMES[symbol.replace(/️/g, "")] ?? symbol;
}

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
  const dateNotice = document.querySelector("#date-notice");
  const soundToggle = document.querySelector("#sound-toggle");
  const introDialog = document.querySelector("#intro-dialog");
  const introStart = document.querySelector("#intro-start");
  const taskDialog = document.querySelector("#task-dialog");
  const taskContent = document.querySelector("#task-content");
  const taskClose = document.querySelector("#task-close");
  const resetButton = document.querySelector("#reset-button");
  const resetDialog = document.querySelector("#reset-dialog");
  const resetCancel = document.querySelector("#reset-cancel");
  const resetConfirm = document.querySelector("#reset-confirm");
  const seasonDialog = document.querySelector("#season-dialog");
  const seasonStart = document.querySelector("#season-start");
  const seasonDismiss = document.querySelector("#season-dismiss");
  const finaleDialog = document.querySelector("#finale-dialog");
  const finaleScene = document.querySelector("#finale-scene");
  const finaleReplay = document.querySelector("#finale-replay");
  const finaleClose = document.querySelector("#finale-close");
  const liveRegion = document.querySelector("#live-region");
  const calendarHeading = document.querySelector("#calendar-heading");
  const footerNote = document.querySelector("#footer-note");
  const resetText = document.querySelector("#reset-text");

  const sound = createSound(game.getDevice().soundEnabled);
  let lastOpenedDay = null;
  let cleanupTask = null;

  function announce(message) {
    liveRegion.textContent = "";
    window.setTimeout(() => {
      liveRegion.textContent = message;
    }, 60);
  }

  function cleanupCurrentTask() {
    if (!cleanupTask) return;
    cleanupTask();
    cleanupTask = null;
  }

  function renderProgress() {
    const count = game.getSolvedCount();
    const percent = game.getProgressPercent();

    progressText.textContent = `${count} von ${TOTAL_DAYS} gelöst`;
    progressPercent.textContent = `${percent} %`;
    progressBar.style.width = `${percent}%`;
    progressTrack.setAttribute("aria-valuenow", String(count));
    progressTrack.setAttribute(
      "aria-valuetext",
      `${count} von ${TOTAL_DAYS} Türchen gelöst`
    );
  }

  function renderDateNotice() {
    const hint = game.getDateHint();
    dateNotice.hidden = !hint;
    dateNotice.textContent = hint;
  }

  function renderSoundButton() {
    const enabled = sound.isEnabled();
    soundToggle.textContent = enabled ? "🔔" : "🔇";
    soundToggle.setAttribute("aria-pressed", String(enabled));
    soundToggle.setAttribute(
      "aria-label",
      enabled ? "Ton ausschalten" : "Ton einschalten"
    );
    soundToggle.title = enabled ? "Ton ausschalten" : "Ton einschalten";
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

  function renderProfileTexts() {
    // The pre-filled default name "Ich" reads oddly in third person,
    // so it uses the same wording as the single-player mode.
    const profileName = game.getActiveProfile().name;
    const name =
      profileName && profileName.toLocaleLowerCase("de-DE") !== "ich"
        ? profileName
        : null;

    calendarHeading.textContent = name ? `Kalender von ${name}` : "Dein Kalender";
    footerNote.textContent = name
      ? `Der Fortschritt von ${name} bleibt auf diesem Gerät gespeichert.`
      : "Dein Fortschritt bleibt auf diesem Gerät gespeichert.";
    resetText.textContent = name
      ? `Alle gelösten Türchen von ${name} werden wieder verriegelt. Das lässt sich nicht rückgängig machen.`
      : "Alle gelösten Türchen werden wieder verriegelt. Das lässt sich nicht rückgängig machen.";
  }

  function render() {
    renderGrid();
    renderProgress();
    renderDateNotice();
    renderProfileTexts();
  }

  function openDialog() {
    if (!taskDialog.open) taskDialog.showModal();
  }

  function bindCloseButtons() {
    taskContent.querySelectorAll('[data-action="close"]').forEach((button) => {
      button.addEventListener("click", () => taskDialog.close());
    });
  }

  function focusNextTile() {
    const nextDay = game.getNextDay();
    const tile = nextDay
      ? calendar.querySelector(`[data-day="${nextDay}"]`)
      : calendar.querySelector(".tile");
    tile?.focus();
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
    const isFinale = day === TOTAL_DAYS;

    taskContent.innerHTML = `
      <p class="eyebrow">Türchen ${day}</p>
      <h2 id="task-title">Bereits gelöst</h2>
      <p class="reward-text">${escapeHtml(task.reward)}</p>
      <div class="dialog-actions">
        ${
          isFinale
            ? '<button class="button button-primary" type="button" data-action="finale">Finale ansehen</button>'
            : ""
        }
        <button class="button ${isFinale ? "button-secondary" : "button-primary"}" type="button" data-action="close">Schließen</button>
      </div>
    `;
    bindCloseButtons();

    const finaleButton = taskContent.querySelector('[data-action="finale"]');
    finaleButton?.addEventListener("click", () => {
      taskDialog.close();
      openFinale();
    });
    (finaleButton ?? taskContent.querySelector('[data-action="close"]'))?.focus();
  }

  function renderUpcomingGame(task, day) {
    taskContent.innerHTML = `
      <p class="eyebrow">Türchen ${day}</p>
      <h2 id="task-title">${escapeHtml(task.question)}</h2>
      <p class="task-meta">${TASK_TYPE_LABELS[task.type] ?? "Aufgabe"}</p>
      <p>Dieses Mini-Game ist in dieser Version noch nicht verfügbar.</p>
      <button class="button button-primary" type="button" data-action="close">Schließen</button>
    `;
    bindCloseButtons();
  }

  function showReward(task, day) {
    cleanupCurrentTask();

    if (day === TOTAL_DAYS) {
      taskDialog.close();
      openFinale();
      return;
    }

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
      <p class="eyebrow">Türchen ${day}</p>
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

        if (isMcAnswerCorrect(task, index)) {
          answered = true;
          sound.bell();
          const solved = game.completeDay(day);
          cleanupCurrentTask();
          render();

          if (solved) {
            announce(`Richtig! Türchen ${day} ist gelöst.`);
            showReward(task, day);
          } else {
            renderSolved(task, day);
          }
          return;
        }

        sound.click();
        button.classList.add("is-wrong");
        feedback.textContent = "Das war leider nicht richtig. Versuch es noch einmal!";
        window.setTimeout(() => button.classList.remove("is-wrong"), 500);
      });
    });
  }

  function renderText(task, day) {
    taskContent.innerHTML = `
      <p class="eyebrow">Türchen ${day}</p>
      <h2 id="task-title">${escapeHtml(task.question)}</h2>
      <p class="task-meta">${TASK_TYPE_LABELS[task.type] ?? "Aufgabe"}</p>
      <form class="answer-form" novalidate>
        <label class="answer-label" for="answer-input">Deine Antwort</label>
        <div class="answer-row">
          <input
            id="answer-input"
            class="answer-input"
            type="text"
            name="answer"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            enterkeyhint="send"
            aria-describedby="answer-hint feedback"
          />
          <button class="button button-primary" type="submit">Prüfen</button>
        </div>
        <p class="answer-hint" id="answer-hint">Groß-/Kleinschreibung und Leerzeichen spielen keine Rolle.</p>
        <p class="feedback" id="feedback" role="status"></p>
      </form>
    `;

    const form = taskContent.querySelector(".answer-form");
    const input = taskContent.querySelector("#answer-input");
    const feedback = taskContent.querySelector("#feedback");

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      if (!input.value.trim()) {
        sound.click();
        feedback.textContent = "Bitte gib eine Antwort ein.";
        input.focus();
        return;
      }

      if (isTextAnswerCorrect(task, input.value)) {
        sound.bell();
        const solved = game.completeDay(day);
        cleanupCurrentTask();
        render();

        if (solved) {
          announce(`Richtig! Türchen ${day} ist gelöst.`);
          showReward(task, day);
        } else {
          renderSolved(task, day);
        }
        return;
      }

      sound.click();
      feedback.textContent = "Das war leider nicht richtig. Versuch es noch einmal!";
      input.select();
      input.focus();
    });
  }

  function renderSpeedclick(task, day) {
    const target = getSpeedclickSequence(task);
    const clickable = getClickableOrder(task);
    const displayMs = task.displayMs ?? 3000;
    const timeLimitMs = task.timeLimitMs ?? 20000;
    const seconds = Math.round(timeLimitMs / 1000);

    let phase = "intro";
    let easyMode = false;
    let picked = [];
    let remaining = seconds;
    let displayTimer = null;
    let tickTimer = null;
    let resetTimer = null;

    taskContent.innerHTML = `
      <p class="eyebrow">Türchen ${day}</p>
      <h2 id="task-title">${escapeHtml(task.question)}</h2>
      <p class="task-meta">${TASK_TYPE_LABELS[task.type] ?? "Aufgabe"}</p>
      <div class="speedclick">
        <div class="speedclick-intro">
          <p>Fünf Symbole erscheinen kurz. Merke dir ihre Reihenfolge und klicke sie danach in derselben Reihenfolge an. Du hast ${seconds} Sekunden Zeit.</p>
          <label class="toggle">
            <input id="no-time-limit" type="checkbox" />
            Erleichterte Variante: Sequenz bleibt sichtbar, kein Zeitlimit
          </label>
          <button class="button button-primary" type="button" data-action="start">Reihenfolge anzeigen</button>
        </div>
        <div class="speedclick-play" hidden>
          <div class="speedclick-sequence" id="speedclick-sequence" aria-label="Einzuprägende Reihenfolge"></div>
          <p class="speedclick-status" id="speedclick-status" role="status"></p>
          <p class="speedclick-timer" id="speedclick-timer" aria-hidden="true" hidden></p>
          <div class="picked-sequence" id="picked-sequence" aria-label="Deine bisherige Reihenfolge"></div>
          <div class="symbol-grid" id="symbol-grid" role="group" aria-label="Symbole in der gemerkten Reihenfolge anklicken" hidden></div>
          <div class="speedclick-actions">
            <button class="button button-secondary" type="button" data-action="replay" hidden>Reihenfolge nochmal ansehen</button>
            <button class="button button-primary" type="button" data-action="continue" hidden>Weiter zur Eingabe</button>
          </div>
        </div>
      </div>
    `;

    const intro = taskContent.querySelector(".speedclick-intro");
    const startButton = taskContent.querySelector('[data-action="start"]');
    const easyCheckbox = taskContent.querySelector("#no-time-limit");
    const play = taskContent.querySelector(".speedclick-play");
    const sequenceEl = taskContent.querySelector("#speedclick-sequence");
    const statusEl = taskContent.querySelector("#speedclick-status");
    const timerEl = taskContent.querySelector("#speedclick-timer");
    const symbolGrid = taskContent.querySelector("#symbol-grid");
    const pickedEl = taskContent.querySelector("#picked-sequence");
    const replayButton = taskContent.querySelector('[data-action="replay"]');
    const continueButton = taskContent.querySelector('[data-action="continue"]');

    function clearTimers() {
      if (displayTimer) {
        window.clearTimeout(displayTimer);
        displayTimer = null;
      }
      if (tickTimer) {
        window.clearInterval(tickTimer);
        tickTimer = null;
      }
      if (resetTimer) {
        window.clearTimeout(resetTimer);
        resetTimer = null;
      }
    }

    function renderSequence() {
      sequenceEl.replaceChildren(
        ...target.map((symbol) => {
          const span = document.createElement("span");
          span.className = "sequence-symbol";
          span.textContent = symbol;
          span.setAttribute("role", "img");
          span.setAttribute("aria-label", symbolName(symbol));
          return span;
        })
      );
    }

    function renderSymbols() {
      symbolGrid.replaceChildren(
        ...clickable.map((symbol) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "symbol-button";
          button.dataset.symbol = symbol;
          button.setAttribute("aria-label", symbolName(symbol));
          button.textContent = symbol;
          button.addEventListener("click", () => pickSymbol(symbol, button));
          return button;
        })
      );
    }

    function renderPicked() {
      pickedEl.replaceChildren(
        ...picked.map((symbol) => {
          const span = document.createElement("span");
          span.className = "picked-symbol";
          span.textContent = symbol;
          span.setAttribute("aria-label", symbolName(symbol));
          return span;
        })
      );
    }

    function resetPicked() {
      picked = [];
      renderPicked();
      symbolGrid.querySelectorAll(".symbol-button").forEach((button) => {
        button.disabled = false;
        button.classList.remove("is-picked");
      });
    }

    function startTimer() {
      if (easyMode) {
        timerEl.hidden = true;
        return;
      }

      remaining = seconds;
      timerEl.textContent = `${remaining} s`;
      timerEl.hidden = false;
      tickTimer = window.setInterval(() => {
        remaining -= 1;
        timerEl.textContent = `${remaining} s`;

        if (remaining <= 0) {
          window.clearInterval(tickTimer);
          tickTimer = null;
          fail("Die Zeit ist abgelaufen.");
        }
      }, 1000);
    }

    function startInputPhase() {
      if (phase === "solved") return;

      clearTimers();
      phase = "input";
      sequenceEl.hidden = !easyMode;
      symbolGrid.hidden = false;
      replayButton.hidden = easyMode;
      continueButton.hidden = true;
      statusEl.textContent =
        "Klicke die Symbole in der richtigen Reihenfolge an.";
      resetPicked();
      startTimer();
      symbolGrid.querySelector(".symbol-button")?.focus();
    }

    function showSequence() {
      clearTimers();
      phase = "show";
      sequenceEl.hidden = false;
      symbolGrid.hidden = true;
      replayButton.hidden = true;
      continueButton.hidden = !easyMode;
      timerEl.hidden = true;
      statusEl.textContent = easyMode
        ? "Schau dir die Reihenfolge an und klicke dann auf „Weiter zur Eingabe“."
        : "Merke dir die Reihenfolge …";
      renderSequence();
      resetPicked();

      if (easyMode) {
        continueButton.focus();
      } else {
        displayTimer = window.setTimeout(startInputPhase, displayMs);
      }
    }

    function fail(message) {
      if (phase === "solved") return;

      phase = "wrong";
      clearTimers();
      statusEl.textContent = easyMode
        ? `${message} Versuche es noch einmal.`
        : `${message} Schau dir die Reihenfolge noch einmal an.`;
      symbolGrid.querySelectorAll(".symbol-button").forEach((button) => {
        button.disabled = true;
      });

      resetTimer = window.setTimeout(() => {
        resetTimer = null;

        if (easyMode) {
          resetPicked();
          phase = "input";
          statusEl.textContent =
            "Klicke die Symbole in der richtigen Reihenfolge an.";
          startTimer();
          symbolGrid.querySelector(".symbol-button")?.focus();
        } else {
          showSequence();
        }
      }, 1500);
    }

    function pickSymbol(symbol, button) {
      if (phase !== "input" || button.disabled) return;

      sound.click();
      picked.push(symbol);
      button.disabled = true;
      button.classList.add("is-picked");
      renderPicked();

      if (picked.length < target.length) return;

      clearTimers();

      if (isSequenceCorrect(task, picked)) {
        phase = "solved";
        sound.bell();
        const solved = game.completeDay(day);
        cleanupCurrentTask();
        render();

        if (solved) {
          announce(`Richtig! Türchen ${day} ist gelöst.`);
          showReward(task, day);
        } else {
          renderSolved(task, day);
        }
        return;
      }

      fail("Das war leider nicht die richtige Reihenfolge.");
    }

    startButton.addEventListener("click", () => {
      easyMode = easyCheckbox.checked;
      intro.hidden = true;
      play.hidden = false;
      showSequence();
    });

    continueButton.addEventListener("click", startInputPhase);
    replayButton.addEventListener("click", showSequence);

    renderSymbols();
    cleanupTask = clearTimers;
  }

  function openTask(day) {
    cleanupCurrentTask();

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
    } else if (task.type === "text") {
      renderText(task, day);
    } else if (task.type === "speedclick") {
      renderSpeedclick(task, day);
    } else {
      renderUpcomingGame(task, day);
    }

    lastOpenedDay = day;
    sound.click();
    openDialog();

    const focusTarget =
      taskContent.querySelector('[data-action="finale"]') ??
      (task.type === "mc" ? taskContent.querySelector(".option") : null) ??
      (task.type === "text" ? taskContent.querySelector("#answer-input") : null) ??
      (task.type === "speedclick"
        ? taskContent.querySelector('[data-action="start"]')
        : null) ??
      taskContent.querySelector('[data-action="close"]');
    focusTarget?.focus();
  }

  function buildFinaleScene() {
    const sky = finaleScene.querySelector(".finale__sky");
    if (!sky || sky.childElementCount > 0) return;

    const fragment = document.createDocumentFragment();

    for (let index = 0; index < 30; index += 1) {
      const flake = document.createElement("span");
      flake.className = "finale__snow";
      flake.style.setProperty("--finale-x", `${Math.random() * 100}%`);
      flake.style.setProperty("--finale-duration", `${6 + Math.random() * 8}s`);
      flake.style.setProperty("--finale-delay", `${-Math.random() * 10}s`);
      flake.style.setProperty("--finale-size", `${3 + Math.random() * 5}px`);
      fragment.append(flake);
    }

    const colors = ["#b52b2b", "#c9a227", "#f6ecc9"];
    for (let index = 0; index < 12; index += 1) {
      const bauble = document.createElement("span");
      bauble.className = "finale__bauble";
      bauble.style.setProperty("--finale-x", `${5 + Math.random() * 90}%`);
      bauble.style.setProperty("--finale-duration", `${7 + Math.random() * 7}s`);
      bauble.style.setProperty("--finale-delay", `${-Math.random() * 12}s`);
      bauble.style.setProperty("--finale-size", `${10 + Math.random() * 10}px`);
      bauble.style.setProperty(
        "--finale-color",
        colors[index % colors.length]
      );
      fragment.append(bauble);
    }

    sky.replaceChildren(fragment);
  }

  function restartFinale() {
    finaleScene.classList.remove("is-playing");
    void finaleScene.offsetWidth;
    finaleScene.classList.add("is-playing");
  }

  function openFinale() {
    sound.finale();
    if (!finaleDialog.open) finaleDialog.showModal();
    restartFinale();
    finaleClose.focus();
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
    cleanupCurrentTask();

    if (
      finaleDialog.open ||
      seasonDialog.open ||
      introDialog.open ||
      resetDialog.open ||
      profileUI.isOpen()
    ) {
      return;
    }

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
    focusNextTile();
  });

  seasonStart.addEventListener("click", () => {
    game.startSeason();
    render();
    seasonDialog.close();
    announce("Neue Adventssaison gestartet.");
  });

  seasonDismiss.addEventListener("click", () => {
    game.dismissSeasonPrompt(new Date().getFullYear());
    seasonDialog.close();
    announce("Der alte Kalender bleibt geöffnet.");
  });

  seasonDialog.addEventListener("cancel", () => {
    game.dismissSeasonPrompt(new Date().getFullYear());
  });

  seasonDialog.addEventListener("click", (event) => {
    if (event.target !== seasonDialog) return;
    game.dismissSeasonPrompt(new Date().getFullYear());
    seasonDialog.close();
  });

  seasonDialog.addEventListener("close", () => {
    focusNextTile();
  });

  finaleReplay.addEventListener("click", () => {
    sound.finale();
    restartFinale();
  });

  finaleClose.addEventListener("click", () => finaleDialog.close());

  finaleDialog.addEventListener("click", (event) => {
    if (event.target === finaleDialog) finaleDialog.close();
  });

  finaleDialog.addEventListener("close", () => {
    calendar.querySelector(`[data-day="${TOTAL_DAYS}"]`)?.focus();
  });

  soundToggle.addEventListener("click", () => {
    const next = !sound.isEnabled();
    sound.setEnabled(next);
    game.setSoundEnabled(next);
    renderSoundButton();
    if (next) sound.bell();
  });

  /**
   * Shows the dialogs that belong to the active profile or the device:
   * the new-season prompt (per profile) or the intro (once per device).
   * Returns true if a dialog was opened.
   */
  function showProfileStartDialogs() {
    if (game.shouldPromptNewSeason()) {
      seasonDialog.showModal();
      seasonStart.focus();
      return true;
    }
    if (!game.getDevice().introSeen) {
      introDialog.showModal();
      return true;
    }
    return false;
  }

  const profileUI = initProfileUI({
    game,
    announce,
    onActiveChanged: render,
    onClosed({ changed, startup }) {
      if (changed || startup) {
        if (!showProfileStartDialogs()) focusNextTile();
        return;
      }
      document.querySelector("#profile-button")?.focus();
    }
  });

  // Another tab saved changes: pick them up so this tab shows (and later
  // writes on top of) the current profiles and progress.
  window.addEventListener("storage", (event) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    game.refresh();
    render();
    profileUI.renderButton();
  });

  render();
  renderSoundButton();
  buildFinaleScene();

  if (game.isFamilyMode()) {
    profileUI.openStartupPicker();
  } else {
    showProfileStartDialogs();
  }
}
