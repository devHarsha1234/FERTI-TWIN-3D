import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMixtureColor,
  DEFAULT_INGREDIENT_A_COLOR,
  DEFAULT_INGREDIENT_B_COLOR,
  EMPTY_LIQUID_FALLBACK_COLOR,
  interpolateOpticalLiquidColor,
} from '../src/utils/liquidColorMixing.ts';

test('equal blue and yellow volumes mix to a recognizable green via optical density', () => {
  const result = calculateMixtureColor(
    { color: DEFAULT_INGREDIENT_A_COLOR, volumeMl: 500 },
    { color: DEFAULT_INGREDIENT_B_COLOR, volumeMl: 500 }
  );

  assert.equal(result.totalVolumeMl, 1000);
  assert.equal(result.ratioA, 0.5);
  assert.equal(result.ratioB, 0.5);
  // Green channel must clearly dominate both red and blue channels
  assert.ok(
    result.rgb.g > result.rgb.r && result.rgb.g > result.rgb.b,
    `Expected green-dominant RGB, got ${result.hex} (${JSON.stringify(result.rgb)})`
  );
});

test('changing dosing proportions shifts mixture hue accordingly', () => {
  const balanced = calculateMixtureColor(
    { color: '#2563EB', volumeMl: 500 },
    { color: '#FACC15', volumeMl: 500 }
  );
  const blueHeavy = calculateMixtureColor(
    { color: '#2563EB', volumeMl: 800 },
    { color: '#FACC15', volumeMl: 200 }
  );
  const yellowHeavy = calculateMixtureColor(
    { color: '#2563EB', volumeMl: 200 },
    { color: '#FACC15', volumeMl: 800 }
  );

  assert.notEqual(blueHeavy.hex, balanced.hex);
  assert.notEqual(yellowHeavy.hex, balanced.hex);
  assert.ok(blueHeavy.rgb.b > balanced.rgb.b, 'Blue-heavy mix must have higher blue channel');
  assert.ok(yellowHeavy.rgb.r > balanced.rgb.r, 'Yellow-heavy mix must have higher red channel');
  assert.ok(yellowHeavy.rgb.g > blueHeavy.rgb.g, 'Yellow-heavy mix must have higher green channel');
});

test('changing ingredient colors changes final mixture color predictably', () => {
  const redYellow = calculateMixtureColor(
    { color: '#EF4444', volumeMl: 500 },
    { color: '#FACC15', volumeMl: 500 }
  );
  // Red + Yellow produces orange (R > G > B)
  assert.ok(
    redYellow.rgb.r > redYellow.rgb.g && redYellow.rgb.g > redYellow.rgb.b,
    `Expected orange-like RGB for Red + Yellow, got ${redYellow.hex}`
  );
});

test('zero-volume ingredient does not affect the calculated mixture color', () => {
  const onlyA = calculateMixtureColor(
    { color: '#2563EB', volumeMl: 500 },
    { color: '#FACC15', volumeMl: 0 }
  );
  assert.equal(onlyA.hex, '#2563EB');
  assert.equal(onlyA.ratioA, 1);
  assert.equal(onlyA.ratioB, 0);

  const onlyB = calculateMixtureColor(
    { color: '#2563EB', volumeMl: 0 },
    { color: '#FACC15', volumeMl: 400 }
  );
  assert.equal(onlyB.hex, '#FACC15');
  assert.equal(onlyB.ratioA, 0);
  assert.equal(onlyB.ratioB, 1);

  const bothZero = calculateMixtureColor(
    { color: '#2563EB', volumeMl: 0 },
    { color: '#FACC15', volumeMl: 0 }
  );
  assert.equal(bothZero.hex, EMPTY_LIQUID_FALLBACK_COLOR);
  assert.equal(bothZero.totalVolumeMl, 0);
});

test('interpolateOpticalLiquidColor smoothly transitions between start and target colors', () => {
  assert.equal(interpolateOpticalLiquidColor('#2563EB', '#357C20', 0), '#2563EB');
  assert.equal(interpolateOpticalLiquidColor('#2563EB', '#357C20', 1), '#357C20');

  const mid = interpolateOpticalLiquidColor('#2563EB', '#357C20', 0.5);
  assert.notEqual(mid, '#2563EB');
  assert.notEqual(mid, '#357C20');
});
