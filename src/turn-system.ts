
import OBR from "@owlbear-rodeo/sdk";

const STATUS_DATA_KEY =
  "com.limbus-status-manager/status-data";

const TURN_STATE_KEY =
  "com.limbus-status-manager/turn-state";

export type StatusId =
  | "burn"
  | "bleed"
  | "tremor"
  | "rupture"
  | "sinking"
  | "poise"
  | "charge";

const TIMED_STATUSES: StatusId[] = [
  "burn",
  "bleed",
  "tremor",
  "rupture",
  "sinking",
];

export interface TurnState {
  version: 1;
  turnNumber: number;
  timers: Partial<Record<StatusId, number>>;
  active: StatusId[];
}

interface StoredStatus {
  potency?: number;
  count?: number;
}

interface CharacterStatusData {
  statuses?: Record<string, StoredStatus>;
}

function getTurnState(metadata: Record<string, unknown>): TurnState {
  const stored = metadata[TURN_STATE_KEY] as
    | Partial<TurnState>
    | undefined;

  return {
    version: 1,
    turnNumber: stored?.turnNumber ?? 0,
    timers: stored?.timers ?? {},
    active: stored?.active ?? [],
  };
}

function getActiveStatuses(
  metadata: Record<string, unknown>,
): string[] {
  const data = metadata[STATUS_DATA_KEY] as
    | CharacterStatusData
    | undefined;

  if (!data?.statuses) return [];

  return Object.entries(data.statuses)
    .filter(([, status]) => (status?.count ?? 0) > 0)
    .map(([statusId]) => statusId);
}

async function requireGM(): Promise<void> {
  const role = await OBR.player.getRole();

  if (role !== "GM") {
    throw new Error("Only the GM can use this action.");
  }
}

/**
 * Advances every character's individual status timers.
 *
 * This does not calculate damage or modify Potency/Count.
 */
export async function advanceTurnEnd(): Promise<void> {
  await requireGM();

  const sceneItems = await OBR.scene.items.getItems();

  const characters = sceneItems.filter(
    (item) => item.layer === "CHARACTER",
  );

  for (const character of characters) {
    const state = getTurnState(character.metadata);
    const activeStatuses = getActiveStatuses(character.metadata);

    // Effects from the previous turn end here.
    state.active = [];

    for (const statusId of TIMED_STATUSES) {
      if (!activeStatuses.includes(statusId)) {
        state.timers[statusId] = 0;
        continue;
      }

      const nextCount = (state.timers[statusId] ?? 0) + 1;

      if (nextCount >= 3) {
        state.timers[statusId] = 0;
        state.active.push(statusId);
      } else {
        state.timers[statusId] = nextCount;
      }
    }

    state.turnNumber += 1;

    await OBR.scene.items.updateItems(
      [character.id],
      (items) => {
        items[0].metadata[TURN_STATE_KEY] = state;
      },
    );
  }
}

/**
 * Manually activates a status.
 * Intended for future right-click menu actions.
 */
export async function activateStatus(
  characterId: string,
  statusId: StatusId,
): Promise<void> {
  await requireGM();

  await OBR.scene.items.updateItems(
    [characterId],
    (items) => {
      const character = items[0];
      if (!character) return;

      const state = getTurnState(character.metadata);

      if (!state.active.includes(statusId)) {
        state.active.push(statusId);
      }

      character.metadata[TURN_STATE_KEY] = state;
    },
  );
}


export async function toggleStatus(
  characterId: string,
  statusId: StatusId,
): Promise<boolean> {
  await requireGM();

  let nowActive = false;

  await OBR.scene.items.updateItems(
    [characterId],
    (items) => {
      const character = items[0];
      if (!character) return;

      const state = getTurnState(character.metadata);

      if (state.active.includes(statusId)) {
        state.active = state.active.filter(
          (activeId) => activeId !== statusId,
        );
        nowActive = false;
      } else {
        state.active.push(statusId);
        nowActive = true;
      }

      character.metadata[TURN_STATE_KEY] = state;
    },
  );

  return nowActive;
}


/**
 * Resets a status timer.
 * Call this when a status is newly applied.
 */
export async function resetStatusTimer(
  characterId: string,
  statusId: StatusId,
): Promise<void> {
  await requireGM();

  await OBR.scene.items.updateItems(
    [characterId],
    (items) => {
      const character = items[0];
      if (!character) return;

      const state = getTurnState(character.metadata);

      state.timers[statusId] = 0;
      state.active = state.active.filter(
        (activeId) => activeId !== statusId,
      );

      character.metadata[TURN_STATE_KEY] = state;
    },
  );
}

/**
 * Connects the Turn End button and hides it from players.
 */

export async function connectTurnEndButton(
  button: HTMLButtonElement | null,
): Promise<void> {
  if (!button) return;

  const role = await OBR.player.getRole();

  button.hidden = role !== "GM";

  if (role !== "GM") return;

  button.addEventListener("click", async () => {
    try {
      await advanceTurnEnd();

      OBR.notification.show(
        "Turn End processed. Status timers have advanced.",
      );
    } catch (error) {
      console.error("Turn End failed:", error);

      OBR.notification.show(
        error instanceof Error
          ? `Turn End failed: ${error.message}`
          : "Turn End failed. Check the console.",
      );
    }
  });
}
