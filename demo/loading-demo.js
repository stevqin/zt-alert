import { loadingArt } from '../src/core/loading-art.js'
import { ZtDialog, ZtLoading, ZtMessage } from '../src/index.js'

const scenes = {
  glow: ['流光圆环', '正在下载文件…', '圆环刻度'],
  water: ['水滴注满', '正在同步数据…', '滴入水量'],
  flip: ['机械翻页', '正在导出报表…', '翻牌数字'],
  bloom: ['花瓣绽放', '正在生成预览…', '花瓣展开程度'],
  orbit: ['星环漫游', '正在加载地图…', '星环亮起范围'],
  coffee: ['咖啡拉花', '正在生成报表…', '杯身反色刻度'],
  hourglass: ['流金沙漏', '正在处理文件…', '沙量与底座读数'],
  train: ['山野列车', '正在下载离线地图…', '车厢站牌与站点'],
  camera: ['即时成像', '正在导出照片…', '镜头光环与出片'],
  cassette: ['磁带缓冲', '正在缓冲音频…', '磁带计数器'],
  bounce: ['弹跳三点', '正在连接…'],
  jelly: ['果冻吞球', '正在整理文件…'],
  blocks: ['积木拼合', '正在组装模块…'],
  radar: ['雷达扫描', '正在搜索设备…'],
  rocket: ['火箭发射', '正在启动工作台…']
}
const icon = './assets/zt-mark.svg'
const dark = 'rgba(20, 24, 32, 0.76)'
const light = 'rgba(241, 245, 249, 0.86)'
const presets = [
  ['loading', '默认加载', { text: '正在读取报表…' }],
  ['loading-custom', '图标与文字', { icon, text: '正在同步库存数据…' }],
  ['loading-update', '更新加载内容', { text: '正在读取数据…' }, { icon, text: '正在生成报表…' }],
  ['loading-dark', '深色遮罩', { text: '正在读取报表…', maskColor: dark }],
  ['loading-light', '浅色遮罩', { text: '正在读取报表…', maskColor: light }],
  ['loading-mask-update', '切换遮罩', { text: '正在读取数据…', maskColor: light }, { text: '正在生成报表…', maskColor: dark }]
]
const steps = [12, 27, 46, 61, 73, 82, 94]
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
let measured = false
let size = null

function supportsProgress(effect) {
  return loadingArt[effect]?.measured === true
}

// The live preview and the copyable module use the same options, values and timings.
function example({ options, next }) {
  const { effect } = options
  const useProgress = measured && supportsProgress(effect)
  const initial = { ...options }
  if (size !== null) initial.size = size
  if (useProgress) initial.progress = 0
  // Show individual drops, a large transfer, then smaller increments near the rim.
  const samples = effect === 'water' ? [3, 7, 17, 47, 65, 86, 98] : steps
  const updates = useProgress ? samples : []
  const interval = 420
  const duration = effect ? (steps.length + 1) * interval : 1800

  async function preview() {
    const loading = ZtLoading.open(initial)
    try {
      if (next) {
        await delay(800)
        loading.update(next)
      }
      for (const progress of updates) {
        await delay(interval)
        loading.update({ progress })
      }
      await delay(updates.length ? interval : duration)
      await loading.update('已完成').close()
    } catch (error) {
      await loading.close({ complete: false })
      throw error
    }
  }

  const format = object => Object.entries(object).map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
  const code = [
    "import { ZtLoading } from '@ztechjs/zt-alert'",
    "import '@ztechjs/zt-alert/style.css'",
    '',
    'const wait = ms => new Promise(resolve => setTimeout(resolve, ms))',
    '',
    'async function run() {',
    ...(initial.icon || next?.icon ? ['  // 将图标地址换成项目里的图片路径'] : []),
    '  const loading = ZtLoading.open({',
    ...format(initial).map(field => `    ${field},`),
    '  })',
    '  try {',
    ...(next ? ['    await wait(800)', `    loading.update({ ${format(next).join(', ')} })`] : []),
    ...(updates.length ? [
      '    // 用实际任务的进度回调替换模拟循环',
      `    for (const progress of [${updates.join(', ')}]) {`,
      `      await wait(${interval})`,
      '      loading.update({ progress })',
      '    }',
      `    await wait(${interval})`
    ] : ['    // 将这行替换成实际的异步请求', `    await wait(${duration})`]),
    "    await loading.update('已完成').close()",
    '  } catch (error) {',
    '    await loading.close({ complete: false })',
    '    throw error',
    '  }',
    '}',
    '',
    'run()'
  ].join('\n')
  return { preview, code }
}

