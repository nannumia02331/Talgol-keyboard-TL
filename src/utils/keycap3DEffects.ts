import type { Effect3DType } from '../types/keyboard';

export type Effect3DCategory = 'keycap' | 'perspective' | 'lighting';

export interface Effect3DMeta {
  id: Effect3DType;
  title: string;
  desc: string;
  category: Effect3DCategory;
}

export const KEYCAP_3D_EFFECTS: readonly Effect3DMeta[] = [
  // Core & Keycap Geometry (15)
  { id: 'none', title: 'Flat 2D', desc: 'Clean planar keys', category: 'keycap' },
  { id: 'tactile_keycap', title: '3D Tactile Keycap', desc: 'Physical raised bottom lip', category: 'keycap' },
  { id: 'isometric_block', title: 'Isometric 3D Block', desc: 'Sculpted side-wall extrusion', category: 'keycap' },
  { id: 'convex_cushion', title: '3D Convex Cushion', desc: 'Puffed glossy pillow keycap', category: 'keycap' },
  { id: 'concave_dish', title: '3D Sculpted Dish', desc: 'Ergonomic inward dish keycap', category: 'keycap' },
  { id: 'layered_deck_3d', title: '3D Layered Deck', desc: 'Multi-step pedestal shadow', category: 'keycap' },
  { id: 'arcade_plunger_3d', title: '3D Arcade Plunger', desc: 'Extra-tall chunky push cap', category: 'keycap' },
  { id: 'mechanical_cherry_3d', title: 'Cherry Mechanical', desc: 'Tall sculpted wall + crisp inner rim', category: 'keycap' },
  { id: 'typewriter_plunger_3d', title: 'Vintage Typewriter', desc: 'Elevated piston cap with bright ring', category: 'keycap' },
  { id: 'lego_brick_3d', title: 'Stud Block 3D', desc: 'Chunky toy-block side wall & lip', category: 'keycap' },
  { id: 'domino_slab_3d', title: 'Domino Slab', desc: 'Heavy diagonal 3D extrusion slab', category: 'keycap' },
  { id: 'pyramid_cap_3d', title: 'Pyramid Crown', desc: 'Lit top ridge with dark sloped flanks', category: 'keycap' },
  { id: 'floating_tile_3d', title: 'Ceramic Tile 3D', desc: 'Porcelain key floating over deck', category: 'keycap' },
  { id: 'ribbon_tab_3d', title: 'Folded Tab 3D', desc: 'Deep folded corner + lifted edge', category: 'keycap' },
  { id: 'piano_hammer_3d', title: 'Piano Key 3D', desc: 'Deep ivory skirt with drop travel', category: 'keycap' },

  // Perspective & Plane Angles (10)
  { id: 'tilt_perspective', title: '3D Perspective Tilt', desc: 'Tilted keyboard plane', category: 'perspective' },
  { id: 'floating_elevate', title: '3D Floating Lift', desc: 'Keys rise & cast deep shadow', category: 'perspective' },
  { id: 'flip_card', title: '3D Card Flip', desc: 'Rotational depth snap on tap', category: 'perspective' },
  { id: 'tilted_stadium_3d', title: '3D Stadium Curve', desc: 'Deep angled amphitheater plane', category: 'perspective' },
  { id: 'horizon_lean_3d', title: 'Horizon Lean', desc: 'Swept-back cinema tilt plane', category: 'perspective' },
  { id: 'reverse_wedge_3d', title: 'Reverse Wedge', desc: 'Forward drafting desk angle', category: 'perspective' },
  { id: 'skew_left_3d', title: 'Isometric Left', desc: 'Left-wing angled 3D board', category: 'perspective' },
  { id: 'skew_right_3d', title: 'Isometric Right', desc: 'Right-wing angled 3D board', category: 'perspective' },
  { id: 'ergo_split_3d', title: 'Ergo Bowl Curve', desc: 'Subtle curved center-depth arc', category: 'perspective' },
  { id: 'theater_stage_3d', title: 'Theater Stage', desc: 'Dramatic low-angle stage deck', category: 'perspective' },

  // Lighting, Bevel & Material 3D (7)
  { id: 'neon_bevel_3d', title: '3D Neon Bevel', desc: 'Luminous 3D accent bevel', category: 'lighting' },
  { id: 'chrome_bezel_3d', title: 'Chrome Bezel', desc: 'Metallic twin-rim specular edge', category: 'lighting' },
  { id: 'glass_prism_3d', title: 'Glass Prism', desc: 'Frosted ice lip & crisp sheen', category: 'lighting' },
  { id: 'gold_emboss_3d', title: 'Gold Emboss', desc: 'Warm gilded 3D extrusion gleam', category: 'lighting' },
  { id: 'hologram_hover_3d', title: 'Hologram Hover', desc: 'Floating luminous rim & airy lift', category: 'lighting' },
  { id: 'shadow_cutout_3d', title: 'Recessed Well', desc: 'Carved sunken pocket keywell', category: 'lighting' },
  { id: 'dual_extrude_3d', title: 'Dual Extrude', desc: 'Bi-color stepped 3D depth edge', category: 'lighting' },
];

