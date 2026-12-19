# Lemma AI · Wandering Mode UI/UX 原子化原型总待办清单

> **工作方式**：先拆解与打磨「原子化 UI/UX 组件」，在 `/wandering/components` 路由中完成视觉选型与交互状态验证，再逐个装配并精修七大 Wandering Mode 场景原型。
> **核心视觉基调**：Editorial Warmth（`Fraunces` 衬线阅读 + `Plus Jakarta Sans` 界面 + `JetBrains Mono` 刻度）、Obsidian 暗曜 / Vellum 纸页双主题、Zero-Pill 静态元数据、Liquid Glass Q 弹微交互，杜绝通用 SaaS 仪表盘或聊天套壳感。

---

## 一、全局基础路由与基础设施

- [x] **独立原型路由体系**：保留 `/` 原有 Learn Space 完整不改，规范化重构为 `/wandering` 总览页、`/wandering/components` 组件库及七大 `/wandering/*` 清晰语义路由（并保留旧路径自动兼容重定向）
- [x] **轻量共享场景切换器**：`WanderingSceneChrome` 支持在七大场景、`/wandering` 与 `/wandering/components` 间无缝跳转并同步双主题
- [x] **UI Component Library `/wandering/components`（本轮落地）**：
  - 按原子家族分类展示所有组件，支持 **Variant A/B 实时选型**、**Dark/Light 实时预览**、**视口宽度切换**、**交互状态触发**与 **待开发排期总览**。

---

## 二、原子化 UI/UX 组件拆解清单（在 `/wandering/components` 逐个开发与选型）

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

### A3 · 空间词汇记忆原子（已落地 · 极简 Liquid Glass）
- [x] **V1 · `RecallWordTile`**：两行极简衬线标本卡片（词条 + IPA/状态），集成 `useLiquidJelly` Q 弹凹陷微颤、鼠标追光 Fresnel 边缘与微弱色散
- [x] **V2 · `SpatialClusterZone`**：`1px` 极细发丝线章节标头，彻底移除色块框与虚线边界，释放 80% 画布呼吸感
- [x] **V3 · `VocabularySpecimenSheet`**：点击展开的单个 Liquid Glass 词条精读面板，支持光学模糊遮罩、语音朗读、`1/2/3/Space/←/→` 键盘仪器化操作与居中悬浮胶囊收纳队列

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

### A7 · TOEFL Writing Studio 原子（已落地 · 黑白 Liquid Glass）
- [x] **W1 · `IntegratedSourceDeck`**：综合写作阅读原文 + 教授讲座音频模拟播放器、波形拖拽标尺与逐点反驳提示卡
- [x] **W2 · `AcademicDiscussionThread`**：学术讨论（Academic Discussion）教授提问与两位同学观点卡片
- [x] **W3 · `MonochromeCbtEditor`**：黑白 Liquid Glass CBT 作文编辑器（Cut / Copy / Paste / Undo / Hide Word Count + 字体设置联动）
- [x] **W4 · `WritingEvaluationSheet`**：提交后词数/句长/词汇丰富度实算、要点覆盖核对与高分范文对照

---

## 三、Wandering Mode 场景原型重构与精修排期

| 顺序 | 页面名称 | 规范路由 | 当前状态 | 本阶段重点目标 |
|---|---|---|---|---|
| **01** | **TOEFL Reading Workspace** | `/wandering/reading` | **已完成初轮落地** | 采用 R1–R5 原子重构，呈现高质感「Agent 即时排版生成的托福阅读工作室」，支持 5 种真实托福阅读题型、选项排除划线、句子 `[■]` 原文实时预览插入、三档 Agent 在场度调节与模拟重新生成。 |
| **02** | **Vocabulary Canvas** | `/wandering/vocabulary` | **已完成极简质感重构** | 砍掉 80% 冗余色块、顶栏与卡片按钮；以 Liquid Glass Q 弹标本卡片、1px 发丝线分区标头、光学遮罩精读卡与居中悬浮胶囊完成极简交互体验。 |
| **03** | **TOEFL Speaking Studio** | `/wandering/speaking` | 已有初版 · 待原子精修 | 接入 S1–S3 原子、加入托福 Task 1–4 声学节奏对比与句级停留标记 |
| **04** | **Mock Exam (CBT) & TOEFL Writing Studio** | `/wandering/mock-exam` · `/wandering/writing` | **已完成本轮精修与扩展** | 黑白单色 + Liquid Glass 材质重构；支持 **Inter / Anthropic Serif** 字体与字号调节；独立出 **TOEFL Writing Studio**，覆盖 Task 1（综合写作）与 Task 2（学术讨论）完整实验区。 |
| **05** | **Diagnostic Score Report** | `/wandering/report` | 已有初版 · 待原子精修 | 接入 D1 原子、打通模考真实作答记录流向复盘报告 |
| **06** | **Concept Map Canvas** | `/wandering/concept-map` | 已有初版 · 待原子精修 | 接入 K1 原子、支持双指缩放与 Agent 自动生成对立论点桥接块 |
