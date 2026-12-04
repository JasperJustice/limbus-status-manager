
import "./style.css";
import OBR from "@owlbear-rodeo/sdk";

import { statusCatalogue } from "./statuses";
import { refreshCharacterStatusDisplays } from "./status-display";
import { refreshShieldDisplays } from "./shield-display";
import { refreshSanityDisplays } from "./sanity-display";
import { setupStatusContextMenu } from "./context-menu";

import {
  applyStatusToCharacters,
  getCharacterStatusData,
} from "./status-store";

import {
  getCharacterShield,
  setShieldForCharacters,
  adjustShieldForCharacters,
} from "./shield-store";

import {
  getCharacterSanity,
  setSanityForCharacters,
  adjustSanityForCharacters,
} from "./sanity-store";

import { setupTurnVfx } from "./turn-vfx";
import { connectTurnEndButton } from "./turn-system";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Application container not found.");
}

// Build the interface
app.innerHTML = `
  <main class="container">
    <header>
      <h1>Limbus Status Manager</h1>
      <p>Status Effect Management</p>
      <button id="turn-end">Turn End</button>
    </header>

    <section class="panel">
      <h2>Target Character</h2>
      <p id="selection-status">Waiting for selection...</p>
      <button id="check-selection">Check Selection</button>
    </section>

    <section class="panel">
      <h2>Status Selection</h2>

      <label for="status-family">Status Family</label>
      <select id="status-family"></select>

      <label for="status-variation">Status Variation</label>
      <select id="status-variation"></select>

      <div class="input-row">
        <div>
          <label for="potency">Potency</label>
          <input id="potency" type="number" min="1" value="1">
        </div>

        <div>
          <label for="count">Count</label>
          <input id="count" type="number" min="0" value="1">
        </div>
      </div>

      <button id="preview-status">Preview Status</button>
    </section>

    <section class="panel preview-panel">
      <h2>Status Preview</h2>
      <div id="preview-content">
        Select a status to begin.
      </div>
    </section>

    <section class="panel">
      <h2>Apply Status</h2>
      <button id="apply-status">
        Apply Status to Selected Characters
      </button>
      <p id="apply-result">No status applied yet.</p>
    </section>

    <section class="panel">
      <h2>Shield Manager</h2>

      <div id="shield-current">
        Select a character to view its Shield.
      </div>

      <h3>Shield Calculator</h3>

      <label for="max-hp">Maximum HP</label>
      <input
        id="max-hp"
        type="number"
        min="1"
        step="1"
        value="36"
      >

      <label for="shield-percentage">
        Shield Percentage (decimal)
      </label>
      <input
        id="shield-percentage"
        type="number"
        min="0"
        step="0.01"
        value="0.20"
      >

      <button id="calculate-shield">
        Calculate and Apply Shield
      </button>

      <h3>Manual Shield Adjustment</h3>

      <label for="shield-adjustment">
        Amount to Add or Subtract
      </label>
      <input
        id="shield-adjustment"
        type="number"
        step="1"
        value="0"
      >

      <p class="input-hint">
        Use positive numbers to add Shield and negative numbers to remove it.
      </p>

      <button id="adjust-shield">
        Apply Shield Adjustment
      </button>

      <p id="shield-result">No Shield changes made yet.</p>
    </section>

    <section class="panel">
      <h2>Sanity Manager</h2>

      <div id="sanity-current">
        Select a character to view its Sanity.
      </div>

      <h3>Set Sanity</h3>

      <label for="sanity-value">
        Sanity Value (-45 to +45)
      </label>
      <input
        id="sanity-value"
        type="number"
        min="-45"
        max="45"
        step="1"
        value="0"
      >

      <p id="sanity-set-chance">
        50% Chance for Heads, 50% for Tails
      </p>

      <button id="set-sanity">
        Set Sanity
      </button>

      <h3>Adjust Sanity</h3>

      <label for="sanity-adjustment">
        Amount to Add or Subtract
      </label>
      <input
        id="sanity-adjustment"
        type="number"
        step="1"
        value="0"
      >

      <p id="sanity-adjust-chance">
        Select a character to preview the adjustment.
      </p>

      <button id="adjust-sanity">
        Apply Sanity Adjustment
      </button>

      <p id="sanity-result">
        No Sanity changes made yet.
      </p>
    </section>

    <section class="panel">
      <h2>Stored Statuses</h2>
      <div id="stored-statuses">
        Select a character and check its stored statuses.
      </div>
      <button id="refresh-statuses">
        Refresh Stored Statuses
      </button>
    </section>

    <p id="connection-status">Connecting...</p>
  </main>
`;

