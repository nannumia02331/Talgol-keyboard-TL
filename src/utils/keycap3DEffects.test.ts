import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getBoard3DTransform,
  getKeycap3DVisualPatch,
  KEYCAP_3D_EFFECTS,
} from './keycap3DEffects';

test('KEYCAP_3D_EFFECTS provides 32 unique effects across keycap, perspective, and lighting categories', () => {
  assert.equal(KEYCAP_3D_EFFECTS.length, 32);
  const ids = new Set(KEYCAP_3D_EFFECTS.map((item) => item.id));
  assert.equal(ids.size, 32);
  assert.ok(KEYCAP_3D_EFFECTS.some((e) => e.category === 'keycap'));
  assert.ok(KEYCAP_3D_EFFECTS.some((e) => e.category === 'perspective'));
  assert.ok(KEYCAP_3D_EFFECTS.some((e) => e.category === 'lighting'));
});

test('getBoard3DTransform returns perspective CSS transforms for angled board presets', () => {
  assert.equal(getBoard3DTransform('none'), undefined);
  assert.equal(getBoard3DTransform('tactile_keycap'), undefined);
  assert.match(getBoard3DTransform('horizon_lean_3d') ?? '', /rotateX/);
  assert.match(getBoard3DTransform('skew_left_3d') ?? '', /rotateY/);
  assert.match(getBoard3DTransform('theater_stage_3d') ?? '', /rotateX/);
});

test('getKeycap3DVisualPatch produces distinct shadows and press states for every effect', () => {
  for (const item of KEYCAP_3D_EFFECTS) {
    const resting = getKeycap3DVisualPatch({
      effect3d: item.id,
      depth3d: 5,
      depthColor: '#1e293b',
      accentColor: '#06b6d4',
      isPressed: false,
      keyRatio: 0.2,
    });
    const pressed = getKeycap3DVisualPatch({
      effect3d: item.id,
      depth3d: 5,
      depthColor: '#1e293b',
      accentColor: '#06b6d4',
      isPressed: true,
      keyRatio: 0.2,
    });

    if (item.id === 'none') {
      assert.equal(resting.extraShadows.length, 0);
    } else {
      assert.ok(resting.extraShadows.length > 0, `${item.id} should render 3D shadows`);
      assert.ok(pressed.transform3d, `${item.id} should animate depth on press`);
    }
  }
});
