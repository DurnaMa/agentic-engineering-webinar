import {
  AVATARS,
  DEFAULT_EXISTING_NAME,
  MAX_PROFILES,
  NAME_MAX_LENGTH
} from "./logic/profiles.js";
import { TOTAL_DAYS } from "./logic/progress.js";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function progressLabel(count) {
  return `${count} von ${TOTAL_DAYS} gelöst`;
}

/**
 * Profile button, picker, management, form and delete confirmation.
 * `onActiveChanged` re-renders the calendar after a profile change,
 * `onClosed({ changed, startup })` decides what happens after the dialog.
 */
export function initProfileUI({ game, announce, onActiveChanged, onClosed }) {
  const button = document.querySelector("#profile-button");
  const dialog = document.querySelector("#profile-dialog");
  const content = document.querySelector("#profile-content");
  const closeButton = document.querySelector("#profile-close");

  let session = { changed: false, startup: false };
  let formCounter = 0;

  /* ---------- Header button ---------- */

  function renderButton() {
    const profile = game.getActiveProfile();

    if (profile.name) {
      button.classList.add("profile-button--named");
      button.innerHTML = `
        <span class="profile-button__avatar" aria-hidden="true">${escapeHtml(profile.avatar)}</span>
        <span class="profile-button__name">${escapeHtml(profile.name)}</span>
      `;
      const label = `Profil: ${profile.name}. Profil wechseln oder verwalten`;
      button.setAttribute("aria-label", label);
      button.title = label;
    } else {
      button.classList.remove("profile-button--named");
      button.innerHTML = `<span class="profile-button__avatar" aria-hidden="true">👤</span>`;
      button.setAttribute("aria-label", "Profile verwalten");
      button.title = "Spielt ihr zu mehreren? Profile anlegen";
    }
  }

  /* ---------- View helpers ---------- */

  function show(html, focusSelector) {
    content.innerHTML = html;
    if (!dialog.open) dialog.showModal();
    const target = focusSelector ? content.querySelector(focusSelector) : null;
    (target ?? content.querySelector("button, input"))?.focus();
  }

  function markChanged() {
    session.changed = true;
    onActiveChanged();
    renderButton();
  }

  function avatarPicker(name, selected, legend) {
    const options = AVATARS.map(
      ({ emoji, label }) => `
        <label class="avatar-option" title="${escapeHtml(label)}">
          <input type="radio" name="${name}" value="${escapeHtml(emoji)}"
            ${emoji === selected ? "checked" : ""} />
          <span class="avatar-option__emoji" aria-hidden="true">${escapeHtml(emoji)}</span>
          <span class="sr-only">${escapeHtml(label)}</span>
        </label>`
    ).join("");

    return `
      <fieldset class="avatar-picker">
        <legend class="field-label">${escapeHtml(legend)}</legend>
        <div class="avatar-grid">${options}</div>
      </fieldset>
    `;
  }

  function nameField(name, value, label) {
    formCounter += 1;
    const id = `${name}-${formCounter}`;
    return `
      <div class="field">
        <label class="field-label" for="${id}">${escapeHtml(label)}</label>
        <input id="${id}" class="answer-input field-input" name="${name}"
          type="text" autocomplete="off" spellcheck="false"
          maxlength="${NAME_MAX_LENGTH}" value="${escapeHtml(value)}"
          aria-describedby="${id}-error" />
        <p id="${id}-error" class="field-error" hidden></p>
      </div>
    `;
  }

  function showFieldError(form, field, message) {
    form.querySelectorAll(".field-error").forEach((element) => {
      element.hidden = true;
      element.textContent = "";
    });
    form.querySelectorAll(".field-input").forEach((input) => {
      input.removeAttribute("aria-invalid");
    });
    const formError = form.querySelector(".form-error");
    formError.hidden = true;

    const input = form.querySelector(`[name="${field}"]`);
    if (!input) {
      formError.textContent = message;
      formError.hidden = false;
      return;
    }

    const error = document.getElementById(`${input.id}-error`);
    error.textContent = message;
    error.hidden = false;
    input.setAttribute("aria-invalid", "true");
    input.focus();
  }

  /* ---------- Picker ---------- */

  function renderPicker() {
    const activeId = game.getActiveProfile().id;
    const items = game
      .getProfiles()
      .map((profile) => {
        const isLast = profile.id === activeId;
        const count = game.getProfileSolvedCount(profile);
        return `
          <li>
            <button class="profile-choice${isLast ? " is-last" : ""}" type="button"
              data-action="choose" data-id="${escapeHtml(profile.id)}">
              <span class="profile-avatar" aria-hidden="true">${escapeHtml(profile.avatar)}</span>
              <span class="profile-choice__text">
                <span class="profile-choice__title">
                  <span class="profile-choice__name">${escapeHtml(profile.name)}</span>
                  ${isLast ? '<span class="profile-badge">Zuletzt gespielt</span>' : ""}
                </span>
                <span class="profile-choice__meta">${progressLabel(count)}</span>
              </span>
            </button>
          </li>`;
      })
      .join("");

    show(
      `
      <p class="eyebrow">Familien-Modus</p>
      <h2 id="profile-title">Wer spielt heute?</h2>
      <p>Jede Person hat ihren eigenen Kalender.</p>
      <ul class="profile-list">${items}</ul>
      <div class="profile-footer">
        <button class="link-button" type="button" data-action="manage">
          Profile verwalten
        </button>
      </div>
    `,
      ".profile-choice.is-last"
    );
  }

  function choose(id) {
    const before = game.getActiveProfile().id;
    const result = game.switchProfile(id);
    if (!result.ok) {
      renderPicker();
      return;
    }
    if (id !== before) markChanged();
    announce(`Jetzt spielt ${game.getActiveProfile().name}.`);
    dialog.close();
  }

  /* ---------- Management ---------- */

  function renderManage(focusSelector) {
    if (game.needsExistingName()) {
      show(
        `
        <p class="eyebrow">Familien-Modus</p>
        <h2 id="profile-title">Spielt ihr zu mehreren?</h2>
        <p>
          Lege für jede Person ein eigenes Profil an. Jedes Profil hat seinen
          eigenen Fortschritt – alles bleibt auf diesem Gerät.
        </p>
        <div class="dialog-actions">
          <button class="button button-secondary" type="button" data-action="close">
            Später
          </button>
          <button class="button button-primary" type="button" data-action="add">
            Profil hinzufügen
          </button>
        </div>
      `,
        '[data-action="add"]'
      );
      return;
    }

    const activeId = game.getActiveProfile().id;
    const canDelete = game.canDeleteProfile();
    const rows = game
      .getProfiles()
      .map((profile) => {
        const isActive = profile.id === activeId;
        const id = escapeHtml(profile.id);
        const name = escapeHtml(profile.name);
        return `
          <li class="profile-row${isActive ? " is-active" : ""}">
            <span class="profile-avatar" aria-hidden="true">${escapeHtml(profile.avatar)}</span>
            <span class="profile-row__text">
              <span class="profile-row__name">${name}</span>
              <span class="profile-row__meta">
                ${progressLabel(game.getProfileSolvedCount(profile))}${isActive ? " · spielt gerade" : ""}
              </span>
            </span>
            <span class="profile-row__actions">
              ${
                isActive
                  ? ""
                  : `<button class="chip-button chip-button--primary" type="button"
                      data-action="choose" data-id="${id}"
                      aria-label="Als ${name} spielen">Spielen</button>`
              }
              <button class="chip-button" type="button" data-action="edit"
                data-id="${id}" aria-label="${name} bearbeiten">Bearbeiten</button>
              ${
                canDelete
                  ? `<button class="chip-button chip-button--danger" type="button"
                      data-action="delete" data-id="${id}"
                      aria-label="${name} löschen">Löschen</button>`
                  : ""
              }
            </span>
          </li>`;
      })
      .join("");

    const canAdd = game.canAddProfile();

    show(
      `
      <p class="eyebrow">Familien-Modus</p>
      <h2 id="profile-title">Profile</h2>
      <ul class="profile-rows">${rows}</ul>
      <div class="profile-footer">
        ${
          canAdd
            ? ""
            : `<p class="profile-hint">Auf einem Gerät sind höchstens ${MAX_PROFILES} Profile möglich.</p>`
        }
        <button class="button button-primary" type="button" data-action="add"
          ${canAdd ? "" : "disabled"}>
          Profil hinzufügen
        </button>
      </div>
    `,
      focusSelector
    );
  }

  /* ---------- Form ---------- */

  function renderForm({ editId = null } = {}) {
    const editing = editId ? game.getProfiles().find((p) => p.id === editId) : null;
    if (editId && !editing) {
      renderManage();
      return;
    }

    const firstFamilyProfile = !editing && game.needsExistingName();
    const current = game.getActiveProfile();
    const newAvatar = editing ? editing.avatar : game.suggestAvatar();

    const existingSection = firstFamilyProfile
      ? `
        <section class="form-section">
          <h3 class="form-section__title">Bisheriger Fortschritt</h3>
          <p class="form-section__hint">
            Der bisherige Fortschritt (${progressLabel(game.getProfileSolvedCount(current))})
            gehört ab jetzt zu diesem Profil.
          </p>
          ${nameField("existingName", DEFAULT_EXISTING_NAME, "Name")}
        </section>`
      : "";

    const title = editing
      ? `${escapeHtml(editing.name)} bearbeiten`
      : firstFamilyProfile
        ? "Profile anlegen"
        : "Neues Profil";

    show(
      `
      <p class="eyebrow">Familien-Modus</p>
      <h2 id="profile-title">${title}</h2>
      <form class="profile-form" novalidate>
        ${existingSection}
        <section class="form-section">
          ${firstFamilyProfile ? '<h3 class="form-section__title">Neues Profil</h3>' : ""}
          ${nameField("name", editing ? editing.name : "", "Name")}
          ${avatarPicker("avatar", newAvatar, "Bild")}
        </section>
        <p class="field-error form-error" role="alert" hidden></p>
        <div class="dialog-actions">
          <button class="button button-secondary" type="button" data-action="back">
            Abbrechen
          </button>
          <button class="button button-primary" type="submit">
            ${editing ? "Speichern" : firstFamilyProfile ? "Profile anlegen" : "Profil anlegen"}
          </button>
        </div>
      </form>
    `,
      firstFamilyProfile ? '[name="existingName"]' : '[name="name"]'
    );

    const form = content.querySelector("form");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);

      if (editing) {
        const result = game.updateProfile(editing.id, {
          name: data.get("name"),
          avatar: data.get("avatar")
        });
        if (!result.ok) {
          showFieldError(form, result.field, result.error);
          return;
        }
        if (editing.id === game.getActiveProfile().id) {
          onActiveChanged();
        }
        renderButton();
        announce(`Profil ${result.profile.name} gespeichert.`);
        renderManage(`[data-action="edit"][data-id="${CSS.escape(editing.id)}"]`);
        return;
      }

      const result = game.addProfile({
        name: data.get("name"),
        avatar: data.get("avatar"),
        existingName: data.get("existingName")
      });
      if (!result.ok) {
        showFieldError(form, result.field, result.error);
        return;
      }
      markChanged();
      announce(`Profil ${result.profile.name} angelegt. Jetzt spielt ${result.profile.name}.`);
      dialog.close();
    });
  }

  /* ---------- Delete ---------- */

  function renderDelete(id) {
    const profile = game.getProfiles().find((entry) => entry.id === id);
    if (!profile) {
      renderManage();
      return;
    }
    const name = escapeHtml(profile.name);

    show(
      `
      <p class="eyebrow">Profil löschen</p>
      <h2 id="profile-title">${escapeHtml(profile.avatar)} ${name} löschen?</h2>
      <p>
        Alle gelösten Türchen von ${name} gehen verloren. Das lässt sich nicht
        rückgängig machen.
      </p>
      <div class="dialog-actions">
        <button class="button button-secondary" type="button" data-action="back">
          Abbrechen
        </button>
        <button class="button button-primary" type="button"
          data-action="confirm-delete" data-id="${escapeHtml(profile.id)}">
          Löschen
        </button>
      </div>
    `,
      '[data-action="back"]'
    );
  }

  function confirmDelete(id) {
    const profile = game.getProfiles().find((entry) => entry.id === id);
    const activeBefore = game.getActiveProfile().id;
    const result = game.deleteProfile(id);
    if (!result.ok) {
      renderManage();
      return;
    }

    if (game.getActiveProfile().id !== activeBefore) {
      markChanged();
    } else {
      renderButton();
    }
    announce(`Profil ${profile?.name ?? ""} gelöscht.`);
    renderManage('[data-action="add"]');
  }

  /* ---------- Events ---------- */

  content.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const { action, id } = target.dataset;

    switch (action) {
      case "choose":
        choose(id);
        break;
      case "manage":
      case "back":
        renderManage();
        break;
      case "add":
        renderForm();
        break;
      case "edit":
        renderForm({ editId: id });
        break;
      case "delete":
        renderDelete(id);
        break;
      case "confirm-delete":
        confirmDelete(id);
        break;
      case "close":
        dialog.close();
        break;
      default:
        break;
    }
  });

  closeButton.addEventListener("click", () => dialog.close());

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    const finished = session;
    session = { changed: false, startup: false };
    content.replaceChildren();
    onClosed(finished);
  });

  button.addEventListener("click", () => {
    session = { changed: false, startup: false };
    if (game.isFamilyMode()) renderPicker();
    else renderManage();
  });

  renderButton();

  return {
    renderButton,
    isOpen: () => dialog.open,
    openStartupPicker() {
      session = { changed: false, startup: true };
      renderPicker();
    }
  };
}