export const EFFECT_3D_BOARD_TRANSFORMS: Partial<Record<Effect3DType, string>> = {
  tilt_perspective: 'rotateX(10deg)',
  tilted_stadium_3d: 'rotateX(13deg)',
  horizon_lean_3d: 'rotateX(16deg) scale(0.985)',
  reverse_wedge_3d: 'rotateX(-9deg) scale(0.99)',
  skew_left_3d: 'rotateY(-9deg) rotateX(5deg) scale(0.985)',
  skew_right_3d: 'rotateY(9deg) rotateX(5deg) scale(0.985)',
  theater_stage_3d: 'rotateX(19deg) translateY(-2px) scale(0.975)',
};

export function getBoard3DTransform(effect3d: Effect3DType | undefined): string | undefined {
  if (!effect3d || effect3d === 'none') return undefined;
  return EFFECT_3D_BOARD_TRANSFORMS[effect3d];
}

export interface Keycap3DVisualInput {
  effect3d: Effect3DType | undefined;
  depth3d: number;
  depthColor: string;
  accentColor: string;
  isPressed: boolean;
  keyRatio?: number; // 0..1 across row for ergo bowl depth
}

export interface Keycap3DVisualOutput {
  transform3d?: string;
  extraShadows: string[];
  extraBgOverlay?: string;
  borderTopColor?: string;
}

