
import OBR, { buildEffect } from "@owlbear-rodeo/sdk";

const TURN_STATE_KEY =
  "com.limbus-status-manager/turn-state";

const DISPLAY_METADATA_KEY =
  "com.limbus-status-manager/status-display";

type StatusId =
  | "burn"
  | "bleed"
  | "tremor"
  | "rupture"
  | "sinking"
  | "poise"
  | "charge";

interface DisplayMetadata {
  characterId: string;
  statusId: string;
  part: "icon" | "potency" | "count";
}

interface TurnState {
  active?: string[];
}

interface SceneItem {
  id: string;
  type: string;
  layer: string;
  metadata: Record<string, unknown>;
}

const VFX_STYLES: Record<StatusId, number> = {
  burn: 0,
  bleed: 1,
  tremor: 2,
  rupture: 3,
  sinking: 4,
  poise: 5,
  charge: 6,
};

// All effects are drawn within the attached icon's bounds.
// Colors use premultiplied alpha for SRC_OVER blending.

const STATUS_SHADER = `
uniform vec2 size;
uniform float time;
uniform float style;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float circleGlow(vec2 p, vec2 center, float radius) {
  float d = length(p - center);
  return 1.0 - smoothstep(radius * 0.25, radius, d);
}

float particle(vec2 p, vec2 center, float radius) {
  float d = length(p - center);
  return 1.0 - smoothstep(radius * 0.35, radius, d);
}

half4 main(float2 coord) {
  vec2 p = coord / size;
  vec2 center = vec2(0.5, 0.5);

  float alpha = 0.0;
  vec3 color = vec3(1.0);

  // BURN: Pulsating orange glow and rising embers.
  if (style < 0.5) {
    float pulse = 0.5 + 0.5 * sin(time * 4.0);

    alpha += circleGlow(p, center, 0.48)
      * (0.12 + pulse * 0.22);

    color = vec3(1.0, 0.28, 0.035);

    float embers = 0.0;

    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      float seed = hash21(vec2(fi, 2.1));
      float phase = fract(time * 0.16 + seed);

      float x = 0.15
        + hash21(vec2(fi, 8.3)) * 0.7
        + sin(time * 2.0 + fi) * 0.025;

      float y = 0.9 - phase * 0.8;

      float radius = 0.012
        + hash21(vec2(fi, 9.4)) * 0.008;

      float ember = particle(p, vec2(x, y), radius);
      embers = max(embers, ember * (1.0 - phase * 0.5));
    }

    alpha += embers * 0.85;
  }

  // BLEED: Dark red pulse and falling droplets.
  else if (style < 1.5) {
    float pulse = 0.5 + 0.5 * sin(time * 3.0);

    color = vec3(0.55, 0.015, 0.035);
    alpha += circleGlow(p, center, 0.48)
      * (0.08 + pulse * 0.12);

    float droplets = 0.0;

    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float seed = hash21(vec2(fi, 3.4));
      float phase = fract(time * 0.18 + seed);

      float x = 0.12 + hash21(vec2(fi, 7.2)) * 0.76;
      float y = 0.08 + phase * 0.84;
      float radius = 0.014;

      droplets = max(
        droplets,
        particle(p, vec2(x, y), radius)
      );
    }

    alpha += droplets * 0.9;
  }

  // TREMOR: Expanding yellow shockwave rings.
  else if (style < 2.5) {
    color = vec3(1.0, 0.78, 0.08);

    float distanceFromCenter = length(p - center);
    float phase = fract(time * 0.35);
    float radius = 0.06 + phase * 0.38;

    float ring = 1.0 - smoothstep(
      0.012,
      0.035,
      abs(distanceFromCenter - radius)
    );

    alpha += ring * (1.0 - phase) * 0.85;

    float secondPhase = fract(time * 0.35 + 0.5);
    float secondRadius = 0.06 + secondPhase * 0.38;

    float secondRing = 1.0 - smoothstep(
      0.012,
      0.035,
      abs(distanceFromCenter - secondRadius)
    );

    alpha += secondRing * (1.0 - secondPhase) * 0.55;
  }

  // RUPTURE: Green glow and outward-moving particles.
  else if (style < 3.5) {
    color = vec3(0.25, 1.0, 0.32);

    float pulse = 0.5 + 0.5 * sin(time * 5.0);
    alpha += circleGlow(p, center, 0.48)
      * (0.12 + pulse * 0.18);

    float particles = 0.0;

    for (int i = 0; i < 9; i++) {
      float fi = float(i);
      float seed = hash21(vec2(fi, 6.3));
      float angle = fi * 0.698 + seed * 0.5;
      float phase = fract(time * 0.16 + seed);

      float distance = phase * 0.38;

      vec2 direction = vec2(cos(angle), sin(angle));
      vec2 position = center + direction * distance;

      float radius = 0.012;
      float spark = particle(p, position, radius);

      particles = max(particles, spark * (1.0 - phase));
    }

    alpha += particles * 0.9;
  }

  // SINKING: Pale blue glow and falling droplets.
  else if (style < 4.5) {
    color = vec3(0.25, 0.65, 1.0);

    float pulse = 0.5 + 0.5 * sin(time * 2.5);
    alpha += circleGlow(p, center, 0.48)
      * (0.12 + pulse * 0.16);

    float droplets = 0.0;

    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      float seed = hash21(vec2(fi, 1.7));
      float phase = fract(time * 0.14 + seed);

      float x = 0.1
        + hash21(vec2(fi, 4.1)) * 0.8
        + sin(time + fi) * 0.02;

      float y = 0.08 + phase * 0.84;
      float radius = 0.012;

      float drop = particle(p, vec2(x, y), radius);
      droplets = max(droplets, drop * (1.0 - phase * 0.45));
    }

    alpha += droplets * 0.9;
  }

  // POISE: Pale smoke wisps drifting upward.
  else if (style < 5.5) {
    color = vec3(0.72, 0.76, 0.9);

    float smoke = 0.0;

    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      float seed = hash21(vec2(fi, 5.7));
      float phase = fract(time * 0.1 + seed);

      float x = 0.12
        + hash21(vec2(fi, 9.1)) * 0.76
        + sin(time * 1.5 + fi * 2.0) * 0.025;

      float y = 0.9 - phase * 0.8;
      float radius = 0.045;

      float wisp = circleGlow(p, vec2(x, y), radius);
      smoke = max(smoke, wisp * (1.0 - phase * 0.65));
    }

    alpha += smoke * 0.42;
  }

  // CHARGE: Flickering cyan electrical arcs.
  else {
    color = vec3(0.2, 0.8, 1.0);

    float flicker = 0.55 + 0.45 * sin(time * 22.0);
    float electricity = 0.0;

    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float seed = hash21(vec2(fi, 7.7));

      float y = p.y * 5.0 + seed * 5.0;
      float zigzag = abs(fract(y + time * 0.8) - 0.5);

      float x = 0.15
        + fi * 0.22
        + (zigzag - 0.25) * 0.08;

      float bolt = 1.0 - smoothstep(
        0.008,
        0.025,
        abs(p.x - x)
      );

      float visible = step(
        0.25,
        fract(sin(time * 17.0 + fi * 9.0) * 43758.5)
      );

      electricity = max(electricity, bolt * visible);
    }

    alpha += electricity * flicker * 0.8;
    alpha += circleGlow(p, center, 0.48) * 0.1;
  }

  // Keep all effects within the icon's bounds.
  float edge = smoothstep(
    0.0,
    0.12,
    min(min(p.x, 1.0 - p.x), min(p.y, 1.0 - p.y))
  );

  alpha = clamp(alpha * edge, 0.0, 0.85);

  // Premultiplied alpha for SRC_OVER blending.
  return half4(color * alpha, alpha);
}
`;

