
import OBR from "@owlbear-rodeo/sdk";

const SANITY_METADATA_KEY =
  "com.limbus-status-manager/sanity-data";

export interface SanityData {
  current: number;
}

function normalizeSanity(value: number): number {
  return Math.min(45, Math.max(-45, Math.round(value)));
}

export async function getCharacterSanity(
  characterId: string,
): Promise<number> {
  const items = await OBR.scene.items.getItems([characterId]);
  const character = items[0];

  if (!character) {
    throw new Error("Character token could not be found.");
  }

  const data = character.metadata[
    SANITY_METADATA_KEY
  ] as SanityData | undefined;

  return normalizeSanity(data?.current ?? 0);
}

export async function setSanityForCharacters(
  characterIds: string[],
  value: number,
): Promise<void> {
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    throw new Error("Sanity must be a whole number.");
  }

  const sanity = normalizeSanity(value);

  for (const characterId of characterIds) {
    await OBR.scene.items.updateItems(
      [characterId],
      (items) => {
        const character = items[0];

        if (!character) return;

        character.metadata[SANITY_METADATA_KEY] = {
          current: sanity,
        };
      },
    );
  }
}

export async function adjustSanityForCharacters(
  characterIds: string[],
  amount: number,
): Promise<void> {
  if (!Number.isFinite(amount) || !Number.isInteger(amount)) {
    throw new Error("Sanity adjustment must be a whole number.");
  }

  for (const characterId of characterIds) {
    const current = await getCharacterSanity(characterId);
    const updated = normalizeSanity(current + amount);

    await setSanityForCharacters([characterId], updated);
  }
}
