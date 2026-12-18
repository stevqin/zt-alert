# 更新日志

## 0.1.8 — 2026-12-18

- `ZtLoading` 在手机竖屏及触屏横屏上自动缩小图案。常规动效默认宽 112px，横向动效 156px，圆环 36px，圆环内图标约 22px。桌面默认尺寸、文字和遮罩保持不变。
- `open()` 和 `update()` 新增 `size`，以正数指定图案宽度，单位为 CSS 像素。设置 `size: null` 恢复自适应。调整尺寸时保留动画和进度。
- [演示页](https://stevqin.github.io/zt-alert/#loading-heading)和代码窗口支持设置全屏图标宽度。预览、查看代码和复制示例共用同一尺寸。

```js
const loading = ZtLoading.open({ effect: 'water', size: 100, text: '正在加载…' })
loading.update({ size: 128 })
loading.update({ size: null })
await loading.close()
```

## 0.1.7 — 2026-12-18

- 咖啡拉花、流金沙漏、山野列车、即时成像和磁带缓冲在图案内显示百分比。磁带的双卷轴之间新增琥珀色计数器，卷径、灯格与滑块同步变化。更新进度只需 `loading.update({ progress })`，任务文字可保持不变。
- 演示页「有进度」提供 0% 到 100% 的预览滑块。拖动可对比各款动效，点击图案仍从 0% 开始全屏演示。传入 `progress: null` 后回到无进度动画，隐藏读数。
- 水滴注满 `water` 在有进度时按新增水量释放水滴或短水流，触水后才抬升液面并更新画面读数。进度暂停时水花和气泡逐渐消散，水面静止。进度回调下修时平滑排水。无进度时仍循环滴水，成功关闭时注满。
- 弹跳三点 `bounce` 成功关闭时，三颗球落槽变绿并合为一枚绿色圆形对勾。失败或取消时使用 `close({ complete: false })` 跳过成功动画。

新增五款 `ZtLoading` 动效，沿用默认遮罩。等待时间不确定时，推荐 `orbit` 和 `train`，两者可以持续循环且不显示刻度。

| 动效 | 省略 `progress` | 传入 `progress` |
| --- | --- | --- |
| 星环漫游 `orbit` | 卫星交错绕行，适合连接与初始化 | 点亮星环并显示百分比 |
| 咖啡拉花 `coffee` | 蒸汽升腾，适合短时等待 | 杯身读数随液面反色，满杯时出现心形拉花 |
| 流金沙漏 `hourglass` | 沙漏定时翻转，适合排队 | 指针跟随下瓶沙面，底座铭牌显示百分比 |
| 山野列车 `train` | 列车穿行山林，适合耗时任务 | 车厢显示百分比，路线逐站点亮，抵达终点后停车 |
| 即时成像 `camera` | 循环出片，适合图片处理 | 镜头光环与中心读数同步变化，照片逐渐滑出 |

演示页按任务类型筛选动效，预览和复制代码随模式同步切换。

- **无进度**展示 15 款动效和 6 个基础示例。`bounce`、`jelly`、`blocks`、`radar`、`rocket` 和默认圆环仅演示等待与关闭，不再用文字模拟百分比。
- **有进度**只展示画面能跟随 `progress` 变化的 10 款动效。适合下载、导入等能获取完成比例的任务。可在代码窗口切换两种模式。

```js
// 先等待任务调度，收到首个进度值后再显示进度条
const loading = ZtLoading.open({ effect: 'train', text: '正在排队…' })
try {
  await exportReport(percent => {
    loading.update({ progress: percent, text: '正在导出…' })
  })
  await loading.update('导出完成').close()
} catch (error) {
  await loading.close({ complete: false })
  throw error
}
```

## 0.1.6 — 2026-12-17

`ZtLoading` 新增十款动效，均沿用默认圆环的半透明遮罩和背景模糊。不指定 `effect` 时仍显示默认圆环。

### 无进度加载怎么选

**普通接口请求首选 `bounce`，搜索和检测选 `radar`，工作台启动选 `rocket`。** 十款都可以省略 `progress`。如果任务耗时难以预估，优先选没有刻度、步骤或水位的循环动画，避免让用户误以为任务快结束了。

| 动效 | `effect` | 无进度时的表现 | 适用场景 |
| --- | --- | --- | --- |
| 弹跳三点 | `bounce` | 三颗小球轮流弹跳 | 提交表单、查询报表等通用等待 |
| 雷达扫描 | `radar` | 扫描线循环旋转，完成时光点聚拢 | 搜索设备、检测连接、匹配数据 |
| 火箭发射 | `rocket` | 等待时悬停，完成时升空 | 登录后进入工作台、应用初始化 |
| 果冻吞球 | `jelly` | 反复吞球，完成时弹起 | 适合轻松风格的图片处理、内容生成 |
| 花瓣绽放 | `bloom` | 花瓣旋转舒展，花心不显示数字 | 生成海报、渲染预览 |
| 流光圆环 | `glow` | 光弧绕圈，中心显示三点，完成时显示 100% | 先等待服务器准备文件，再切换到下载进度 |
| 机械翻页 | `flip` | 循环翻动 `LOAD`，完成时翻到 `DONE` | 生成导出文件、批量处理 |
| 积木拼合 | `blocks` | 三块积木依次落槽后循环，槽位编号不代表业务步骤 | 组装模块、拼合素材 |
| 磁带缓冲 | `cassette` | 卷轴转动，滑块往返移动 | 音视频缓冲，滑块位置不代表已下载比例 |
| 水滴注满 | `water` | 水面随水滴逐渐升高并保留空隙，成功关闭时才注满 | 数据同步、文件导入。长时间排队建议改用 `bounce` |

### 用例一：查询报表，接口只返回最终结果

新建实例时省略 `progress` 即可。请求成功后调用 `close()` 播放完成动画。请求失败或取消时用 `close({ complete: false })` 跳过完成动画，避免提示成功。

```js
import { ZtLoading } from '@ztechjs/zt-alert'
import '@ztechjs/zt-alert/style.css'

async function queryReport(url, signal) {
  const loading = ZtLoading.open({ effect: 'bounce', text: '正在查询报表…' })
  try {
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error(`报表查询失败（${response.status}）`)
    const data = await response.json()
    await loading.update('查询完成').close()
    return data
  } catch (error) {
    await loading.close({ complete: false })
    throw error
  }
}
```

### 用例二：先等待文件生成，再显示实际下载进度

`glow`、`cassette`、`flip`、`water` 和 `bloom` 支持 0 到 100 的进度值。下面的 `prepareFile` 和 `downloadFile` 由业务提供，下载回调接收已下载字节数和总字节数。

```js
async function exportReport(prepareFile, downloadFile) {
  const loading = ZtLoading.open({ effect: 'glow', text: '正在生成文件…' })
  try {
    const url = await prepareFile()
    loading.update('正在下载…')
    await downloadFile(url, (loaded, total) => {
      loading.update({ progress: total > 0 ? loaded / total * 100 : null })
    })
    await loading.update('下载完成').close()
  } catch (error) {
    await loading.close({ complete: false })
    throw error
  }
}
```

**切回无进度模式**时调用 `loading.update({ progress: null })`。`progress: 0` 表示已知进度为 0%。重复调用 `open()` 会复用当前实例，省略 `progress` 会保留上一次的值。进度达到 100% 后仍需调用 `close()`。

## 0.1.5 — 2026-10-30

- 完善中文主文档，补充六类组件的功能效果、演示入口、使用场景、配置与示例。
- 新增完整英文 README，提供中英文切换，并将两份文档一并纳入 npm 包。
- 清理历史执行指令与样式注释中的旧组件引用，组件 API 与运行行为保持不变。

## 0.1.4 — 2026-10-28

- Dialog、Drawer、全屏 Dialog 和 Loading 先绘制初始状态再启动入场，避免首屏初始化阻塞时跳过动画；入场前关闭会取消待启动任务，并补充 Chromium / WebKit 回归测试。
- Message 和 Notification 同样先绘制初始状态，再同步启动滑入、回弹和图标绘制；自动关闭从开始显示时计时，避免首屏繁忙消耗展示时间。支持首帧间清理及待入场时更新内容。
- MessageBox 在初始状态完成一帧绘制后启动出场动画，避免首次加载时与首帧初始化挤在一起；提前关闭会取消待启动的动画。
- 遮罩独立淡入淡出，避免遮罩与弹框透明度叠加、掩盖出场前段的拉伸动作；保留回弹曲线、图标绘制和减少动态效果支持。

## [0.1.3](https://github.com/stevqin/zt-alert/releases/tag/v0.1.3) — 2026-10-21

### 动效优化

- MessageBox 与 Dialog 改为约 560ms 的带重量感果冻弹跳进场：位移伴随拉伸和挤压，第一下回弹明显，后续逐步收住。
- MessageBox 与普通 Dialog 关闭时立即响应，先缩小 150ms，再用 200ms 下落淡出；中途关闭会接住当前姿态，避免跳变。
- Drawer 使用更轻的侧向果冻弹性，约 480ms 滑入、330ms 滑出；Dialog 全屏模式保留轻量淡入淡出。
- Message 从上方、Notification 从右侧以约 440ms 的轻果冻弹性进入；退出先轻收 90ms，再用 210ms 沿原方向淡出。
- Message 和 Notification 等完整退场结束后再移除节点，剩余消息平滑补位。更新同一 ID 不重播入场；退出中重新打开会从当前姿态自然恢复。
- 内置状态图标描边继续与 MessageBox 首次回缩协调。`shake: false` 保留轻量动效；所有组件继续尊重系统“减少动态效果”设置。

### 修复

- 修复遮罩或子元素动画先结束时，弹层被过早销毁、退场动作被截断的问题。
- 修复进场期间关闭 Dialog 后，延迟的 `onShow` 回调仍可能触发的问题。
- 补齐提前关闭、退出中恢复、消息堆叠补位、全屏切换、减少动态效果等浏览器回归测试。

### 兼容性

- 现有 API、选项与类型保持兼容，无新增运行时依赖。
- ESM、CSS 与声明文件继续独立发布；更新日志随 npm 包提供。