const effectIds = new Map<string, string>();

let unsubscribe: (() => void) | undefined;
let syncQueue: Promise<void> = Promise.resolve();

function getMetadata<T>(
  item: SceneItem,
  key: string,
): T | undefined {
  return item.metadata?.[key] as T | undefined;
}

function getVfxStatusId(value: string): StatusId | undefined {
  if (value in VFX_STYLES) {
    return value as StatusId;
  }

  if (
    value.startsWith("red-eyes") ||
    value.startsWith("penitence")
  ) {
    return "charge";
  }

  return undefined;
}

async function reconcileVfx(
  items: SceneItem[],
): Promise<void> {
  const activeStatuses = new Map<string, Set<string>>();

  // Find every character and its currently activated statuses.
  for (const item of items) {
    if (item.layer !== "CHARACTER") continue;

    const state = getMetadata<TurnState>(
      item,
      TURN_STATE_KEY,
    );

    const active = new Set(
      Array.isArray(state?.active)
        ? state.active
        : [],
    );

    activeStatuses.set(item.id, active);
  }

  // Find status icons that should currently have VFX.
  const desiredEffects = new Map<string, StatusId>();

  for (const item of items) {
    const display = getMetadata<DisplayMetadata>(
      item,
      DISPLAY_METADATA_KEY,
    );

    if (!display || display.part !== "icon") continue;

    const vfxStatusId = getVfxStatusId(display.statusId);
    if (!vfxStatusId) continue;

    const active = activeStatuses.get(
      display.characterId,
    );

    if (!active?.has(vfxStatusId)) continue;

    desiredEffects.set(item.id, vfxStatusId);
  }

  // Remove effects that are no longer needed.
  const staleIds: string[] = [];

  for (const [iconId, effectId] of effectIds) {
    if (!desiredEffects.has(iconId)) {
      staleIds.push(effectId);
      effectIds.delete(iconId);
    }
  }

  if (staleIds.length > 0) {
    try {
      await OBR.scene.local.deleteItems(staleIds);
    } catch (error) {
      console.error("Failed to remove status VFX:", error);
    }
  }

  // Create missing effects.
  for (const [iconId, statusId] of desiredEffects) {
    if (effectIds.has(iconId)) continue;

    try {
      const effect = buildEffect()
        .effectType("ATTACHMENT")
        .attachedTo(iconId)
        .sksl(STATUS_SHADER)
        .uniforms([
          {
            name: "style",
            value: VFX_STYLES[statusId],
          },
        ])
        .blendMode("SRC_OVER")
        .layer("ATTACHMENT")
        .locked(true)
        .disableHit(true)
        .build();

      await OBR.scene.local.addItems([effect]);

      effectIds.set(iconId, effect.id);
    } catch (error) {
      console.error(
        `Failed to create ${statusId} VFX:`,
        error,
      );
    }
  }
}

export async function setupTurnVfx(): Promise<void> {
  // Avoid creating duplicate subscriptions.
  unsubscribe?.();

  unsubscribe = OBR.scene.items.onChange((items) => {
    syncQueue = syncQueue
      .then(() => reconcileVfx(items as unknown as SceneItem[]))
      .catch((error) => {
        console.error(
          "Status VFX synchronization failed:",
          error,
        );
      });
  });

  // Render effects for statuses already active when the extension opens.
  const items = await OBR.scene.items.getItems();

  await reconcileVfx(items as unknown as SceneItem[]);
}