export function getKeycap3DVisualPatch({
  effect3d,
  depth3d,
  depthColor,
  accentColor,
  isPressed,
  keyRatio = 0.5,
}: Keycap3DVisualInput): Keycap3DVisualOutput {
  const pressedDepth = isPressed ? 1 : Math.max(1, depth3d);
  const extraShadows: string[] = [];

  if (!effect3d || effect3d === 'none') {
    return { extraShadows };
  }

  switch (effect3d) {
    case 'isometric_block':
      return {
        transform3d: isPressed ? `translate3d(0, ${depth3d}px, 0)` : 'translate3d(0, -1px, 4px)',
        extraShadows: [
          `${pressedDepth > 1 ? 2 : 0}px ${pressedDepth}px 0 ${depthColor}`,
          `${pressedDepth > 1 ? 3 : 1}px ${pressedDepth + 1}px 0 rgba(2,6,23,0.38)`,
        ],
      };

    case 'floating_elevate':
      return {
        transform3d: isPressed
          ? 'translate3d(0, 2px, 0) scale(0.96)'
          : 'translate3d(0, -2px, 12px)',
        extraShadows: [
          `0 ${isPressed ? 2 : depth3d + 5}px ${isPressed ? 4 : 12}px rgba(15,23,42,0.32)`,
          `0 ${pressedDepth}px 0 ${depthColor}`,
        ],
      };

    case 'flip_card':
      return {
        transform3d: isPressed ? 'rotateY(18deg) scale(0.95)' : 'rotateY(0deg)',
        extraShadows: [`0 ${pressedDepth}px 0 ${depthColor}`],
      };

    case 'convex_cushion':
      return {
        transform3d: isPressed
          ? 'translate3d(0, 2px, 0) scale(0.95)'
          : 'translate3d(0, -1px, 5px)',
        extraShadows: [
          `0 ${pressedDepth}px 0 ${depthColor}`,
          'inset 0 2px 4px rgba(255,255,255,0.45)',
          'inset 0 -3px 5px rgba(0,0,0,0.24)',
        ],
        extraBgOverlay:
          'radial-gradient(ellipse at 50% 20%, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 62%)',
      };

    case 'concave_dish':
      return {
        transform3d: isPressed
          ? 'translate3d(0, 2px, -3px) scale(0.94)'
          : 'translate3d(0, 0, 0)',
        extraShadows: [
          `0 ${pressedDepth}px 0 ${depthColor}`,
          'inset 0 3px 6px rgba(0,0,0,0.36)',
          'inset 0 -2px 3px rgba(255,255,255,0.24)',
        ],
        extraBgOverlay:
          'radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0.16) 0%, rgba(255,255,255,0.1) 82%)',
      };

    case 'neon_bevel_3d':
      return {
        transform3d: isPressed
          ? `translate3d(0, ${Math.max(2, depth3d - 1)}px, 0) scale(0.96)`
          : 'translate3d(0, -1px, 6px)',
        extraShadows: [
          `0 ${pressedDepth}px 0 ${accentColor}cc`,
          `0 0 11px ${accentColor}66`,
          'inset 0 1px 1px rgba(255,255,255,0.38)',
        ],
      };

    case 'layered_deck_3d':
      return {
        transform3d: isPressed
          ? `translate3d(0, ${depth3d}px, 0) scale(0.96)`
          : 'translate3d(0, -2px, 8px)',
        extraShadows: [
          `0 ${pressedDepth}px 0 ${depthColor}`,
          `0 ${pressedDepth + 3}px 0 rgba(2,6,23,0.45)`,
        ],
      };

    case 'tilted_stadium_3d':
      return {
        transform3d: isPressed
          ? `translate3d(0, ${Math.max(2, depth3d)}px, -2px) scale(0.95)`
          : 'translate3d(0, -1px, 6px)',
        extraShadows: [`0 ${pressedDepth}px 0 ${depthColor}`],
      };

    case 'arcade_plunger_3d':
      return {
        transform3d: isPressed
          ? `translate3d(0, ${Math.max(3, depth3d)}px, 0) scale(0.94)`
          : 'translate3d(0, -3px, 10px)',
        extraShadows: [
          `0 ${pressedDepth + 2}px 0 ${depthColor}`,
          'inset 0 2px 3px rgba(255,255,255,0.48)',
        ],
      };

    case 'mechanical_cherry_3d':
      return {
        transform3d: isPressed
          ? `translate3d(0, ${Math.max(2, depth3d)}px, 0) scale(0.97)`
          : 'translate3d(0, -2px, 6px)',
        extraShadows: [
          `0 ${pressedDepth + 1}px 0 ${depthColor}`,
          `0 ${pressedDepth + 2}px 0 rgba(2,6,23,0.52)`,
          'inset 0 2px 0 rgba(255,255,255,0.34)',
          'inset 0 -2px 2px rgba(0,0,0,0.2)',
        ],
        extraBgOverlay:
          'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(0,0,0,0.06) 100%)',
      };

    case 'typewriter_plunger_3d':
      return {
        transform3d: isPressed
          ? `translate3d(0, ${Math.max(3, depth3d)}px, 0) scale(0.93)`
          : 'translate3d(0, -3px, 8px)',
        extraShadows: [
          '0 0 0 1.5px rgba(226,232,240,0.9)',
          `0 ${pressedDepth + 3}px 0 ${depthColor}`,
          `0 ${pressedDepth + 5}px 6px rgba(2,6,23,0.35)`,
          'inset 0 2px 3px rgba(255,255,255,0.4)',
        ],
      };

    case 'lego_brick_3d':
      return {
        transform3d: isPressed
          ? `translate3d(0, ${depth3d}px, 0) scale(0.96)`
          : 'translate3d(0, -2px, 7px)',
        extraShadows: [
          `0 ${pressedDepth + 2}px 0 ${depthColor}`,
          'inset 0 3px 0 rgba(255,255,255,0.42)',
          'inset 2px 0 0 rgba(255,255,255,0.18)',
          'inset -2px 0 0 rgba(0,0,0,0.18)',
        ],
        extraBgOverlay:
          'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.08) 42%, rgba(0,0,0,0.06) 44%, rgba(0,0,0,0) 70%)',
      };

    case 'domino_slab_3d':
      return {
        transform3d: isPressed
          ? `translate3d(2px, ${depth3d}px, 0) scale(0.96)`
          : 'translate3d(-1px, -2px, 8px)',
        extraShadows: [
          `${isPressed ? 1 : 2}px ${pressedDepth}px 0 ${depthColor}`,
          `${isPressed ? 2 : 4}px ${pressedDepth + 2}px 0 rgba(2,6,23,0.38)`,
          'inset 0 1.5px 0 rgba(255,255,255,0.35)',
        ],
      };

    case 'pyramid_cap_3d':
      return {
        transform3d: isPressed ? 'translate3d(0, 2px, 0) scale(0.95)' : 'translate3d(0, -1px, 6px)',
        extraShadows: [
          `0 ${pressedDepth}px 0 ${depthColor}`,
          'inset 0 5px 8px rgba(255,255,255,0.36)',
          'inset 4px -4px 6px rgba(0,0,0,0.2)',
          'inset -4px -4px 6px rgba(0,0,0,0.2)',
        ],
        extraBgOverlay:
          'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 48%, rgba(0,0,0,0.18) 100%)',
      };

    case 'floating_tile_3d':
      return {
        transform3d: isPressed
          ? 'translate3d(0, 2px, 0) scale(0.97)'
          : 'translate3d(0, -2px, 10px)',
        extraShadows: [
          `0 ${isPressed ? 1 : 2}px 0 rgba(255,255,255,0.75) inset`,
          `0 ${pressedDepth}px 0 rgba(203,213,225,0.92)`,
          `0 ${isPressed ? 3 : depth3d + 6}px ${isPressed ? 6 : 14}px rgba(15,23,42,0.26)`,
        ],
      };

    case 'ribbon_tab_3d':
      return {
        transform3d: isPressed
          ? 'translate3d(1px, 2px, 0) rotateX(6deg)'
          : 'translate3d(0, -1px, 4px) rotateX(-3deg)',
        extraShadows: [
          `${isPressed ? 1 : 3}px ${pressedDepth}px 0 ${depthColor}`,
          'inset 0 2px 0 rgba(255,255,255,0.38)',
          'inset -2px 0 3px rgba(0,0,0,0.22)',
        ],
      };

    case 'piano_hammer_3d':
      return {
        transform3d: isPressed
          ? `translate3d(0, ${Math.max(3, depth3d + 1)}px, -2px) rotateX(-8deg)`
          : 'translate3d(0, -2px, 5px)',
        extraShadows: [
          `0 ${pressedDepth + 3}px 0 #1e293b`,
          `0 ${pressedDepth + 4}px 0 rgba(255,255,255,0.35)`,
          'inset 0 1px 2px rgba(255,255,255,0.5)',
        ],
        extraBgOverlay:
          'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.04) 70%, rgba(0,0,0,0.16) 100%)',
      };

    case 'chrome_bezel_3d':
      return {
        transform3d: isPressed ? 'translate3d(0, 2px, 0) scale(0.96)' : 'translate3d(0, -1px, 5px)',
        extraShadows: [
          'inset 0 2px 0 rgba(255,255,255,0.85)',
          'inset 0 -2px 0 rgba(71,85,105,0.55)',
          `0 ${pressedDepth}px 0 #64748b`,
          `0 ${pressedDepth + 2}px 4px rgba(15,23,42,0.35)`,
        ],
        extraBgOverlay:
          'linear-gradient(160deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 42%, rgba(148,163,184,0.24) 78%, rgba(255,255,255,0.22) 100%)',
      };

    case 'glass_prism_3d':
      return {
        transform3d: isPressed ? 'translate3d(0, 2px, 0) scale(0.96)' : 'translate3d(0, -2px, 9px)',
        extraShadows: [
          'inset 0 1.5px 1px rgba(255,255,255,0.78)',
          'inset 0 -2px 6px rgba(14,165,233,0.22)',
          `0 ${pressedDepth}px 0 rgba(186,230,253,0.75)`,
          '0 6px 14px rgba(14,165,233,0.22)',
        ],
        extraBgOverlay:
          'linear-gradient(125deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.06) 36%, rgba(56,189,248,0.14) 68%, rgba(255,255,255,0.28) 100%)',
      };

    case 'gold_emboss_3d':
      return {
        transform3d: isPressed ? 'translate3d(0, 2px, 0) scale(0.96)' : 'translate3d(0, -1px, 6px)',
        extraShadows: [
          'inset 0 1.5px 0 rgba(254,240,138,0.88)',
          'inset 0 -1.5px 0 rgba(146,64,14,0.5)',
          `0 ${pressedDepth}px 0 #b45309`,
          `0 ${pressedDepth + 2}px 6px rgba(180,83,9,0.34)`,
        ],
        extraBgOverlay:
          'linear-gradient(145deg, rgba(253,224,71,0.28) 0%, rgba(255,255,255,0) 45%, rgba(217,119,6,0.22) 100%)',
      };

    case 'hologram_hover_3d':
      return {
        transform3d: isPressed ? 'translate3d(0, 2px, 0) scale(0.95)' : 'translate3d(0, -3px, 14px)',
        extraShadows: [
          `0 0 0 1px ${accentColor}aa`,
          `0 ${pressedDepth + 2}px 12px ${accentColor}55`,
          'inset 0 1px 4px rgba(255,255,255,0.55)',
        ],
        extraBgOverlay:
          'linear-gradient(135deg, rgba(56,189,248,0.2) 0%, rgba(168,85,247,0.16) 52%, rgba(244,114,182,0.18) 100%)',
      };

    case 'shadow_cutout_3d':
      return {
        transform3d: isPressed ? 'translate3d(0, 1px, -4px) scale(0.94)' : 'translate3d(0, 0, -2px)',
        extraShadows: [
          'inset 0 4px 8px rgba(15,23,42,0.42)',
          'inset 0 -1px 2px rgba(255,255,255,0.3)',
          '0 1px 0 rgba(255,255,255,0.45)',
        ],
      };

    case 'dual_extrude_3d':
      return {
        transform3d: isPressed
          ? `translate3d(0, ${depth3d}px, 0) scale(0.96)`
          : 'translate3d(0, -2px, 8px)',
        extraShadows: [
          `0 ${pressedDepth}px 0 ${accentColor}`,
          `0 ${pressedDepth + 3}px 0 ${depthColor}`,
          'inset 0 1px 0 rgba(255,255,255,0.35)',
        ],
      };

    case 'ergo_split_3d': {
      const dist = (keyRatio - 0.5) * 2; // -1..1
      const rotY = Math.round(dist * -10);
      const liftZ = Math.round((1 - Math.abs(dist)) * 8);
      return {
        transform3d: isPressed
          ? `rotateY(${rotY}deg) translate3d(0, 2px, 0) scale(0.95)`
          : `rotateY(${rotY}deg) translate3d(0, ${-Math.round((1 - Math.abs(dist)) * 2)}px, ${liftZ}px)`,
        extraShadows: [`0 ${pressedDepth}px 0 ${depthColor}`],
      };
    }

    case 'horizon_lean_3d':
    case 'reverse_wedge_3d':
    case 'skew_left_3d':
    case 'skew_right_3d':
    case 'theater_stage_3d':
    case 'tilt_perspective':
    case 'tactile_keycap':
    default:
      return {
        transform3d: isPressed
          ? `translate3d(0, ${Math.max(2, depth3d - 1)}px, 0) scale(0.96)`
          : undefined,
        extraShadows: [`0 ${pressedDepth}px 0 ${depthColor}`],
      };
  }
}
