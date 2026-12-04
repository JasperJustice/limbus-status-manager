
import OBR, { buildImage, buildText } from "@owlbear-rodeo/sdk";

import { getCharacterStatusData } from "./status-store";
import { statusDisplaySettings } from "./display-settings";
import {
  statusCatalogue,
  getChargeEnhancementStage,
} from "./statuses";

const DISPLAY_METADATA_KEY =
  "com.limbus-status-manager/status-display";

interface DisplayMetadata {
  characterId: string;
  statusId: string;
  part: "icon" | "potency" | "count";
}

async function getImageDimensions(
  imageUrl: string,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      resolve({
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
    };

    image.onerror = () => {
      reject(new Error(`Could not load image: ${imageUrl}`));
    };

    image.src = imageUrl;
  });
}

function createDisplayMetadata(
  characterId: string,
  statusId: string,
  part: DisplayMetadata["part"],
) {
  return {
    [DISPLAY_METADATA_KEY]: {
      characterId,
      statusId,
      part,
    } satisfies DisplayMetadata,
  };
}

async function createStatusIcon(
  characterId: string,
  statusId: string,
  iconPath: string,
  x: number,
  y: number,
) {
  const imageUrl = new URL(iconPath, window.location.href).toString();
  const dimensions = await getImageDimensions(imageUrl);

  const image = buildImage(
    {
      url: imageUrl,
      mime: "image/png",
      width: dimensions.width,
      height: dimensions.height,
    },
    {
      dpi: dimensions.width / statusDisplaySettings.iconGridSize,
      offset: {
        x: dimensions.width / 2,
        y: dimensions.height / 2,
      },
    },
  )
    .position({ x, y })
    .attachedTo(characterId)
    .layer("ATTACHMENT")
    .metadata(createDisplayMetadata(characterId, statusId, "icon"))
    .disableHit(true)
    .build();

  image.disableAttachmentBehavior = ["SCALE", "ROTATION"];

  return image;
}


function createStatusNumber(
  characterId: string,
  statusId: string,
  part: "potency" | "count",
  value: number,
  x: number,
  y: number,
) {
  const text = buildText()
    .name(`${statusId}-${part}`)
    .plainText(String(value))
    .textType("PLAIN")
    .width(statusDisplaySettings.textWidth)
    .height(statusDisplaySettings.textHeight)
    .fontSize(statusDisplaySettings.fontSize)
    .fontFamily("Arial")
    .fontWeight(700)
    .fillColor(statusDisplaySettings.textColor)
    .strokeColor(statusDisplaySettings.outlineColor)
    .strokeWidth(statusDisplaySettings.outlineWidth)
    .textAlign("CENTER")
    .textAlignVertical("MIDDLE")
    .position({ x, y })
    .attachedTo(characterId)
    .layer("ATTACHMENT")
    .metadata(createDisplayMetadata(characterId, statusId, part))
    .disableHit(true)
    .build();

  text.disableAttachmentBehavior = ["SCALE", "ROTATION"];

  return text;
}


export async function refreshCharacterStatusDisplays(
  characterIds: string[],
) {
  for (const characterId of characterIds) {
    const items = await OBR.scene.items.getItems([characterId]);
    const character = items[0];

    if (!character) {
      continue;
    }

    const data = await getCharacterStatusData(characterId);

    const activeStatuses: Array<
      [string, { potency: number; count: number }]
    > = Object.entries(data.statuses).filter(
      ([, values]) => values.count > 0,
    );

    const charge = data.sharedResources.charge;

    if (charge && charge.count > 0) {
      const stage = getChargeEnhancementStage(charge.count);

      for (const effect of data.activeChargeEffects ?? []) {
        let displayStatusId: string | undefined;

        switch (effect) {
          case "charge":
            displayStatusId = "charge";
            break;

          case "red-eyes":
            displayStatusId = stage.redEyes;
            break;

          case "penitence":
            displayStatusId = stage.penitence;
            break;
        }

        if (displayStatusId) {
          activeStatuses.push([displayStatusId, charge]);
        }
      }
    }

    const newItems = [];

    for (let index = 0; index < activeStatuses.length; index++) {
      const [statusId, values] = activeStatuses[index];

      const definition = statusCatalogue
        .flatMap((family) => family.statuses)
        .find((status) => status.id === statusId);

      if (!definition) {
        continue;
      }

      const x =
        character.position.x +
        statusDisplaySettings.startOffsetX +
        index * statusDisplaySettings.statusSpacing;

      const y =
        character.position.y +
        statusDisplaySettings.offsetY;

      const icon = await createStatusIcon(
        characterId,
        statusId,
        definition.icon,
        x,
        y,
      );

      const potency = createStatusNumber(
        characterId,
        statusId,
        "potency",
        values.potency,
        x + statusDisplaySettings.potencyOffsetX,
        y + statusDisplaySettings.numberOffsetY,
      );

      const count = createStatusNumber(
        characterId,
        statusId,
        "count",
        values.count,
        x + statusDisplaySettings.countOffsetX,
        y + statusDisplaySettings.numberOffsetY,
      );

      newItems.push(icon, potency, count);
    }

    const existingItems = await OBR.scene.items.getItems();

    const oldDisplayIds = existingItems
      .filter((item) => {
        const metadata = item.metadata[
          DISPLAY_METADATA_KEY
        ] as DisplayMetadata | undefined;

        return metadata?.characterId === characterId;
      })
      .map((item) => item.id);

    await OBR.scene.items.deleteItems(oldDisplayIds);

    if (newItems.length > 0) {
      await OBR.scene.items.addItems(newItems);
    }
  }
}
