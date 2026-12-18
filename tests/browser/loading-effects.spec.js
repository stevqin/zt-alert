import { expect, test } from '@playwright/test'

const scenes = ['orbit', 'coffee', 'hourglass', 'train', 'camera']
const effects = [...scenes, 'bounce', 'glow', 'jelly', 'cassette', 'flip', 'water', 'blocks', 'radar', 'bloom', 'rocket']

// Sample inside the rim, off the drop axis. Ignore individual bubbles and splash highlights.
function waterBlue(art, y) {
  return art.evaluate((canvas, y) => {
    const row = canvas.getContext('2d').getImageData(276, y, 25, 1).data
    return row.filter((_, i) => i % 4 === 2).sort()[12]
  }, y)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/tests/fixtures/test-page.html')
  await page.waitForFunction(() => Boolean(window.api))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
})

test('effects draw on mobile, preserve the indicator on updates and restore the custom spinner', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.evaluate(() => {
    window.loading = window.api.ZtLoading.open({ icon: '/demo/assets/zt-mark.svg', effect: 'water' })
  })
  await expect(page.locator('.zt-loading-layer')).toHaveCSS('opacity', '1')
  const art = page.locator('.zt-loading__art')
  for (const effect of effects) {
    await page.evaluate(effect => window.loading.update({ effect }), effect)
    await expect(art).toBeVisible()
    await expect(page.locator('.zt-loading__spinner')).toBeHidden()
    const box = await art.boundingBox()
    expect(box.width).toBeCloseTo(['train', 'bounce', 'cassette', 'flip', 'blocks'].includes(effect) ? 156 : 112, 0)
    expect(box.x + box.width / 2).toBeCloseTo(160, 0)
    expect(await art.evaluate(canvas => {
      window.api.ZtLoading.open({ text: '新内容', progress: 55 })
      return canvas.isConnected && canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3] > 0
    })).toBe(true)
  }
  for (const effect of ['spinner', 'constructor', 'unknown']) {
    await page.evaluate(effect => window.loading.update({ effect }), effect)
    await expect(art).toHaveCount(0)
    await expect(page.locator('.zt-loading__icon img')).toBeVisible()
    await expect(page.locator('.zt-loading__spinner')).toBeVisible()
    await expect(page.locator('.zt-loading__spinner')).toHaveCSS('width', '36px')
    expect(await page.locator('.zt-loading__icon img').evaluate(el => el.offsetWidth)).toBe(22)
  }
  await page.evaluate(() => window.loading.close())
})

test('size updates preserve the scene and clearing size tracks viewport changes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => {
    window.loading = window.api.ZtLoading.open({ effect: 'water', size: 100, progress: 38 })
    window.original = document.querySelector('.zt-loading__art')
  })
  const art = page.locator('.zt-loading__art')
  await expect(art).toHaveCSS('width', '100px')
  await page.evaluate(() => window.loading.update({ size: 88 }).update('正在上传'))
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(art).toHaveCSS('width', '88px')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '38')
  expect(await art.evaluate(el => el === window.original)).toBe(true)
  await page.evaluate(() => window.loading.update({ size: null }))
  await expect(art).toHaveCSS('width', '160px')
  await page.evaluate(() => window.loading.update({ effect: 'cassette' }))
  await expect(art).toHaveCSS('width', '216px')
  await page.setViewportSize({ width: 320, height: 568 })
  await expect(art).toHaveCSS('width', '156px')
  await page.evaluate(() => window.api.ZtLoading.open({ size: 120 }))
  await expect(art).toHaveCSS('width', '120px')
  await expect(art).toHaveCSS('height', '80px')
  await page.evaluate(() => window.loading.update({ effect: 'spinner', icon: '/demo/assets/zt-mark.svg' }))
  await expect(page.locator('.zt-loading__spinner')).toHaveCSS('width', '120px')
  await expect(page.locator('.zt-loading__icon img')).toHaveCSS('width', '72px')
  await page.evaluate(() => window.loading.update({ size: Infinity }))
  await expect(page.locator('.zt-loading__spinner')).toHaveCSS('width', '36px')
  for (const effect of ['spinner', 'water', 'train']) {
    await page.evaluate(effect => window.loading.update({ effect, size: 1000 }), effect)
    expect(await page.locator('.zt-loading').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.evaluate(() => window.loading.update({ size: -1 }))
    await expect(page.locator('.zt-loading__indicator')).toHaveCSS('width', { spinner: '36px', water: '112px', train: '156px' }[effect])
  }
})

