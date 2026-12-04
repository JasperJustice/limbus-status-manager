
import OBR, { buildShape, buildText } from "@owlbear-rodeo/sdk";
import { getCharacterSanity } from "./sanity-store";

const SANITY_DISPLAY_METADATA_KEY =
  "com.limbus-status-manager/sanity-display";

interface SanityDisplayMetadata {
  characterId: string;
  part: "circle" | "number";
}

export const sanityDisplaySettings = {
  size: 36,

  // Position of the indicator relative to the character.
  offsetX: 70,
  offsetY: 65,

  // Fine-tune the number inside the circle.
  numberOffsetX: -18,
  numberOffsetY: -18,

  neutralColor: "#F5F5F0",
  negativeColor: "#8B0000",
  positiveColor: "#87CEFA",

  borderColor: "#ffffff",
  textColor: "#ffffff",

  borderWidth: 2,
  fontSize: 18,
};

function createSanityMetadata(
  characterId: string,
  part: SanityDisplayMetadata["part"],
) {
  return {
    [SANITY_DISPLAY_METADATA_KEY]: {
      characterId,
      part,
    } satisfies SanityDisplayMetadata,
  };
}

function interpolateColor(
  start: string,
  end: string,
  amount: number,
): string {
  const startValue = parseInt(start.slice(1), 16);
  const endValue = parseInt(end.slice(1), 16);

  const startR = (startValue >> 16) & 255;
  const startG = (startValue >> 8) & 255;
  const startB = startValue & 255;

  const endR = (endValue >> 16) & 255;
  const endG = (endValue >> 8) & 255;
  const endB = endValue & 255;

  const r = Math.round(startR + (endR - startR) * amount);
  const g = Math.round(startG + (endG - startG) * amount);
  const b = Math.round(startB + (endB - startB) * amount);

  return (
    "#" +
    [r, g, b]
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("")
  );
}

export function getSanityColor(sanity: number): string {
  const value = Math.min(45, Math.max(-45, sanity));
  const intensity = Math.abs(value) / 45;

  if (value < 0) {
    return interpolateColor(
      sanityDisplaySettings.neutralColor,
      sanityDisplaySettings.negativeColor,
      intensity,
    );
  }

  if (value > 0) {
    return interpolateColor(
      sanityDisplaySettings.neutralColor,
      sanityDisplaySettings.positiveColor,
      intensity,
    );
  }

  return sanityDisplaySettings.neutralColor;
}

function createSanityNumber(
  characterId: string,
  sanity: number,
  x: number,
  y: number,
) {
  const displayValue = sanity > 0 ? `+${sanity}` : String(sanity);

  const number = buildText()
    .name("sanity-number")
    .plainText(displayValue)
    .textType("PLAIN")
    .width(sanityDisplaySettings.size)
    .height(sanityDisplaySettings.size)
    .fontSize(sanityDisplaySettings.fontSize)
    .fontFamily("Arial")
    .fontWeight(700)
    .fillColor(sanityDisplaySettings.textColor)
    .strokeColor("#000000")
    .strokeWidth(1)
    .textAlign("CENTER")
    .textAlignVertical("MIDDLE")
    .position({
      x: x + sanityDisplaySettings.numberOffsetX,
      y: y + sanityDisplaySettings.numberOffsetY,
    })
    .attachedTo(characterId)
    .layer("ATTACHMENT")
    .metadata(createSanityMetadata(characterId, "number"))
    .disableHit(true)
    .build();

  number.disableAttachmentBehavior = ["SCALE", "ROTATION"];

  return number;
}

export async function refreshSanityDisplays(
  characterIds: string[],
): Promise<void> {
  for (const characterId of characterIds) {
    const items = await OBR.scene.items.getItems([characterId]);
    const character = items[0];

    if (!character) continue;

    const sanity = await getCharacterSanity(characterId);

    // Remove the previous Sanity display.
    const existingItems = await OBR.scene.items.getItems();

    const oldDisplayIds = existingItems
      .filter((item) => {
        const metadata = item.metadata[
          SANITY_DISPLAY_METADATA_KEY
        ] as SanityDisplayMetadata | undefined;

        return metadata?.characterId === characterId;
      })
      .map((item) => item.id);

    if (oldDisplayIds.length > 0) {
      await OBR.scene.items.deleteItems(oldDisplayIds);
    }

    const x =
      character.position.x + sanityDisplaySettings.offsetX;

    const y =
      character.position.y + sanityDisplaySettings.offsetY;

    const circle = buildShape()
      .shapeType("CIRCLE")
      .width(sanityDisplaySettings.size)
      .height(sanityDisplaySettings.size)
      .fillColor(getSanityColor(sanity))
      .fillOpacity(0.95)
      .strokeColor(sanityDisplaySettings.borderColor)
      .strokeWidth(sanityDisplaySettings.borderWidth)
      .position({ x, y })
      .attachedTo(characterId)
      .layer("ATTACHMENT")
      .metadata(createSanityMetadata(characterId, "circle"))
      .disableHit(true)
      .build();

    circle.disableAttachmentBehavior = ["SCALE", "ROTATION"];

    // Add the circle before the number.
    await OBR.scene.items.addItems([circle]);

    const number = createSanityNumber(
      characterId,
      sanity,
      x,
      y,
    );

    await OBR.scene.items.addItems([number]);
  }
}
