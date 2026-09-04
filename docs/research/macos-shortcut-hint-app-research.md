# macOS 快捷键提示工具 —— 开源项目调研与新仓库规划

> 调研人：macOS快捷键助手项目规划师
> 日期：2026-09-04
> 目标：为"在要用的时候弹出快捷键提示"这一需求，在 GitHub 上寻找可复用/可二次开发的开源项目，选定基础方案，并给出新建仓库的完整规划。

---

## 1. 需求拆解

用户核心痛点：**记不住 macOS 及各应用的快捷键，希望在需要时（而不是提前背诵）自动弹出当前活跃应用可用的快捷键提示**。据此拆解为三个可验证的能力点：

1. **上下文感知**：能识别当前最前台（focused）应用，而不是一份静态、与应用无关的速查表；
2. **按需触发**：通过按住/双击某个按键（如 ⌘）或全局热键唤起，而不是常驻悬浮窗；
3. **可扩展的快捷键数据库**：支持为不同 App 维护/新增自定义快捷键条目，而不是写死在代码里。

以下调研以这三点作为功能匹配的评分依据。

---

## 2. 搜索关键词记录

按 Rules 要求，本次调研使用了以下中英文关键词组合在 GitHub / Web 上检索（均为真实检索，非虚构）：

- `macOS shortcut overlay app open source GitHub`
- `keyboard shortcut hint Mac GitHub open source menu bar`
- `mac hotkey popup cheat sheet GitHub`
- `CheatSheet app open source alternative hold command key show shortcuts GitHub`
- `快捷键提示 mac 开源 GitHub 项目`
- `macOS app context aware shortcut suggestion accessibility API open source`
- `"hold ⌘" OR "hold cmd" reveal current app keyboard shortcuts menu bar GitHub swift`
- `KeyClu GitHub source code` / `KeyCastr GitHub stars keystroke visualizer`

---

## 3. 候选项目对比表

