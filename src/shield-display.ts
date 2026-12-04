
import OBR, { buildShape, buildText } from "@owlbear-rodeo/sdk";
import { getCharacterShield } from "./shield-store";

const SHIELD_DISPLAY_METADATA_KEY =
  "com.limbus-status-manager/shield-display";

interface ShieldDisplayMetadata {
  characterId: string;
  part: "circle" | "number";
}

export const shieldDisplaySettings = {
  size: 36,
  offsetX: -70,
  offsetY: 65,

  // Positive X moves right, negative X moves left.
  numberOffsetX: -18,
  numberOffsetY: -18,

  backgroundColor: "#25262b",
  borderColor: "#2a21a7",
  textColor: "#ffffff",

  borderWidth: 2,
  fontSize: 18,
};

function createShieldMetadata(
  characterId: string,
  part: ShieldDisplayMetadata["part"],
) {
  return {
    [SHIELD_DISPLAY_METADATA_KEY]: {
      characterId,
      part,
    } satisfies ShieldDisplayMetadata,
  };
}

export async function refreshShieldDisplays(
  characterIds: string[],
): Promise<void> {
  for (const characterId of characterIds) {
    const items = await OBR.scene.items.getItems([characterId]);
    const character = items[0];

    if (!character) continue;

    const shield = await getCharacterShield(characterId);

    // Remove the previous Shield display.
    const existingItems = await OBR.scene.items.getItems();

    const oldDisplayIds = existingItems
      .filter((item) => {
        const metadata = item.metadata[
          SHIELD_DISPLAY_METADATA_KEY
        ] as ShieldDisplayMetadata | undefined;

        return metadata?.characterId === characterId;
      })
      .map((item) => item.id);

    if (oldDisplayIds.length > 0) {
      await OBR.scene.items.deleteItems(oldDisplayIds);
    }

    // Do not display an indicator when Shield is zero.
    if (shield <= 0) continue;

    const x =
      character.position.x + shieldDisplaySettings.offsetX;

    const y =
      character.position.y + shieldDisplaySettings.offsetY;

    // Create the circular background.
    const circle = buildShape()
      .shapeType("CIRCLE")
      .width(shieldDisplaySettings.size)
      .height(shieldDisplaySettings.size)
      .fillColor(shieldDisplaySettings.backgroundColor)
      .fillOpacity(0.95)
      .strokeColor(shieldDisplaySettings.borderColor)
      .strokeWidth(shieldDisplaySettings.borderWidth)
      .position({ x, y })
      .attachedTo(characterId)
      .layer("ATTACHMENT")
      .metadata(createShieldMetadata(characterId, "circle"))
      .disableHit(true)
      .build();

    circle.disableAttachmentBehavior = ["SCALE", "ROTATION"];

    // Add the circle first.
    await OBR.scene.items.addItems([circle]);

    // Create the Shield number using the same configuration
    // as the working status numbers.
    const number = buildText()
      .name("shield-number")
      .plainText(String(shield))
      .textType("PLAIN")
      .width(shieldDisplaySettings.size)
      .height(shieldDisplaySettings.size)
      .fontSize(shieldDisplaySettings.fontSize)
      .fontFamily("Arial")
      .fontWeight(700)
      .fillColor(shieldDisplaySettings.textColor)
      .strokeColor("#000000")
      .strokeWidth(1)
      .textAlign("CENTER")
      .textAlignVertical("MIDDLE")
      .position({
        x: x + shieldDisplaySettings.numberOffsetX,
        y: y + shieldDisplaySettings.numberOffsetY,
      })
      .attachedTo(characterId)
      .layer("ATTACHMENT")
      .metadata(createShieldMetadata(characterId, "number"))
      .disableHit(true)
      .build();

    number.disableAttachmentBehavior = ["SCALE", "ROTATION"];

    await OBR.scene.items.addItems([number]);
  }
}