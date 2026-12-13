# Lemma AI · Wandering Mode UI/UX 原子化原型总待办清单

> **工作方式**：先拆解与打磨「原子化 UI/UX 组件」，在 `/preview` 路由中完成视觉选型与交互状态验证，再逐个装配并精修六大 Wandering Mode 场景原型。
> **核心视觉基调**：Editorial Warmth（`Fraunces` 衬线阅读 + `Plus Jakarta Sans` 界面 + `JetBrains Mono` 刻度）、Obsidian 暗曜 / Vellum 纸页双主题、Zero-Pill 静态元数据、Liquid Glass Q 弹微交互，杜绝通用 SaaS 仪表盘或聊天套壳感。

---

## 一、全局基础路由与基础设施

- [x] **独立原型路由体系**：保留 `/` 原有 Learn Space 完整不改，新增 `/index` 及六大 `/wandering/*` 独立路由
- [x] **轻量共享场景切换器**：`WanderingSceneChrome` 支持在六大场景、`/index` 与 `/preview` 间无缝跳转并同步双主题
- [x] **原子组件选型工坊 `/preview`（本轮落地）**：
  - 按原子家族分类展示所有组件，支持 **Variant A/B 实时选型**、**Dark/Light 实时预览**、**视口宽度切换**、**交互状态触发**与 **待开发排期总览**。

---

## 二、原子化 UI/UX 组件拆解清单（在 `/preview` 逐个开发与选型）

### A1 · 阅读与语篇原子（TOEFL Reading 优先）
- [x] **R1 · `EditorialPassageSurface`**（长文排版与段落锚点容器）
  - 选型方案：`Editorial Vellum`（典藏纸页长卷，64ch 舒展行宽 + 左置段落序号） vs `Compact Academic`（紧凑双栏学术排版）
- [x] **R2 · `SentenceEvidenceSpan`**（句级高亮、页边批注、目标词聚光与文本插入点 `[A][B][C][D]` 原子）
  - 交互状态：默认阅读 / 琥珀·钴蓝·陶土三色划选 / 目标词聚光 / 证据锚定高亮 / `[■]` 句子插入槽
- [x] **R3 · `AgentReadingContextRibbon`**（Agent 生成态语境丝带 & 在场度调节）
  - 交互状态：展示当前生成的主题脉络与目标技能，支持切换 Agent 在场模式（`Silent Proctored 静默` / `Subtle Hints 轻提示` / `Active Scaffold 深度引导`）

### A2 · 题型与推理交互原子（TOEFL Reading 优先）
- [x] **R4 · `ToeflQuestionCard`**（托福全题型自适应作答卡）
  - 支持题型：
    1. `Factual / Negative Factual`（事实与否定事实题，支持考生右键或点击 **选项排除划线 Strike-through**）
    2. `Vocabulary in Context`（语境词汇题，自动聚光定位原文词汇）
    3. `Inference / Rhetorical Purpose`（推理与修辞目的，支持原文句子直选证据锚定）
    4. `Insert Text [■]`（句子插入题，点击原文 `[A][B][C][D]` 实时预览插入效果）
    5. `Prose Summary (3 of 6)`（六选三主旨概括，带已选槽位校验与逻辑梳理）
- [x] **R5 · `LiquidReadingDock`**（液态玻璃 Q 弹底部微控制胶囊）
  - 集成 `useLiquidJelly` 光学折射与 Q 弹手感，提供题号步进、字体字号调节、工具模式切换与即时核验入口。

### A3 · 空间词汇记忆原子（下一轮：P01 精修）
- [ ] **V1 · `RecallWordTile`**：折叠/展开态切换、IPA 发音触发、三态自评（Known / Uncertain / Practice）无纯色歧义标签
- [ ] **V2 · `SpatialClusterZone`**：Agent 自动重排分组框（按语义簇 / 记忆紧急度 / 词根词缀）
- [ ] **V3 · `FocusStagingDock`**：底部错词与待练词收集槽，支持一键推送至口语或阅读场景

### A4 · 语音与声学表达原子（后续：P03 精修）
- [ ] **S1 · `DualPhaseCountdownRing`**：准备倒计时 → 录音倒计时的高对比度视觉切换
- [ ] **S2 · `AcousticWaveformStrip`**：录音实时声波柱与回放进度拖拽标尺
- [ ] **S3 · `SyncedTranscriptStream`**：逐句跟读高亮与停顿/语速标尺（WPM）

### A5 · 严格考场纪律原子（已落地 · 黑白 Liquid Glass）
- [x] **E1 · `ProctoredExamHeader`**：高对比黑白 Liquid Glass 顶部栏（章节、倒计时、Settings 入口、Review 面板、提交门禁）
- [x] **E2 · `ExamTypographySettingsPanel`**：设置面板支持实时切换 **Inter / Anthropic Serif** 字体、字号与黑白表面极性
- [x] **E3 · `MonochromeLiquidOptionCard`**：黑白液态玻璃 Q 弹选项卡与纯黑白高反差选中态
- [x] **E4 · `ExamLiquidStepperDock`**：底部液态玻璃题号步进胶囊（作答与标记纯黑白状态点）
- [x] **E5 · `ExamNavigatorModal` & `ExamSubmitModal`**：液态玻璃全卷导航矩阵与交卷门禁弹窗

### A6 · 诊断复盘与知识探索原子（后续：P05 & P06 精修）
- [ ] **D1 · `SkillBottleneckRow`**：带状态文本标签与直接跳转行动按钮的能力诊断行
- [ ] **K1 · `ExplorationConceptNode` & `SemanticBezierEdge`**：可拖拽、可内联编辑、带关系标签的知识连线原子

---

## 三、六大 Wandering Mode 场景原型逐个精修排期

| 顺序 | 场景原型 | 路由 | 当前状态 | 本阶段重点目标 |
|---|---|---|---|---|
| **01** | **Agent 生成式托福 Reading 界面** | `/wandering/assessment` | **本轮重点完成** | 采用 R1–R5 原子重构，呈现高质感「Agent 即时排版生成的托福阅读工作室」，支持 5 种真实托福阅读题型、选项排除划线、句子 `[■]` 原文实时预览插入、三档 Agent 在场度调节与模拟重新生成。 |
| **02** | **Vocabulary Recall Canvas** | `/wandering/recall` | 已有初版 · 待原子精修 | 接入 V1–V3 原子、优化卡片翻面微动效与 Agent 聚合动画 |
| **03** | **Speaking Studio** | `/wandering/production` | 已有初版 · 待原子精修 | 接入 S1–S3 原子、加入托福 Task 1–4 声学节奏对比与句级停留标记 |
| **04** | **Exam Simulation** | `/wandering/simulation` | **已完成本轮精修** | 黑白单色（Monochrome B&W）+ Liquid Glass 材质重构；顶部设置面板支持 **Inter / Anthropic Serif** 字体与字号实时切换。 |
| **05** | **Performance Review** | `/wandering/review` | 已有初版 · 待原子精修 | 接入 D1 原子、打通模考真实作答记录流向复盘报告 |
| **06** | **Knowledge Exploration Canvas** | `/wandering/exploration` | 已有初版 · 待原子精修 | 接入 K1 原子、支持双指缩放与 Agent 自动生成对立论点桥接块 |
