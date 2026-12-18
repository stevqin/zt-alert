import assert from 'node:assert/strict'
import test from 'node:test'
import { createFlow, surface } from '../../src/core/loading-water-flow.js'

test('the same dose has a shorter fall in a fuller globe and settles to the reported volume', () => {
  const low = createFlow(.12)
  const high = createFlow(.8)
  const falling = low(.14, .2, .2)
  const landed = high(.82, .2, .2)
  assert.equal(falling.level, .12)
  assert.equal(falling.impacts.length, 0)
  assert.ok(landed.level > .8)
  assert.equal(landed.impacts.length, 1)
  assert.equal(low(.14, 1, 1).level, .14)
  assert.equal(high(.82, 1, 1).level, .82)
  assert.ok(surface(0) - surface(.03) > surface(.5) - surface(.53))
})

test('bursts of updates add only the received amount, even when the frame rate changes', () => {
  for (const fps of [12, 60, 144]) {
    const sample = createFlow(0)
    let previous = 0
    for (let i = 0; i <= fps * 2; i++) {
      const target = Math.min(.97, i / fps)
      const { level, line } = sample(target, i / fps, 0)
      assert.ok(level >= previous && level <= target)
      assert.ok(Math.abs(surface(level) - line) < .01)
      previous = level
    }
    assert.equal(previous, .97)
    assert.equal(sample(.97, 4, 0).resting, true)
    assert.equal(sample(1, 4.52, .52).level, 1)
  }
})

test('a large transfer and an early finish complete without leaving water in flight', () => {
  const sample = createFlow(0)
  const mid = sample(.65, .2, .2)
  assert.ok(mid.level > 0 && mid.level < .65)
  assert.ok(mid.drops[0].length > 168)
  sample(1, .21, 0)
  const end = sample(1, .73, .52)
  assert.equal(end.level, 1)
  assert.equal(end.line, 16)
  assert.equal(end.drops.length, 0)
})

test('a corrected value cancels pending drops and drains without a second splash', () => {
  const sample = createFlow(.6)
  sample(.74, .1, .1)
  const draining = sample(.25, .2, .1)
  assert.ok(draining.level < .6 && draining.level > .25)
  assert.equal(draining.drops.length, 0)
  assert.equal(draining.impacts.length, 0)
  assert.equal(sample(.25, .5, .4).level, .25)
  assert.equal(sample(.25, .5, .4).resting, true)
})