// Interface references
const familySelect =
  document.querySelector<HTMLSelectElement>("#status-family")!;

const variationSelect =
  document.querySelector<HTMLSelectElement>("#status-variation")!;

const potencyInput =
  document.querySelector<HTMLInputElement>("#potency")!;

const countInput =
  document.querySelector<HTMLInputElement>("#count")!;

const selectionStatus =
  document.querySelector<HTMLParagraphElement>("#selection-status")!;

const previewContent =
  document.querySelector<HTMLDivElement>("#preview-content")!;

const connectionStatus =
  document.querySelector<HTMLParagraphElement>("#connection-status")!;

const applyResult =
  document.querySelector<HTMLParagraphElement>("#apply-result")!;

const storedStatuses =
  document.querySelector<HTMLDivElement>("#stored-statuses")!;

// Shield interface references
const shieldCurrent =
  document.querySelector<HTMLDivElement>("#shield-current")!;

const maxHpInput =
  document.querySelector<HTMLInputElement>("#max-hp")!;

const shieldPercentageInput =
  document.querySelector<HTMLInputElement>("#shield-percentage")!;

const shieldAdjustmentInput =
  document.querySelector<HTMLInputElement>("#shield-adjustment")!;

const shieldResult =
  document.querySelector<HTMLParagraphElement>("#shield-result")!;

// Sanity interface references
const sanityCurrent =
  document.querySelector<HTMLDivElement>("#sanity-current")!;

const sanityValueInput =
  document.querySelector<HTMLInputElement>("#sanity-value")!;

const sanityAdjustmentInput =
  document.querySelector<HTMLInputElement>("#sanity-adjustment")!;

const sanitySetChance =
  document.querySelector<HTMLParagraphElement>("#sanity-set-chance")!;

const sanityAdjustChance =
  document.querySelector<HTMLParagraphElement>("#sanity-adjust-chance")!;

const sanityResult =
  document.querySelector<HTMLParagraphElement>("#sanity-result")!;

let selectedCharacters: Array<{ id: string; name: string }> = [];

// Populate the family selector
for (const family of statusCatalogue) {
  const option = document.createElement("option");
  option.value = family.id;
  option.textContent = family.name;
  familySelect.appendChild(option);
}

// Populate variations belonging to the selected family
function updateVariations(): void {
  const family = statusCatalogue.find(
    (entry) => entry.id === familySelect.value,
  );

  variationSelect.innerHTML = "";

  if (!family) return;

  for (const status of family.statuses) {
    const option = document.createElement("option");
    option.value = status.id;
    option.textContent = status.name;
    variationSelect.appendChild(option);
  }

  updateLimits();
}

// Find the currently selected status definition
function getSelectedStatus() {
  const family = statusCatalogue.find(
    (entry) => entry.id === familySelect.value,
  );

  return family?.statuses.find(
    (status) => status.id === variationSelect.value,
  );
}

// Update input limits based on the selected status
function updateLimits(): void {
  const status = getSelectedStatus();

  if (!status) return;

  potencyInput.max = String(status.maxPotency);
  potencyInput.min = String(status.minPotency);

  countInput.max = String(status.maxCount);
  countInput.min = "0";

  potencyInput.value = String(
    Math.min(
      status.maxPotency,
      Math.max(status.minPotency, Number(potencyInput.value) || 1),
    ),
  );

  countInput.value = String(
    Math.min(
      status.maxCount,
      Math.max(0, Number(countInput.value) || 0),
    ),
  );
}