const redraw = []
const scrubber = document.querySelector('.loading-scrubber')
const slider = scrubber.querySelector('input')

function updateThumbnails() {
  scrubber.querySelector('span').textContent = slider.value + '%'
  redraw.forEach(paint => paint())
}

function refreshGallery() {
  scrubber.hidden = !measured
  document.querySelector('.loading-loops').hidden = measured
  document.querySelector('.loading-basics').hidden = measured
  document.querySelector('.loading-dual h3').hidden = measured
  document.querySelector('.loading-guidance').textContent = measured
    ? '拖动滑块对比同一进度下的动效。点击图案，从 0% 全屏预览到完成。'
    : '接口查询、设备搜索等任务只返回最终结果时，优先选用第一组循环动效。'
  updateThumbnails()
}

function modeSwitch(name, onChange) {
  const group = document.createElement('div')
  group.className = 'loading-modes'
  group.setAttribute('role', 'radiogroup')
  group.setAttribute('aria-label', '进度模式')
  for (const [value, label] of [[false, '无进度'], [true, '有进度']]) {
    const item = document.createElement('label')
    const radio = document.createElement('input')
    radio.type = 'radio'
    radio.name = name
    radio.value = String(value)
    radio.checked = measured === value
    radio.onchange = () => {
      measured = value
      toolbar.querySelector(`input[value="${value}"]`).checked = true
      refreshGallery()
      onChange?.()
    }
    item.append(radio, Object.assign(document.createElement('span'), { textContent: label }))
    group.append(item)
  }
  return group
}
const toolbar = modeSwitch('gallery-mode')

function sizeControl(onChange) {
  const control = document.createElement('div')
  control.className = 'loading-size'
  control.innerHTML = `
    <label>全屏图标
      <input type="number" inputmode="numeric" min="1" max="304" placeholder="自适应" aria-label="全屏图标宽度">
      <span>px</span>
    </label>
    <button type="button">恢复默认</button>`
  const input = control.querySelector('input')
  const reset = control.querySelector('button')
  function sync() {
    input.value = size ?? ''
    reset.disabled = size === null
  }
  function change(value) {
    size = value
    reset.disabled = size === null
    if (onChange) gallerySize.sync()
    onChange?.()
  }
  input.oninput = () => {
    if (input.validity.valid) change(input.value ? input.valueAsNumber : null)
  }
  input.onchange = () => {
    if (!input.validity.valid) {
      sync()
      ZtMessage.warning('请输入 1 到 304 之间的整数')
    }
  }
  reset.onclick = () => {
    change(null)
    sync()
  }
  sync()
  return { control, sync }
}
const gallerySize = sizeControl()

async function copyCode(item, container, codeBlock) {
  const { code } = example(item)
  try {
    await navigator.clipboard.writeText(code)
  } catch {
    const field = document.createElement('textarea')
    field.className = 'loading-clipboard'
    field.value = code
    const focused = document.activeElement
    container.append(field)
    field.select()
    let copied = false
    try { copied = document.execCommand('copy') } catch { /* Manual selection below. */ }
    field.remove()
    focused?.focus({ preventScroll: true })
    if (!copied) {
      if (!codeBlock) return openCode(item, true)
      selectCode(codeBlock)
      return
    }
  }
  ZtMessage.success('代码已复制')
}

function selectCode(block) {
  window.getSelection().selectAllChildren(block)
  ZtMessage.warning('浏览器未允许复制，请手动复制已选中的代码')
}