test.describe('touch screens', () => {
  test.use({ hasTouch: true, viewport: { width: 844, height: 390 } })
  test('phones stay compact in landscape', async ({ page }) => {
    await page.evaluate(() => { window.loading = window.api.ZtLoading.open({ effect: 'water' }) })
    await expect(page.locator('.zt-loading__art')).toHaveCSS('width', '112px')
    await page.evaluate(() => window.loading.update({ effect: 'train' }))
    await expect(page.locator('.zt-loading__art')).toHaveCSS('width', '156px')
  })
})

test('water follows progress and fills to the top before the layer leaves', async ({ page }) => {
  await page.evaluate(() => { window.loading = window.api.ZtLoading.open({ effect: 'water', progress: 10 }) })
  await expect(page.locator('.zt-loading-layer')).toHaveCSS('opacity', '1')
  const art = page.locator('.zt-loading__art')
  expect(await waterBlue(art, 270)).toBeLessThan(170)
  await page.evaluate(() => window.loading.update({ progress: 65 }))
  await expect.poll(() => waterBlue(art, 270)).toBeGreaterThan(190)
  expect(await waterBlue(art, 82)).toBeLessThan(170)
  expect(await page.evaluate(() => window.api.ZtLoading.close() === window.loading.close())).toBe(true)
  await expect.poll(() => waterBlue(art, 82), { intervals: [30] }).toBeGreaterThan(190)
  await page.evaluate(() => window.loading.closed)
  await expect(page.locator('.zt-loading-layer')).toHaveCount(0)
})

test('replacement interrupts the finale and cancellation skips it', async ({ page }) => {
  await page.locator('#origin').focus()
  await page.evaluate(() => { window.old = window.api.ZtLoading.open({ effect: 'water' }) })
  await expect(page.locator('.zt-loading-layer')).toHaveCSS('opacity', '1')
  await page.evaluate(async () => {
    window.old.close()
    window.loading = window.api.ZtLoading.open({ effect: 'rocket', text: '新任务' })
    await window.old.closed
  })
  await expect(page.locator('.zt-loading')).toBeFocused()
  await expect(page.locator('.zt-loading-layer')).toHaveCSS('opacity', '1')
  await expect(page.getByRole('status')).toHaveText('新任务')
  expect(await page.evaluate(() => {
    window.api.ZtLoading.close({ complete: false })
    return Boolean(document.querySelector('.zt-loading-layer--leaving'))
  })).toBe(true)
  await page.evaluate(() => window.loading.closed)
  await expect(page.locator('#origin')).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
})

test('reduced motion draws a static frame, responds to progress and closes immediately', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => { window.loading = window.api.ZtLoading.open({ effect: 'water', progress: 30 }) })
  await expect(page.locator('.zt-loading-layer')).toHaveCSS('opacity', '1')
  const art = page.locator('.zt-loading__art')
  expect(await art.evaluate(async canvas => {
    const before = canvas.toDataURL()
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const stable = canvas.toDataURL() === before
    window.loading.update({ progress: 75 })
    const changed = canvas.toDataURL() !== before
    window.loading.close()
    return stable && changed && !canvas.isConnected
  })).toBe(true)
})