// Preview the selected status
function previewStatus(): void {
  const status = getSelectedStatus();

  if (!status) return;

  const potency = Number(potencyInput.value);
  const count = Number(countInput.value);

  if (
    !Number.isInteger(potency) ||
    !Number.isInteger(count) ||
    potency < status.minPotency ||
    potency > status.maxPotency ||
    count < 0 ||
    count > status.maxCount
  ) {
    previewContent.textContent =
      "Invalid values. Please check the Potency and Count limits.";
    return;
  }

  const rules = status.rules
    .map((rule) => `<li>${rule}</li>`)
    .join("");

  const characterNames = selectedCharacters.length
    ? selectedCharacters.map((character) => character.name).join(", ")
    : "No character selected";

  previewContent.innerHTML = `
    <div class="status-preview">
      <img src="${status.icon}" alt="${status.name}" class="status-icon">

      <div class="status-details">
        <h3>${status.name}</h3>
        <p>Potency: <strong>${potency}</strong></p>
        <p>Count: <strong>${count}</strong></p>
      </div>
    </div>

    <h3>Rules</h3>
    <ul>${rules}</ul>

    <h3>Target</h3>
    <p>${characterNames}</p>

    <p class="preview-notice">
      Preview only. Use Apply Status to save this status.
    </p>
  `;
}

// Refresh the Shield readout and its token indicators
async function refreshShieldPanel(): Promise<void> {
  if (selectedCharacters.length === 0) {
    shieldCurrent.textContent = "Select a character to view its Shield.";
    return;
  }

  const results = [];

  for (const character of selectedCharacters) {
    const shield = await getCharacterShield(character.id);

    results.push(`${character.name}: ${shield} Shield`);
  }

  shieldCurrent.textContent = results.join(" | ");

  await refreshShieldDisplays(
    selectedCharacters.map((character) => character.id),
  );
}

// Calculate coin-flip probabilities from Sanity
function getCoinFlipChance(sanity: number): string {
  const clampedSanity = Math.min(45, Math.max(-45, sanity));

  const heads = 50 + clampedSanity;
  const tails = 100 - heads;

  return `${heads}% Chance for Heads, ${tails}% for Tails`;
}

// Update the direct Sanity probability preview
function updateSanitySetChance(): void {
  const value = Number(sanityValueInput.value);

  if (
    !Number.isInteger(value) ||
    value < -45 ||
    value > 45
  ) {
    sanitySetChance.textContent =
      "Enter a whole number between -45 and +45.";
    return;
  }

  sanitySetChance.textContent = getCoinFlipChance(value);
}

// Update the adjustment probability preview
async function updateSanityAdjustmentChance(): Promise<void> {
  const adjustment = Number(sanityAdjustmentInput.value);

  if (!Number.isInteger(adjustment)) {
    sanityAdjustChance.textContent =
      "Enter a whole number adjustment.";
    return;
  }

  if (selectedCharacters.length === 0) {
    sanityAdjustChance.textContent =
      "Select a character to preview the adjustment.";
    return;
  }

  try {
    const results = [];

    for (const character of selectedCharacters) {
      const current = await getCharacterSanity(character.id);

      const resultingSanity = Math.min(
        45,
        Math.max(-45, current + adjustment),
      );

      results.push(
        `${character.name}: ${resultingSanity} Sanity. ${getCoinFlipChance(resultingSanity)}`,
      );
    }

    sanityAdjustChance.textContent = results.join(" | ");
  } catch (error) {
    console.error("Sanity preview error:", error);
    sanityAdjustChance.textContent =
      "Unable to calculate the adjustment preview.";
  }
}

// Refresh the Sanity readout and token indicators
async function refreshSanityPanel(): Promise<void> {
  if (selectedCharacters.length === 0) {
    sanityCurrent.textContent =
      "Select a character to view its Sanity.";

    sanityAdjustChance.textContent =
      "Select a character to preview the adjustment.";

    return;
  }

  const results = [];

  for (const character of selectedCharacters) {
    const sanity = await getCharacterSanity(character.id);

    results.push(
      `${character.name}: ${sanity} Sanity`,
    );
  }

  sanityCurrent.textContent = results.join(" | ");

  await refreshSanityDisplays(
    selectedCharacters.map((character) => character.id),
  );

  await updateSanityAdjustmentChance();
}

// Refresh the Shield and Sanity readouts
async function refreshCharacterResources(): Promise<void> {
  await refreshShieldPanel();
  await refreshSanityPanel();
}

