
import OBR from "@owlbear-rodeo/sdk";
import { statusCatalogue } from "./statuses";

// Keep this key unique to Limbus Status Manager.
const METADATA_KEY = "com.limbus-status-manager/status-data";

export interface ActiveStatus {
  potency: number;
  count: number;
}

export type ChargeEffect = "charge" | "red-eyes" | "penitence";

export interface CharacterStatusData {
  version: 1;
  statuses: Record<string, ActiveStatus>;

  sharedResources: {
    charge?: ActiveStatus;
  };

  activeChargeEffects: ChargeEffect[];
}

function createEmptyStatusData(): CharacterStatusData {
  return {
    version: 1,
    statuses: {},
    sharedResources: {},
    activeChargeEffects: [],
  };
}

function getChargeEffect(statusId: string): ChargeEffect | undefined {
  if (statusId === "charge") return "charge";
  if (statusId.startsWith("red-eyes")) return "red-eyes";
  if (statusId.startsWith("penitence")) return "penitence";
  return undefined;
}

// Read the status data stored on a character.
export async function getCharacterStatusData(
  characterId: string,
): Promise<CharacterStatusData> {
  const items = await OBR.scene.items.getItems([characterId]);
  const character = items[0];

  if (!character) {
    throw new Error("Character token could not be found.");
  }

  const stored = character.metadata[METADATA_KEY] as
    | Partial<CharacterStatusData>
    | undefined;

  if (!stored) return createEmptyStatusData();

  return {
    version: 1,
    statuses: stored.statuses ?? {},
    sharedResources: stored.sharedResources ?? {},
    activeChargeEffects: stored.activeChargeEffects ?? [],
  };
}

// Apply or update a status on one or more characters.
export async function applyStatusToCharacters(
  characterIds: string[],
  familyId: string,
  statusId: string,
  potency: number,
  count: number,
): Promise<void> {
  const family = statusCatalogue.find(
    (entry) => entry.id === familyId,
  );

  const definition = family?.statuses.find(
    (status) => status.id === statusId,
  );

  if (!family || !definition) {
    throw new Error("The selected status could not be found.");
  }

  if (
    !Number.isInteger(potency) ||
    !Number.isInteger(count) ||
    potency < definition.minPotency ||
    potency > definition.maxPotency ||
    count < 0 ||
    count > definition.maxCount
  ) {
    throw new Error("Potency or Count is outside the allowed limits.");
  }

  await OBR.scene.items.updateItems(characterIds, (items) => {
    for (const item of items) {
      if (item.layer !== "CHARACTER") continue;

      const existing = item.metadata[METADATA_KEY] as
        | Partial<CharacterStatusData>
        | undefined;

      const data: CharacterStatusData = {
        version: 1,
        statuses: { ...(existing?.statuses ?? {}) },
        sharedResources: { ...(existing?.sharedResources ?? {}) },
        activeChargeEffects: [
          ...(existing?.activeChargeEffects ?? []),
        ],
      };

      const chargeEffect = getChargeEffect(statusId);

      if (family.sharedResource === "charge" && chargeEffect) {
        if (count === 0) {
          // Removing a specific effect does not erase the shared resource.
          data.activeChargeEffects =
            data.activeChargeEffects.filter(
              (effect) => effect !== chargeEffect,
            );

          // Removing Charge itself clears the shared resource and all effects.
          if (chargeEffect === "charge") {
            delete data.sharedResources.charge;
            data.activeChargeEffects = [];
          }
        } else {
          data.sharedResources.charge = { potency, count };

          if (!data.activeChargeEffects.includes(chargeEffect)) {
            data.activeChargeEffects.push(chargeEffect);
          }
        }
      } else if (count === 0) {
        delete data.statuses[statusId];
      } else {
        data.statuses[statusId] = { potency, count };
      }

      item.metadata[METADATA_KEY] = data;
    }
  });
}

// Remove an ordinary status or a Charge-related effect.
export async function removeStatusFromCharacters(
  characterIds: string[],
  statusId: string,
): Promise<void> {
  await OBR.scene.items.updateItems(characterIds, (items) => {
    for (const item of items) {
      const existing = item.metadata[METADATA_KEY] as
        | Partial<CharacterStatusData>
        | undefined;

      if (!existing) continue;

      const data: CharacterStatusData = {
        version: 1,
        statuses: { ...(existing.statuses ?? {}) },
        sharedResources: { ...(existing.sharedResources ?? {}) },
        activeChargeEffects: [
          ...(existing.activeChargeEffects ?? []),
        ],
      };

      const chargeEffect = getChargeEffect(statusId);

      if (chargeEffect) {
        data.activeChargeEffects =
          data.activeChargeEffects.filter(
            (effect) => effect !== chargeEffect,
          );

        if (chargeEffect === "charge") {
          delete data.sharedResources.charge;
          data.activeChargeEffects = [];
        }
      } else {
        delete data.statuses[statusId];
      }

      item.metadata[METADATA_KEY] = data;
    }
  });
}