test('water without a percentage rises with drops and reserves the top for completion', async ({ page }) => {
  await page.clock.install()
  await page.evaluate(() => { window.loading = window.api.ZtLoading.open({ effect: 'water' }) })
  await expect(page.locator('.zt-loading-layer')).toHaveCSS('opacity', '1')
  const art = page.locator('.zt-loading__art')
  expect(await waterBlue(art, 220)).toBeLessThan(170)
  await page.clock.fastForward(60000)
  expect(await waterBlue(art, 220)).toBeGreaterThan(190)
  expect(await waterBlue(art, 74)).toBeLessThan(170)
  await page.evaluate(() => { window.loading.close() })
  await page.clock.fastForward(420)
  expect(await waterBlue(art, 74)).toBeGreaterThan(190)
  await page.evaluate(() => window.loading.closed)
})

test('the gallery launches a measured scene and completes it', async ({ page }) => {
  await page.goto('/demo/')
  await expect(page.locator('.effect-gallery canvas')).toHaveCount(effects.length)
  await page.getByRole('radio', { name: '有进度' }).check()
  await page.getByRole('button', { name: '机械翻页' }).click()
  await expect(page.locator('.zt-loading__indicator')).toHaveAttribute('data-effect', 'flip')
  await expect(page.locator('.zt-loading-layer')).toHaveCSS('opacity', '1')
  await expect(page.locator('.zt-loading').getByRole('status')).toHaveText('已完成', { timeout: 5000 })
  await expect(page.locator('.zt-loading-layer')).toHaveCount(0)
})

test('all gallery buttons use the default spinner mask and blur', async ({ page }) => {
  await page.clock.install()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/demo/')
  const layer = page.locator('.zt-loading-layer')
  const mask = () => layer.evaluate(element => {
    const style = getComputedStyle(element)
    return [style.backgroundColor, style.backdropFilter || style.webkitBackdropFilter, style.opacity]
  })
  await page.locator('[data-action="loading"]').click()
  await expect(layer).toHaveCSS('opacity', '1')
  const original = await mask()
  await page.clock.runFor(1900)
  for (const effect of effects) {
    await page.locator('.effect-gallery [data-effect="' + effect + '"]').click()
    await expect(page.locator('.zt-loading__indicator')).toHaveAttribute('data-effect', effect)
    await expect(layer).toHaveCSS('opacity', '1')
    expect(await mask()).toEqual(original)
    await page.clock.runFor(3500)
    await expect(layer).toHaveCount(0)
  }
})

test('new effects animate without a percentage and settle on completion', async ({ page }) => {
  await page.clock.install()
  for (const effect of [...scenes, 'bounce', 'glow', 'cassette', 'blocks', 'bloom']) {
    await page.evaluate(effect => { window.loading = window.api.ZtLoading.open({ effect }) }, effect)
    await page.clock.runFor(100)
    const frame = () => page.locator('.zt-loading__art').evaluate(canvas => canvas.toDataURL())
    const first = await frame()
    await page.clock.fastForward(620)
    const active = await frame()
    expect(active !== first, effect).toBe(true)
    await page.evaluate(() => { window.loading.close() })
    await page.clock.fastForward(530)
    expect(await frame() !== active, effect).toBe(true)
    await page.clock.runFor(400)
    await expect(page.locator('.zt-loading-layer')).toHaveCount(0)
  }
})

test('the new progress indicators reflect updates, clamp percentages and return to indeterminate mode', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const effect of [...scenes, 'glow', 'cassette', 'bloom']) {
    const result = await page.evaluate(effect => {
      const loading = window.api.ZtLoading.open({ effect, progress: null })
      const canvas = document.querySelector('.zt-loading__art')
      const frame = progress => {
        loading.update({ progress })
        return canvas.toDataURL()
      }
      const initial = frame(null)
      const empty = frame(0)
      const partial = frame(55)
      const full = frame(100)
      return {
        distinct: new Set([initial, empty, partial, full]).size,
        clamps: frame(-5) === empty && frame(135) === full,
        restored: frame(null) === initial
      }
    }, effect)
    expect(result, effect).toEqual({ distinct: 4, clamps: true, restored: true })
  }
  await page.evaluate(() => window.api.ZtLoading.close())
})

