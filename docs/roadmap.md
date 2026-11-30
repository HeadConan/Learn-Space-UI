# Lemma AI · Learn Space — UI 原型开发 Roadmap

> **核心目标**：为 Lemma AI 的 Learn Space 构建一系列高保真、强视觉表达与卓越交互手感的 UI 原型，验证「同一个学习空间的三种观察视角」以及从「目标驱动」到「自由漫游」的完整体验闭环。

---

## 产品核心心智模型

Learn Space 不是传统 AI 教育工具或聊天窗口，而是一个**以 Learner 为中心、同时支持现实目标实现与长期认知成长的个人学习环境**：

- **Grid View（网格视角）**：了解**现在** — 空间概览与入口，随 Learner State 在「目标 / 探索 / 反思」三种导向间动态重组。
- **Canvas View（画布视角）**：理解**如何走到现在** — 认知演变、知识联系、开放问题与兴趣迁移的可视化空间（非庞大知识图谱）。
- **Wandering Mode（漫游模式）**：支持**继续前进** — 用户投入时间最多的主交互环境，分为「空间入口桌面（Onboarding）」与「沉浸式学习工作区（Active Workspace）」两层。

---

## 分阶段实施路线图

### Phase 0 · 规范对齐与文档沉淀（当前阶段）
- [x] 解读 Design Draft，明确三视角关系与双层漫游结构。
- [x] 建立 `docs/` 文档目录，完成 Roadmap、视觉规划、交互手感规划。
- [ ] 与设计者确认页面切换逻辑与工程骨架方案。

### Phase 1 · 应用骨架与共享上下文层（Skeleton & Core Shell）
- **全局状态上下文（`LearnSpaceContext`）**：统一维护 Learner Profile（如 Ceaser）、当前视角（`grid` / `canvas` / `wandering`）、Grid 导向（`goal` / `explore` / `reflect`）、Wandering 入口风格（`blocks` / `gouache`）、以及跨视角共享的 Topic / Insight / Open Question 数据。
- **极简左侧边栏（Left Rail）**：复刻草稿中的低干扰导航骨架（收起按钮、速记、全局搜索、置顶、三视角切换入口、资料库、底部 Global Agent 触发球），支持键盘快捷键切换。
- **空间化视角过渡容器（View Transition Stage）**：实现 Grid ↔ Canvas ↔ Wandering 之间的连贯转场，而非硬切路由。

### Phase 2 · Grid View 原型（三种导向动态网格）
- **Goal-oriented（目标驱动型）**：突出当前目标进度（如「两周之内让西语达到 B1 水平？」）、薄弱认知点提醒（Areas That Need Attention）、下一步可执行学习切片（如西语虚拟式时态）。
- **Exploration-oriented（探索驱动型）**：以好奇心线索与个性化语言风格组织卡片（如《百年孤独》、音乐专辑、思乡意象、对话引子 `"你说过 LLMs 不能 Leap"`），支持由 Global Agent 风格切换文案语气。
- **Reflection-oriented（反思驱动型）**：以过去 → 现在的认知对比为核心（`"Cogito, ergo sum"`、月度思维方式报告、6 个月前的观点回看、思维模式阅读卡片）。
- **导向切换器**：支持在原型中即时切换三种导向，直观体验同一 Bento Grid 系统的模块权重与视觉重心重构。

### Phase 3 · Wandering Mode 第一层：Onboarding 空间桌面
- **自由拖拽与果冻碰撞物理引擎（Jelly Physics）**：组块（日程切片 `Café español 17:30--18:20`、文档、对话、快速想法输入 `"在想些什么？"`）支持任意拖拽、弹性挤压形变与相互碰撞推挤。
- **双视觉方案即时切换**：
  - **方案一 · 色块（Color Blocks）**：高识别度软糖/色块隐喻，强调块面节奏与物理手感的纯粹验证。
  - **方案二 · 插画（Wax Pastel & Gouache）**：引入蜡笔与水粉质感（Wax Pastel & Gouache）的场景化封面艺术，营造极具个人风格的学习氛围。
- **双击入潜动效**：双击任意组块，从该组块的空间位置平滑缩放展开，进入真正的 Wandering Active Workspace。

### Phase 4 · Wandering Mode 第二层：Active Workspace（突破 3/10 传统分屏）
- **超越「左侧 PDF + 右侧 Chatbot」的传统布局**：构建连续、有呼吸感的「活的学习环境（Living Environment）」。
- **六大核心活动无缝共处**：
  1. **Conversation（智识同伴对话）**：AI 提出反问、挑战假设、追随好奇心，而非单纯答题。
  2. **Structured Learning（结构化课程路径）**：嵌入式进度脉络与微课节拍。
  3. **Reading & Research（深度阅读与批注）**：划词即触发思考火花或关联上下文。
  4. **Practice（练习与即时反馈）**：场景化轻练习卡，不打断心流。
  5. **Open Exploration（开放联想枝杈）**：随时从当前段落分叉出新好奇线。
  6. **Knowledge Externalization（会话内轻量外部化画布）**：随手把对话与阅读中产生的想法拖出、整理，并支持一键「沉淀（Crystallize）」至 Canvas View。

### Phase 5 · Canvas View 原型（认知轨迹与演变画布）
- **反「节点浓汤」设计**：克制节点数量，突出**有意义的联系、变化与演进**。
- **五大认知维度可视化**：
  - Learning Trajectory（时间与主题阶段脉络）
  - Knowledge Connections（跨领域概念桥接）
  - Evolving Interests（兴趣如何从一个领域生长到另一个领域）
  - Open Questions（悬而未决、持续串联不同学习经历的问题）
  - Intellectual Development（观点随时间发生的认知跃迁对比）
- **双向联动**：支持从 Canvas 中某条轨迹/开放问题直接唤起或跳回 Wandering Mode 继续探索。

### Phase 6 · 跨视角打磨与细节调优
- 补全 Wax Pastel & Gouache 定制插画管线资产。
- 精细调校微交互曲线、阻尼系数、排版呼吸感与无障碍键盘流。
