
import OBR from "@owlbear-rodeo/sdk";

const SHIELD_METADATA_KEY =
  "com.limbus-status-manager/shield-data";

export interface ShieldData {
  current: number;
}

function normalizeShield(value: number): number {
  return Math.max(0, Math.floor(value));
}

export async function getCharacterShield(
  characterId: string,
): Promise<number> {
  const items = await OBR.scene.items.getItems([characterId]);
  const character = items[0];

  if (!character) {
    throw new Error("Character token could not be found.");
  }

  const data = character.metadata[
    SHIELD_METADATA_KEY
  ] as ShieldData | undefined;

  return normalizeShield(data?.current ?? 0);
}

export async function setShieldForCharacters(
  characterIds: string[],
  value: number,
): Promise<void> {
  if (!Number.isFinite(value)) {
    throw new Error("Shield must be a valid number.");
  }

  const shield = normalizeShield(value);

  for (const characterId of characterIds) {
    await OBR.scene.items.updateItems(
      [characterId],
      (items) => {
        const character = items[0];

        if (!character) return;

        character.metadata[SHIELD_METADATA_KEY] = {
          current: shield,
        };
      },
    );
  }
}

export async function adjustShieldForCharacters(
  characterIds: string[],
  amount: number,
): Promise<void> {
  if (!Number.isFinite(amount) || !Number.isInteger(amount)) {
    throw new Error("Shield adjustment must be a whole number.");
  }

  for (const characterId of characterIds) {
    const current = await getCharacterShield(characterId);
    const updated = Math.max(0, current + amount);

    await setShieldForCharacters([characterId], updated);
  }
}