test('a measured globe stays still until an update lands and settles again when reporting stops', async ({ page }) => {
  await page.clock.install()
  await page.clock.pauseAt(new Date(Date.now() + 1000))
  await page.evaluate(() => { window.loading = window.api.ZtLoading.open({ effect: 'water', progress: 0 }) })
  const art = page.locator('.zt-loading__art')
  const frame = () => art.evaluate(canvas => canvas.toDataURL())
  const empty = await frame()
  await page.clock.runFor(1100)
  expect(await frame() === empty).toBe(true)
  await page.evaluate(() => window.loading.update({ progress: 3 }))
  await page.clock.runFor(180)
  expect(await frame() !== empty).toBe(true)
  // The bead has left the inlet, but the bottom of the globe must still be dry.
  const bottom = () => art.evaluate(canvas => canvas.getContext('2d').getImageData(200, 356, 1, 1).data[2])
  expect(await bottom()).toBeLessThan(170)
  await page.clock.runFor(900)
  expect(await bottom()).toBeGreaterThan(190)
  const settled = await frame()
  await page.evaluate(() => window.loading.update({ progress: 3 }))
  await page.clock.runFor(650)
  expect(await frame() === settled).toBe(true)
  await page.evaluate(() => { window.loading.close() })
  await page.clock.runFor(510)
  expect(await waterBlue(art, 82)).toBeGreaterThan(190)
  await page.clock.runFor(400)
  await expect(art).toHaveCount(0)
})

test('bounce pulls the tray into a filled green circle and draws the check only on success', async ({ page }) => {
  await page.clock.install()
  for (const complete of [false, true]) {
    await page.evaluate(() => { window.loading = window.api.ZtLoading.open({ effect: 'bounce' }) })
    await page.clock.runFor(250)
    const art = page.locator('.zt-loading__art')
    const pixels = () => art.evaluate(canvas => {
      const c = canvas.getContext('2d')
      const at = (x, y) => Array.from(c.getImageData(x * 2, y * 2, 1, 1).data)
      return { edge: at(40, 90), green: at(150, 68), check: at(143, 102) }
    })
    expect((await pixels()).edge[3]).toBe(255)
    await page.evaluate(complete => { window.loading.close({ complete }) }, complete)
    if (complete) {
      await page.clock.runFor(510)
      const { edge, green, check } = await pixels()
      expect(edge[3]).toBe(0)
      expect(green[1] - green[0]).toBeGreaterThan(95)
      expect(Math.min(...check)).toBeGreaterThan(245)
    } else {
      await expect(page.locator('.zt-loading-layer--leaving')).toHaveCount(1)
    }
    await page.clock.runFor(400)
    await expect(art).toHaveCount(0)
  }
})

test('the five illustrated counters render exact values without changing the task label', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const results = await page.evaluate(() => {
    const labels = new Set()
    const original = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (this.canvas.classList.contains('zt-loading__art')) labels.add(text)
      return original.call(this, text, ...args)
    }
    try {
      const loading = window.api.ZtLoading.open('正在处理…')
      return ['coffee', 'hourglass', 'train', 'camera', 'cassette'].map(effect => {
        const frames = [0, 38, 99.9, 100, null].map(progress => {
          labels.clear()
          loading.update({ effect, progress })
          return {
            labels: [...labels],
            value: document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow') ?? null,
            text: document.querySelector('.zt-loading__text').textContent
          }
        })
        return { effect, frames }
      })
    } finally {
      CanvasRenderingContext2D.prototype.fillText = original
    }
  })
  for (const { effect, frames } of results) {
    expect(frames.map(frame => frame.labels), effect).toEqual([['0%'], ['38%'], ['99%'], ['100%'], []])
    expect(frames.map(frame => frame.value), effect).toEqual(['0', '38', '99.9', '100', null])
    expect(frames.every(frame => frame.text === '正在处理…'), effect).toBe(true)
  }
  await page.evaluate(() => window.api.ZtLoading.close())
})