| 项目 | 地址 | Star | License | 最近活跃 | 语言 | 核心机制 |
|---|---|---|---|---|---|---|
| **Keyly** | [hoaiphongdev/keyly](https://github.com/hoaiphongdev/keyly) | 11 | MIT | 2026-02（活跃，近期仍有 CHANGELOG/功能提交） | Swift (Swift Package) | 按住 ⌘（时长可配）弹出**当前聚焦 App** 的快捷键列表，支持 `.keyly` 模板 + 全局 `setting.conf` |
| **KeyCastr** | [keycastr/keycastr](https://github.com/keycastr/keycastr) | 15.1k | BSD-3-Clause | 持续维护（391 commits，84 open issues，社区活跃） | Objective-C | 按下按键后**实时显示已按下的按键**（用于录屏/演示），属于"事后可视化"而非"事前提示" |
| **Cheaters** | [ttscoff/cheaters](https://github.com/ttscoff/cheaters) | 480 | 未在仓库中声明明确 License（需与作者确认） | 低频维护（最近一次实质性提交约 2025-01，此前有多年空档） | HTML/JS | 一组 HTML 速查表，通过 Automator 弹出悬浮浏览器窗口；**不自动识别当前 App**，需手动切换页面，热键需依赖 Keyboard Maestro / Alfred 等第三方工具 |
| **KeyboardOverlay** | [zorth64/KeyboardOverlay](https://github.com/zorth64/KeyboardOverlay) | 18 | GPL-3.0 | 较新但提交较少 | Swift | 在屏幕上叠加一张**透明键盘图**，标注特殊字符/组合键，面向语言学习/键盘布局场景，**与"当前 App 快捷键"无关** |
| KeyClu（参考，非候选） | [Anze/KeyCluCask](https://github.com/Anze/KeyCluCask) | ~2.5k（仓库） | 仓库含 BSD-3-Clause-Clear 声明，但**仓库内无 Swift/Xcode 源码**，仅含 README、changelog、图片，实为 Homebrew Cask 分发信息仓库 | 活跃（issue/生态活跃） | 未知（应用本体闭源，仅二进制分发） | 功能与用户需求**完全一致**（按住 ⌘ 弹出当前 App 快捷键 + 可扩展 Extensions），但**无法 fork 复用**，只能作为产品形态/交互设计的参考对象 |

> 说明：KeyClu 的产品形态与用户诉求高度吻合，是市场验证信号（说明这个需求真实存在且有人买单/使用），但由于其应用本体未开源（GitHub 仓库只是 Cask 元数据 + 文档，无源代码），**不满足"可 fork 二次开发"的前提**，故仅作交互设计参考，不纳入候选打分。

---

## 4. 深度评估

### 4.1 功能覆盖度打分（满分 3 项能力点）

| 项目 | 上下文感知（识别前台App） | 按需触发（按键/热键唤起） | 可扩展快捷键数据库 | 得分 |
|---|:---:|:---:|:---:|:---:|
| **Keyly** | ✅ 自动检测最前台应用 | ✅ 按住 ⌘，时长/触发键可配 | ✅ `.keyly` 模板文件，纯文本 `key/command \| description` 格式，易扩展 | **3/3** |
| KeyCastr | ❌（不区分 App，只显示按键本身） | ❌（是按下即显示，非"未按先提示"） | ❌（无快捷键语义数据库，只是键位可视化） | 0/3 |
| Cheaters | ❌（需手动选页面） | ⚠️ 需依赖第三方热键工具间接实现 | ✅ HTML 页面本身可视为速查表数据 | 1.5/3 |
| KeyboardOverlay | ❌（与 App 无关，展示键盘图） | ✅ 可配置快捷键切换显示/隐藏 | ❌（仅特殊字符表，非"应用快捷键"语义） | 1/3 |

### 4.2 代码质量与可维护性

- **Keyly**：Swift Package Manager 结构清晰（`Sources/Keyly/`、`templates/`、`scripts/`、`docs/`），有 `justfile`（构建自动化）与 `mise.toml`（工具链管理），说明工程化程度不错；`CHANGELOG.md` 维护规范，版本号已到 1.7.3，短期内多次迭代（UI 重做、快捷键文案调整），可读性和可改造性较好。缺点：单一贡献者（Bus Factor = 1），社区规模小（11 star），尚未经过大规模真实用户验证，可能存在边缘场景 bug（如某些应用无法正确获取前台窗口、深色模式适配等）。
- **KeyCastr**：工程成熟度最高（15.1k star、576 fork、84 open issues 说明有真实用户反馈闭环），但代码库用 Objective-C 编写，且核心逻辑（键盘事件捕获、可视化渲染）与"按 App 提示快捷键"这一诉求几乎不重叠，复用价值低于 Keyly。
- **Cheaters**：本质是静态网页 + Automator 脚本组合，几乎没有"原生 App 工程"可言，二次开发意味着从零重写宿主 App 部分，只能复用其"HTML 速查表内容组织方式"这一思路。
- **KeyboardOverlay**：GPL-3.0 协议在需要商业分发或与 MIT/Apache 生态混用时有传染性限制，且功能语义（键盘布局展示）与需求偏差较大，改造成本高于收益。

### 4.3 活跃度

- Keyly：近 7 个月内有持续提交（含功能新增、Bug 修复、模板新增），issue/PR 量少是因为项目新且用户少，非停滞。
- KeyCastr：活跃度最高，但方向不同，仅作为"悬浮窗/透明窗口渲染"技术参考。
- Cheaters / KeyboardOverlay：维护频率低，均不建议作为长期依赖的基础。

---

## 5. 匹配度结论与推荐

**推荐以 [Keyly](https://github.com/hoaiphongdev/keyly)（MIT License）作为二次开发基础项目。**

推荐理由：

1. **功能匹配度最高（3/3）**：已经实现"识别当前前台 App → 按住指定按键 → 弹出该 App 快捷键列表"的完整闭环，与用户诉求几乎是同一产品命题，属于"需少量修改"档位（而非需大量改造）。
2. **License 友好**：MIT 协议允许自由 fork、修改、商用与再分发，只需保留版权声明，不存在 GPL 类协议的传染性问题。
3. **技术栈匹配**：纯 Swift + Swift Package Manager，符合 macOS 原生开发路线，未来若要接入 Accessibility API（读取更多 App 上下文）或做通知中心/悬浮窗方案的增强，技术栈是连续的。
4. **架构可扩展**：快捷键数据以 `.keyly` 纯文本模板文件承载，天然适合"系统默认快捷键 + 应用专属快捷键"的分类存储结构，二次开发时无需推翻现有数据层。

需要在其基础上做的修改/增强（"需少量修改"清单）：

- **模板数据库补全**：当前 `templates/` 社区模板覆盖有限（仅少量 App，如 Figma、VS Code），需要补充国内常用 App（微信、飞书、Xcode、Finder、Safari 等）的快捷键模板；
- **触发方式增强**：评估是否需要增加"双击"、"三指手势"等更多触发方式，覆盖 ⌘ 已被系统/其他工具占用的场景；
- **稳定性打磨**：单一贡献者项目需要补充自动化测试（目前仓库未见测试目录），尤其是"前台 App 检测"在全屏/多桌面/分屏场景下的边界情况；
- **本地化**：补充中文界面与中文 README，降低国内用户使用门槛；
- **可选：智能推荐**：在现有"手动按住呼出"基础上，探索"根据使用频率/最近使用不熟悉的操作"做主动提示（对标 workflow 中的"上下文感知设计"目标），这是在 Keyly 现有能力之上的增量创新点，而非它已具备的能力。

风险提示：Keyly 社区规模小（11 star，单一贡献者），fork 后应尽早在 upstream 提交 issue/PR 保持同步，避免后续维护完全脱节；如 upstream 后续停止维护，需评估是否转为完全独立维护的 hard fork。

---

## 6. 新仓库规划方案

### 6.1 仓库命名建议

`macos-shortcut-hint`（全部小写 + 连字符，符合 GitHub 惯例；避免与调研中出现的 `macOS-Shortcut-Hint` 大小写歧义，统一小写便于跨平台 clone 兼容）。

Fork 关系：从 `hoaiphongdev/keyly` fork 后重命名，或在 README 中以"Forked from Keyly by hoaiphongdev (MIT License)"明确标注出处，满足开源协议合规要求。

### 6.2 目录结构规划

```
macos-shortcut-hint/
├── Sources/
│   └── ShortcutHint/            # 应用主体源码（沿用 Keyly 的 SwiftPM 结构）
│       ├── App/                 # App 入口、菜单栏图标、生命周期
│       ├── Detection/           # 前台 App 检测（NSWorkspace / Accessibility API）
│       ├── Overlay/             # 弹出提示窗口 UI（NSPopover / 自定义悬浮窗）
│       ├── ShortcutStore/       # 快捷键数据库加载、解析、分类存储
│       └── Settings/            # 触发方式、时长、快捷键等用户设置
├── Templates/                   # 按 App 分类的快捷键数据文件（.json 或沿用 .keyly 格式）
│   ├── system/                  # macOS 系统级默认快捷键
│   └── apps/                    # 各第三方 App 专属快捷键（每个 App 一个文件）
├── Tests/
│   └── ShortcutHintTests/       # 单元测试：模板解析、前台检测 mock、触发逻辑
├── docs/
│   ├── architecture.md          # 技术方案说明（API 选型、触发机制、数据结构）
│   ├── contributing-templates.md# 如何贡献新 App 的快捷键模板
│   └── screenshots/
├── scripts/                     # 构建 / 打包 / 发布脚本
├── .github/
│   ├── ISSUE_TEMPLATE/
│   └── workflows/                # CI：build + test + lint
├── Package.swift
├── README.md
├── README_EN.md
├── CHANGELOG.md
├── LICENSE                       # 沿用 MIT，并在 NOTICE/README 中标注 Keyly 原始出处
└── CONTRIBUTING.md
```

### 6.3 README 大纲

1. 项目简介（一句话 + 效果 GIF：按住 ⌘ 弹出当前 App 快捷键）
2. 系统要求（最低支持 **macOS 13 Ventura**，理由见 §6.5）
3. 安装方法（Homebrew Cask / 直接下载 dmg / 源码构建三种）
4. 使用说明（默认触发方式、如何切换/自定义触发键）
5. 自定义快捷键配置方法（模板文件格式说明 + 示例 + 如何为新 App 贡献模板）
6. 路线图（链接到 Milestones）
7. 致谢与出处声明（"本项目基于 [Keyly](https://github.com/hoaiphongdev/keyly)（MIT License）二次开发，感谢原作者 hoaiphongdev"）
8. License

### 6.4 分支与 Issue/里程碑规划

- 分支策略：`main`（稳定发布）+ `develop`（日常开发）+ `feature/*`（功能分支），PR 从 `feature/*` 合入 `develop`，定期发版时合入 `main` 并打 tag。
- Milestone 1（MVP，对齐 Keyly 现有能力 + 中文化）：
  - [ ] Fork 并完成中文 README / 本地化字符串
  - [ ] 补充 10+ 常用 App 的快捷键模板（微信、飞书、Xcode、Finder、Safari、VS Code、Chrome 等）
  - [ ] 补充单元测试（模板解析、前台 App 检测）
  - [ ] Homebrew Cask 打包发布
- Milestone 2（体验增强）：
  - [ ] 支持多种触发方式（长按/双击/自定义热键）
  - [ ] 深色模式与多显示器适配
  - [ ] 悬浮窗位置/主题可自定义
- Milestone 3（智能化，超出 Keyly 现有能力的创新点）：
  - [ ] 基于使用频率的"生僻操作"主动提示
  - [ ] 快捷键使用统计面板

### 6.5 系统兼容性说明

Keyly 声明最低支持 macOS 12（Monterey）；考虑到 `NSWorkspace` 前台窗口 API 在较新系统上更稳定、且苹果对 macOS 12 的安全更新窗口已临近尾声，建议新仓库将**最低支持版本定为 macOS 13 Ventura**，并在 README 中明确标注，避免在过旧系统上出现无法预期的 Accessibility 权限问题。

---

## 7. 结论

- 已完成对 5 个真实 GitHub 项目（Keyly、KeyCastr、Cheaters、KeyboardOverlay、KeyClu 分发仓库）的调研与评分；
- **推荐基础项目：[hoaiphongdev/keyly](https://github.com/hoaiphongdev/keyly)（MIT License）**，属于"需少量修改"档位；
- 已给出新仓库 `macos-shortcut-hint` 的完整目录结构、README 大纲与三阶段里程碑规划，可直接据此在 GitHub 上创建仓库并开始开发。
