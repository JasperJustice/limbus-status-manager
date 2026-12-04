
/**
 * Limbus Status Manager
 * Status definitions, mechanics, and shared resources.
 */

export type StatusTrigger =
  | "every-3-turns"
  | "end-of-clash"
  | "movement"
  | "tremor-burst"
  | "every-coin"
  | "skill-use";

export interface StatusDefinition {
  id: string;
  name: string;
  icon: string;
  maxPotency: number;
  maxCount: number;
  minPotency: number;
  triggers: StatusTrigger[];
  rules: string[];
}

export interface StatusFamily {
  id: string;
  name: string;
  sharedResource?: string;
  statuses: StatusDefinition[];
}

export interface EnhancementStage {
  minCount: number;
  maxCount: number;
  redEyes: string;
  penitence: string;
}

// Shared Charge resource
export const chargeResource = {
  id: "charge",
  name: "Charge",
  maxPotency: 20,
  maxCount: 20,
  minPotency: 1,
  naturalCountDecay: false,
  description: "Red Eyes and Penitence share this resource.",
};

// Charge enhancement stages
export const chargeEnhancementStages: EnhancementStage[] = [
  {
    minCount: 0,
    maxCount: 7,
    redEyes: "red-eyes",
    penitence: "penitence",
  },
  {
    minCount: 8,
    maxCount: 15,
    redEyes: "red-eyes-alert",
    penitence: "penitence-periphery",
  },
  {
    minCount: 16,
    maxCount: 20,
    redEyes: "red-eyes-devouring",
    penitence: "penitence-confession",
  },
];

// Complete status catalogue

export const statusCatalogue: StatusFamily[] = [
  {
    id: "burn",
    name: "Burn",
    statuses: [{
      id: "burn",
      name: "Burn",
      icon: "/statuses/burn.png",
      maxPotency: 25,
      maxCount: 25,
      minPotency: 1,
      triggers: ["every-3-turns"],
      rules: [
        "Deal Wrath damage equal to Potency.",
        "Reduce Count by 1.",
      ],
    }],
  },
  {
    id: "bleed",
    name: "Bleed",
    statuses: [{
      id: "bleed",
      name: "Bleed",
      icon: "/statuses/bleed.png",
      maxPotency: 25,
      maxCount: 25,
      minPotency: 1,
      triggers: ["end-of-clash", "movement"],
      rules: [
        "Deal Lust damage equal to Potency.",
        "Reduce Count by 1.",
      ],
    }],
  },
  {
    id: "tremor",
    name: "Tremor",
    statuses: [{
      id: "tremor",
      name: "Tremor",
      icon: "/statuses/tremor.png",
      maxPotency: 25,
      maxCount: 25,
      minPotency: 1,
      triggers: ["every-3-turns", "tremor-burst"],
      rules: [
        "Every 3 turns, reduce Count by 1.",
        "On Tremor Burst, reduce Count by 1.",
        "On Tremor Burst, reduce Stagger by Potency.",
      ],
    }],
  },
  {
    id: "rupture",
    name: "Rupture",
    statuses: [{
      id: "rupture",
      name: "Rupture",
      icon: "/statuses/rupture.png",
      maxPotency: 25,
      maxCount: 25,
      minPotency: 1,
      triggers: ["every-coin"],
      rules: [
        "Deal Gluttony damage equal to Potency.",
        "Reduce Count by 1.",
      ],
    }],
  },
  {
    id: "sinking",
    name: "Sinking",
    statuses: [{
      id: "sinking",
      name: "Sinking",
      icon: "/statuses/sinking.png",
      maxPotency: 25,
      maxCount: 25,
      minPotency: 1,
      triggers: ["every-coin"],
      rules: [
        "Reduce Sanity by Potency.",
        "Reduce Count by 1.",
      ],
    }],
  },
  {
    id: "poise",
    name: "Poise",
    statuses: [{
      id: "poise",
      name: "Poise",
      icon: "/statuses/poise.png",
      maxPotency: 10,
      maxCount: 10,
      minPotency: 1,
      triggers: ["every-coin"],
      rules: [
        "At 10 Potency, multiply total damage by 1.5.",
        "Reduce Count by 1 on every Coin.",
      ],
    }],
  },
  {
    id: "charge",
    name: "Charge",
    sharedResource: "charge",
    statuses: [
      {
        id: "charge",
        name: "Charge",
        icon: "/statuses/charge.png",
        maxPotency: 20,
        maxCount: 20,
        minPotency: 1,
        triggers: [],
        rules: [
          "Shared resource for Red Eyes and Penitence.",
          "Count does not naturally decay.",
          "Potency is a rare, persistent milestone-like value.",
        ],
      },
      {
        id: "red-eyes",
        name: "Red Eyes",
        icon: "/statuses/red-eyes.png",
        maxPotency: 20,
        maxCount: 20,
        minPotency: 1,
        triggers: [],
        rules: [
          "Inflict Bleed according to the Enhancement Level/Stage.",
        ],
      },
      {
        id: "red-eyes-alert",
        name: "Red Eyes: Alert",
        icon: "/statuses/red-eyes-alert.png",
        maxPotency: 20,
        maxCount: 20,
        minPotency: 1,
        triggers: [],
        rules: ["Advanced form at 8–15 shared Charge Count."],
      },
      {
        id: "red-eyes-devouring",
        name: "Red Eyes: Devouring",
        icon: "/statuses/red-eyes-devouring.png",
        maxPotency: 20,
        maxCount: 20,
        minPotency: 1,
        triggers: [],
        rules: ["Advanced form at 16–20 shared Charge Count."],
      },
      {
        id: "penitence",
        name: "Penitence",
        icon: "/statuses/penitence.png",
        maxPotency: 20,
        maxCount: 20,
        minPotency: 1,
        triggers: ["skill-use"],
        rules: [
          "Gain Shield equal to Charge Count percent of Maximum HP.",
          "On skill use, gain Sanity equal to Enhancement Stage × 2.",
        ],
      },
      {
        id: "penitence-periphery",
        name: "Penitence: Periphery",
        icon: "/statuses/penitence-periphery.png",
        maxPotency: 20,
        maxCount: 20,
        minPotency: 1,
        triggers: ["skill-use"],
        rules: ["Advanced form at 8–15 shared Charge Count."],
      },
      {
        id: "penitence-confession",
        name: "Penitence: Confession",
        icon: "/statuses/penitence-confession.png",
        maxPotency: 20,
        maxCount: 20,
        minPotency: 1,
        triggers: ["skill-use"],
        rules: ["Advanced form at 16–20 shared Charge Count."],
      },
    ],
  },
];


// Universal Potency and Count rules
export function updatePotency(
  current: number,
  change: number,
  maximum: number,
): number {
  return Math.min(maximum, Math.max(1, current + change));
}

export function updateCount(
  current: number,
  change: number,
  maximum: number,
): number {
  return Math.min(maximum, Math.max(0, current + change));
}

// Find the active Charge enhancement stage
export function getChargeEnhancementStage(
  count: number,
): EnhancementStage {
  const stage = chargeEnhancementStages.find(
    (entry) => count >= entry.minCount && count <= entry.maxCount,
  );

  if (!stage) {
    throw new Error(`Invalid Charge Count: ${count}`);
  }

  return stage;
}

// Calculate Penitence Shield, rounding down
export function calculatePenitenceShield(
  maxHP: number,
  chargeCount: number,
): number {
  return Math.floor(maxHP * chargeCount / 100);
}