// Color only the tokens used by these snippets. Keep plain text intact for selection.
function showCode(block, code) {
  block.textContent = ''
  const tokens = /(\/\/[^\n]*|'[^']*'|"(?:\\.|[^"\\])*"|\b(?:import|from|const|async|function|new|try|for|of|await|catch|throw|false|\d+)\b)/g
  code.split(tokens).forEach((part, i) => {
    if (i % 2 === 0) return block.append(part)
    const token = document.createElement('span')
    token.className = part.startsWith('//') ? 'code-comment' : /^['"]/.test(part) ? 'code-string' : 'code-keyword'
    token.textContent = part
    block.append(token)
  })
}

function openCode(item, manual = false) {
  ZtDialog.open({
    title: item.name + ' · 使用代码', width: 680, showZoom: false, bodyPadding: 0,
    render(container) {
      container.innerHTML = `
        <div class="loading-code-tools">
          <div class="control-row">
            <button type="button">全屏预览</button>
            <button type="button" class="loading-copy">复制代码</button>
          </div>
        </div>
        <pre class="loading-code" tabindex="0"><code></code></pre>`
      const block = container.querySelector('code')
      const refresh = () => showCode(block, example(item).code)
      refresh()
      if (supportsProgress(item.options.effect)) {
        container.firstElementChild.prepend(modeSwitch('snippet-mode', refresh))
      } else {
        const note = document.createElement('span')
        note.textContent = '仅无进度 · 任务结束后关闭'
        container.firstElementChild.prepend(note)
      }
      const [preview, copy] = container.querySelectorAll('.control-row button')
      preview.parentElement.before(sizeControl(refresh).control)
      preview.onclick = () => example(item).preview()
      copy.onclick = () => copyCode(item, container, block)
      if (manual) requestAnimationFrame(() => selectCode(block))
    }
  })
}

function thumbnail(button, effect) {
  const { draw, width = 200, height = 200 } = loadingArt[effect]
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 224
  canvas.setAttribute('aria-hidden', 'true')
  button.prepend(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const time = { blocks: 1.48, bounce: .72, camera: 1.25, hourglass: 1.1, water: 2.4 }[effect] ?? .36
  function paint(at = time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.translate((canvas.width - width) / 2, (canvas.height - height) / 2)
    const progress = measured && supportsProgress(effect) ? slider.valueAsNumber / 100 : null
    draw(ctx, at, 0, progress, progress, 1)
    ctx.restore()
  }
  // Animate only the hovered or keyboard-focused illustration.
  let frame
  function play() {
    if (frame || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const start = performance.now()
    function tick(now) {
      paint(time + (now - start) / 1000)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  function stop() {
    cancelAnimationFrame(frame)
    frame = null
    button.querySelector('small').textContent = measured && supportsProgress(effect) ? scenes[effect][2] : effect
    paint()
  }
  button.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') play() })
  button.addEventListener('pointerleave', stop)
  button.addEventListener('focus', play)
  button.addEventListener('blur', stop)
  button.addEventListener('click', stop)
  if (supportsProgress(effect)) redraw.push(stop)
  else stop()
}

function addExample(item) {
  const { name, action, options: { effect } } = item
  const card = document.createElement('div')
  card.className = 'loading-card'
  card.setAttribute('role', 'group')
  card.setAttribute('aria-label', name)
  card.innerHTML = `
    <button class="loading-preview" type="button" aria-label="${name}">${name}${effect ? '<small></small>' : ''}</button>
    <div class="loading-actions">
      <button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/></svg>查看代码</button>
      <button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16H3V5a2 2 0 0 1 2-2h11v1"/></svg>复制</button>
    </div>`
  const [preview, view, copy] = card.querySelectorAll('button')
  preview.onclick = () => example(item).preview()
  view.onclick = () => openCode(item)
  copy.onclick = () => copyCode(item, card)
  if (effect) {
    preview.dataset.effect = effect
    thumbnail(preview, effect)
  } else preview.dataset.action = action
  const group = supportsProgress(effect) ? '.loading-dual' : '.loading-loops'
  document.querySelector(effect ? group + ' .effect-gallery' : '.loading-presets').append(card)
}

export function setupLoadingDemo() {
  scrubber.before(toolbar, gallerySize.control)
  slider.addEventListener('input', updateThumbnails)
  for (const [effect, [name, text]] of Object.entries(scenes)) addExample({ name, options: { effect, text } })
  for (const [action, name, options, next] of presets) addExample({ action, name, options, next })
  refreshGallery()
}