// Retrieve and display stored status data
async function refreshStoredStatuses(): Promise<void> {
  if (selectedCharacters.length === 0) {
    storedStatuses.textContent = "No character selected.";
    shieldCurrent.textContent = "Select a character to view its Shield.";
    sanityCurrent.textContent = "Select a character to view its Sanity.";
    sanityAdjustChance.textContent =
      "Select a character to preview the adjustment.";
    return;
  }

  try {
    const results = [];

    for (const character of selectedCharacters) {
      const data = await getCharacterStatusData(character.id);

      results.push({
        character: character.name,
        data,
      });
    }

    await refreshCharacterStatusDisplays(
      selectedCharacters.map((character) => character.id),
    );

    storedStatuses.textContent = JSON.stringify(results, null, 2);

    await refreshCharacterResources();
  } catch (error) {
    console.error("Storage retrieval error:", error);
    storedStatuses.textContent = "Unable to retrieve stored statuses.";
  }
}

// Check selected Owlbear characters
document
  .querySelector<HTMLButtonElement>("#check-selection")!
  .addEventListener("click", async () => {
    try {
      const selectedIds = await OBR.player.getSelection();

      if (!selectedIds || selectedIds.length === 0) {
        selectedCharacters = [];
        selectionStatus.textContent = "No objects selected.";
        storedStatuses.textContent = "No character selected.";
        shieldCurrent.textContent = "Select a character to view its Shield.";
        sanityCurrent.textContent = "Select a character to view its Sanity.";
        sanityAdjustChance.textContent =
          "Select a character to preview the adjustment.";
        return;
      }

      const items = await OBR.scene.items.getItems(selectedIds);

      const characters = items.filter(
        (item) => item.layer === "CHARACTER",
      );

      selectedCharacters = characters.map((character) => ({
        id: character.id,
        name: character.name || "Unnamed Character",
      }));

      if (selectedCharacters.length === 0) {
        selectionStatus.textContent =
          "No characters selected. Select a character token.";
        storedStatuses.textContent = "No character selected.";
        shieldCurrent.textContent = "Select a character to view its Shield.";
        sanityCurrent.textContent = "Select a character to view its Sanity.";
        sanityAdjustChance.textContent =
          "Select a character to preview the adjustment.";
        return;
      }

      selectionStatus.textContent =
        selectedCharacters.map((character) => character.name).join(", ");

      OBR.notification.show(
        `Selected ${selectedCharacters.length} character(s)!`,
      );

      await refreshStoredStatuses();
    } catch (error) {
      console.error("Selection error:", error);
      selectionStatus.textContent = "Unable to retrieve selection.";
    }
  });

// Interface events
familySelect.addEventListener("change", updateVariations);
variationSelect.addEventListener("change", updateLimits);

document
  .querySelector<HTMLButtonElement>("#preview-status")!
  .addEventListener("click", previewStatus);

// Apply the selected status to selected characters
document
  .querySelector<HTMLButtonElement>("#apply-status")!
  .addEventListener("click", async () => {
    try {
      if (selectedCharacters.length === 0) {
        applyResult.textContent = "Please select a character first.";
        return;
      }

      const familyId = familySelect.value;
      const statusId = variationSelect.value;
      const potency = Number(potencyInput.value);
      const count = Number(countInput.value);

      await applyStatusToCharacters(
        selectedCharacters.map((character) => character.id),
        familyId,
        statusId,
        potency,
        count,
      );

      applyResult.textContent =
        `Successfully applied ${statusId} to ${selectedCharacters.length} character(s).`;

      OBR.notification.show("Status successfully applied!");

      await refreshStoredStatuses();
    } catch (error) {
      console.error("Status application error:", error);

      applyResult.textContent =
        error instanceof Error ? error.message : "Unable to apply status.";
    }
  });

// Calculate and apply Shield
document
  .querySelector<HTMLButtonElement>("#calculate-shield")!
  .addEventListener("click", async () => {
    try {
      if (selectedCharacters.length === 0) {
        shieldResult.textContent = "Please select a character first.";
        return;
      }

      const maxHp = Number(maxHpInput.value);
      const percentage = Number(shieldPercentageInput.value);

      if (
        !Number.isFinite(maxHp) ||
        !Number.isFinite(percentage) ||
        maxHp <= 0 ||
        percentage < 0
      ) {
        shieldResult.textContent =
          "Please enter a valid Max HP and percentage.";
        return;
      }

      const calculatedShield = Math.floor(maxHp * percentage);

      await setShieldForCharacters(
        selectedCharacters.map((character) => character.id),
        calculatedShield,
      );

      shieldResult.textContent =
        `Calculated and applied ${calculatedShield} Shield.`;

      OBR.notification.show(
        `Applied ${calculatedShield} Shield!`,
      );

      await refreshShieldPanel();
    } catch (error) {
      console.error("Shield calculation error:", error);

      shieldResult.textContent =
        error instanceof Error ? error.message : "Unable to calculate Shield.";
    }
  });

