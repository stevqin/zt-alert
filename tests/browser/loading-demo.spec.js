import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { async writeText(value) { window.copied = value } }
    })
  })
  await page.goto('/demo/')
})

test('only progress-aware effects appear in measured mode and all visible examples run', async ({ page }) => {
  const gallery = page.locator('.loading-demo')
  await expect(gallery.locator('.loading-card')).toHaveCount(21)
  for (const measured of [false, true]) {
    await gallery.getByRole('radio', { name: measured ? '有进度' : '无进度' }).check()
    const visible = gallery.locator('.loading-card:visible')
    await expect(visible).toHaveCount(measured ? 10 : 21)
    const snippets = await visible.evaluateAll(cards => cards.map(card => {
      window.copied = null
      card.querySelector('.loading-actions button:last-child').click()
      return [card.querySelector('.loading-preview').dataset.effect, window.copied]
    }))
    if (measured) {
      expect(snippets.map(([effect]) => effect).sort()).toEqual([
        'bloom', 'camera', 'cassette', 'coffee', 'flip', 'glow', 'hourglass', 'orbit', 'train', 'water'
      ])
    }
    for (const [effect, code] of snippets) {
      expect(code).toContain("import { ZtLoading } from '@ztechjs/zt-alert'")
      expect(code).toContain("import '@ztechjs/zt-alert/style.css'")
      const calls = []
      const loading = {
        open(options) { calls.push(options); return this },
        update(options) { calls.push(options); return this },
        close() { calls.push('closed') }
      }
      // Execute the copied JS with the library and timer replaced by synchronous test doubles.
      const run = new Function('ZtLoading', 'setTimeout', code.replace(/^import .*$/gm, '').replace(/\nrun\(\)$/, '\nreturn run()'))
      await run(loading, resolve => resolve())
      expect(calls[0].effect).toBe(effect)
      expect(calls.slice(-2)).toEqual(['已完成', 'closed'])
      if (measured) {
        expect(calls[0].progress).toBe(0)
        expect(calls[0].text).not.toContain('%')
        const samples = effect === 'water' ? [3, 7, 17, 47, 65, 86, 98] : [12, 27, 46, 61, 73, 82, 94]
        expect(calls.slice(1, -2)).toEqual(samples.map(progress => ({ progress })))
      } else {
        expect(code).not.toContain('progress')
        expect(code).not.toContain('%')
      }
    }
  }
})

test('the gallery and code dialog share size for previews, copying and reset', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const gallery = page.locator('.loading-demo')
  const size = gallery.getByRole('spinbutton')
  await size.fill('100')
  await gallery.getByRole('radio', { name: '有进度' }).check()
  const card = gallery.getByRole('group', { name: '水滴注满' })
  await card.getByText('复制', { exact: true }).click()
  expect(await page.evaluate(() => window.copied)).toContain('size: 100,')
  await card.getByText('查看代码').click()
  const dialog = page.getByRole('dialog', { name: /水滴注满/ })
  await expect(dialog.getByRole('spinbutton')).toHaveValue('100')
  await dialog.getByRole('spinbutton').fill('92')
  await expect(dialog.locator('pre')).toContainText('size: 92,')
  await expect(dialog.locator('pre')).toContainText('progress: 0,')
  await dialog.getByText('全屏预览').click()
  await expect(page.locator('.zt-loading__art')).toHaveCSS('width', '92px')
  await expect(page.locator('.zt-loading-layer')).toHaveCount(0, { timeout: 5000 })
  await expect(size).toHaveValue('92')
  await dialog.getByText('恢复默认').click()
  await expect(dialog.locator('pre')).not.toContainText('size:')
  await page.keyboard.press('Escape')
  await expect(size).toHaveValue('')
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true)
})

test('loop-only demos return when switching back and never offer a percentage in code', async ({ page }) => {
  const gallery = page.locator('.loading-demo')
  await gallery.getByRole('radio', { name: '有进度' }).check()
  await expect(gallery.locator('.loading-loops')).toBeHidden()
  await expect(gallery.locator('.loading-basics')).toBeHidden()
  await gallery.getByRole('radio', { name: '无进度' }).check()
  for (const name of ['弹跳三点', '雷达扫描', '默认加载']) {
    const card = gallery.getByRole('group', { name })
    await card.getByText('查看代码').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('仅无进度')
    await expect(dialog.getByRole('radio')).toHaveCount(0)
    await expect(dialog.locator('pre')).not.toContainText(/progress|%/)
    await dialog.getByText('复制代码').click()
    expect(await page.evaluate(() => window.copied)).toBe(await dialog.locator('pre').textContent())
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  }
})

test('mobile code view switches the gallery, previews the chosen mode and copies the exact source', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const card = page.getByRole('group', { name: '咖啡拉花' })
  await card.getByText('查看代码').click()
  const dialog = page.getByRole('dialog', { name: /咖啡拉花/ })
  const code = dialog.locator('pre')
  await expect(code).not.toContainText('progress')
  await dialog.getByRole('radio', { name: '有进度' }).check()
  await expect(code).toContainText('progress: 0')
  expect(await code.evaluate(node => node.scrollWidth <= node.clientWidth && document.body.scrollWidth <= innerWidth)).toBe(true)
  const source = await code.textContent()
  await dialog.getByText('复制代码').click()
  expect(await page.evaluate(() => window.copied)).toBe(source)
  await dialog.getByText('全屏预览').click()
  await expect(page.locator('.zt-loading__indicator')).toHaveAttribute('data-effect', 'coffee')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '12')
  await expect(page.locator('.zt-loading__text')).toHaveText('正在生成报表…')
  await expect(page.locator('.zt-loading-layer')).toHaveCount(0, { timeout: 5000 })
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('radio', { name: '有进度' })).toBeChecked()
  await card.getByText('复制', { exact: true }).click()
  expect(await page.evaluate(() => window.copied)).toBe(source)
})

test('the preview slider redraws every measured thumbnail and is hidden in loop mode', async ({ page }) => {
  const slider = page.getByRole('slider', { name: '预览进度' })
  await expect(slider).toBeHidden()
  await page.getByRole('radio', { name: '有进度' }).check()
  const frames = () => page.locator('.effect-gallery:visible canvas').evaluateAll(canvases =>
    canvases.map(canvas => canvas.toDataURL()))
  await slider.press('Home')
  const empty = await frames()
  await slider.press('End')
  const full = await frames()
  expect(empty).toHaveLength(10)
  expect(full.every((image, index) => image !== empty[index])).toBe(true)
  await page.getByRole('radio', { name: '无进度' }).check()
  await expect(slider).toBeHidden()
})

test('blocked clipboard offers selected source for manual copy', async ({ page }) => {
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('denied'))
    document.execCommand = () => false
  })
  await page.getByRole('group', { name: '星环漫游' }).getByText('复制', { exact: true }).click()
  const code = page.locator('.loading-code')
  await expect(code).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.getSelection().toString())).toContain('effect: "orbit"')
  await expect(page.locator('.zt-message-stack')).toContainText('请手动复制')
})
