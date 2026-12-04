
import OBR from "@owlbear-rodeo/sdk";
import {
  toggleStatus,
  type StatusId,
} from "./turn-system";

const STATUS_DATA_KEY =
  "com.limbus-status-manager/status-data";

interface StoredStatus {
  potency?: number;
  count?: number;
}

interface CharacterStatusData {
  statuses?: Record<string, StoredStatus>;
  sharedResources?: {
    charge?: StoredStatus;
  };
  activeChargeEffects?: string[];
}

interface SelectedCharacter {
  id: string;
  layer: string;
  metadata: Record<string, unknown>;
}

function getStatusData(
  metadata: Record<string, unknown>,
): CharacterStatusData {
  return (
    metadata[STATUS_DATA_KEY] as
      | CharacterStatusData
      | undefined
  ) ?? {};
}

function hasStatus(
  data: CharacterStatusData,
  statusId: string,
): boolean {
  return (data.statuses?.[statusId]?.count ?? 0) > 0;
}

function hasCharge(data: CharacterStatusData): boolean {
  return (
    (data.sharedResources?.charge?.count ?? 0) > 0 &&
    (data.activeChargeEffects?.length ?? 0) > 0
  );
}

interface ToggleResult {
  activated: number;
  deactivated: number;
  missing: number;
}

async function toggleForSelection(
  items: SelectedCharacter[],
  statusId: StatusId,
): Promise<ToggleResult> {
  const result: ToggleResult = {
    activated: 0,
    deactivated: 0,
    missing: 0,
  };

  for (const item of items) {
    if (item.layer !== "CHARACTER") continue;

    const data = getStatusData(item.metadata);

    const exists =
      statusId === "charge"
        ? hasCharge(data)
        : hasStatus(data, statusId);

    if (!exists) {
      result.missing++;
      continue;
    }

    const nowActive = await toggleStatus(
      item.id,
      statusId,
    );

    if (nowActive) {
      result.activated++;
    } else {
      result.deactivated++;
    }
  }

  return result;
}

function showToggleResult(
  statusName: string,
  result: ToggleResult,
): void {
  const messages: string[] = [];

  if (result.activated > 0) {
    messages.push(
      `${result.activated} activated`,
    );
  }

  if (result.deactivated > 0) {
    messages.push(
      `${result.deactivated} deactivated`,
    );
  }

  if (result.missing > 0) {
    messages.push(
      `${result.missing} without that status`,
    );
  }

  if (messages.length === 0) {
    OBR.notification.show(
      `No characters selected for ${statusName}.`,
    );
    return;
  }

  OBR.notification.show(
    `${statusName}: ${messages.join(", ")}.`,
  );
}

export async function setupStatusContextMenu(): Promise<void> {
  const role = await OBR.player.getRole();

  if (role !== "GM") return;

  const characterFilter = {
    roles: ["GM"] as ("GM" | "PLAYER")[],
    every: [
      { key: "layer", value: "CHARACTER" },
    ],
  };

  // BURN
  await OBR.contextMenu.create({
    id: "com.limbus-status-manager/toggle-burn",
    icons: [
      {
        icon: "/statuses/burn.png",
        label: "Toggle Burn VFX",
        filter: characterFilter,
      },
    ],
    async onClick(context) {
      const result = await toggleForSelection(
        context.items,
        "burn",
      );

      showToggleResult("Burn", result);
    },
  });

  // BLEED
  await OBR.contextMenu.create({
    id: "com.limbus-status-manager/toggle-bleed",
    icons: [
      {
        icon: "/statuses/bleed.png",
        label: "Toggle Bleed VFX",
        filter: characterFilter,
      },
    ],
    async onClick(context) {
      const result = await toggleForSelection(
        context.items,
        "bleed",
      );

      showToggleResult("Bleed", result);
    },
  });

  // TREMOR
  await OBR.contextMenu.create({
    id: "com.limbus-status-manager/toggle-tremor",
    icons: [
      {
        icon: "/statuses/tremor.png",
        label: "Toggle Tremor VFX",
        filter: characterFilter,
      },
    ],
    async onClick(context) {
      const result = await toggleForSelection(
        context.items,
        "tremor",
      );

      showToggleResult("Tremor", result);
    },
  });

  // RUPTURE
  await OBR.contextMenu.create({
    id: "com.limbus-status-manager/toggle-rupture",
    icons: [
      {
        icon: "/statuses/rupture.png",
        label: "Toggle Rupture VFX",
        filter: characterFilter,
      },
    ],
    async onClick(context) {
      const result = await toggleForSelection(
        context.items,
        "rupture",
      );

      showToggleResult("Rupture", result);
    },
  });

  // SINKING
  await OBR.contextMenu.create({
    id: "com.limbus-status-manager/toggle-sinking",
    icons: [
      {
        icon: "/statuses/sinking.png",
        label: "Toggle Sinking VFX",
        filter: characterFilter,
      },
    ],
    async onClick(context) {
      const result = await toggleForSelection(
        context.items,
        "sinking",
      );

      showToggleResult("Sinking", result);
    },
  });

  // POISE
  await OBR.contextMenu.create({
    id: "com.limbus-status-manager/toggle-poise",
    icons: [
      {
        icon: "/statuses/poise.png",
        label: "Toggle Poise VFX",
        filter: characterFilter,
      },
    ],
    async onClick(context) {
      const result = await toggleForSelection(
        context.items,
        "poise",
      );

      showToggleResult("Poise", result);
    },
  });

  // CHARGE: Red Eyes and Penitence share this VFX.
  await OBR.contextMenu.create({
    id: "com.limbus-status-manager/toggle-charge",
    icons: [
      {
        icon: "/statuses/charge.png",
        label: "Toggle Charge VFX",
        filter: characterFilter,
      },
    ],
    async onClick(context) {
      const result = await toggleForSelection(
        context.items,
        "charge",
      );

      showToggleResult("Charge", result);
    },
  });
}