// Manually add or subtract Shield
document
  .querySelector<HTMLButtonElement>("#adjust-shield")!
  .addEventListener("click", async () => {
    try {
      if (selectedCharacters.length === 0) {
        shieldResult.textContent = "Please select a character first.";
        return;
      }

      const adjustment = Number(shieldAdjustmentInput.value);

      if (!Number.isInteger(adjustment)) {
        shieldResult.textContent =
          "Please enter a whole number for the adjustment.";
        return;
      }

      await adjustShieldForCharacters(
        selectedCharacters.map((character) => character.id),
        adjustment,
      );

      shieldResult.textContent =
        `Adjusted Shield by ${adjustment >= 0 ? "+" : ""}${adjustment}.`;

      OBR.notification.show("Shield successfully adjusted!");

      await refreshShieldPanel();
    } catch (error) {
      console.error("Shield adjustment error:", error);

      shieldResult.textContent =
        error instanceof Error ? error.message : "Unable to adjust Shield.";
    }
  });

// Update the probability preview when entering a Sanity value
sanityValueInput.addEventListener(
  "input",
  updateSanitySetChance,
);

// Update the probability preview when entering an adjustment
sanityAdjustmentInput.addEventListener(
  "input",
  () => {
    void updateSanityAdjustmentChance();
  },
);

// Set Sanity directly
document
  .querySelector<HTMLButtonElement>("#set-sanity")!
  .addEventListener("click", async () => {
    try {
      if (selectedCharacters.length === 0) {
        sanityResult.textContent =
          "Please select a character first.";
        return;
      }

      const sanity = Number(sanityValueInput.value);

      if (
        !Number.isInteger(sanity) ||
        sanity < -45 ||
        sanity > 45
      ) {
        sanityResult.textContent =
          "Sanity must be a whole number between -45 and +45.";
        return;
      }

      await setSanityForCharacters(
        selectedCharacters.map((character) => character.id),
        sanity,
      );

      sanityResult.textContent =
        `Set Sanity to ${sanity} for ${selectedCharacters.length} character(s).`;

      OBR.notification.show("Sanity successfully set!");

      await refreshSanityPanel();
    } catch (error) {
      console.error("Sanity setting error:", error);

      sanityResult.textContent =
        error instanceof Error
          ? error.message
          : "Unable to set Sanity.";
    }
  });

// Add or subtract Sanity
document
  .querySelector<HTMLButtonElement>("#adjust-sanity")!
  .addEventListener("click", async () => {
    try {
      if (selectedCharacters.length === 0) {
        sanityResult.textContent =
          "Please select a character first.";
        return;
      }

      const adjustment = Number(sanityAdjustmentInput.value);

      if (!Number.isInteger(adjustment)) {
        sanityResult.textContent =
          "Please enter a whole number for the adjustment.";
        return;
      }

      await adjustSanityForCharacters(
        selectedCharacters.map((character) => character.id),
        adjustment,
      );

      sanityResult.textContent =
        `Adjusted Sanity by ${adjustment >= 0 ? "+" : ""}${adjustment}.`;

      OBR.notification.show("Sanity successfully adjusted!");

      await refreshSanityPanel();
    } catch (error) {
      console.error("Sanity adjustment error:", error);

      sanityResult.textContent =
        error instanceof Error
          ? error.message
          : "Unable to adjust Sanity.";
    }
  });

// Manually refresh stored status data
document
  .querySelector<HTMLButtonElement>("#refresh-statuses")!
  .addEventListener("click", refreshStoredStatuses);

// Initialize the interface
updateVariations();
updateSanitySetChance();

OBR.onReady(async () => {
  connectionStatus.textContent = "Connected to Owlbear Rodeo!";

  await setupTurnVfx();
  await setupStatusContextMenu();

  const turnEndButton =
    document.querySelector<HTMLButtonElement>("#turn-end");

  await connectTurnEndButton(turnEndButton);
});