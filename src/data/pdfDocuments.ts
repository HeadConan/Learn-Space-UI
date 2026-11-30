import type { FolderChildFile, OnboardingItem } from './onboardingItems';

export interface PdfCatalogDoc {
  id: string;
  title: string;
  shortLabel: string;
  url: string;
  meta: string;
  floatingInsight: string;
  starterPrompts: string[];
  recentConversation: {
    title: string;
    timeAgo: string;
    messages: {
      role: 'user' | 'companion';
      text: string;
      excerpt?: string;
    }[];
  };
}

export const PDF_CATALOG: PdfCatalogDoc[] = [
  {
    id: 'doc-ream',
    title: 'Ream: Unfolding Mutual Awareness in Human-Agent Workspaces',
    shortLabel: 'Ream (arXiv:2610.09497v1)',
    url: '/assets/papers/ream_mutual_awareness.pdf',
    meta: 'arXiv:2610.09497v1 [cs.AI] · 3 Pages',
    floatingInsight: '围绕这项工作安排五篇论文的阅读路线',
    starterPrompts: [
      '围绕这项工作安排五篇论文的阅读路线',
      '作者在这篇论文之后研究了什么？',
      '用图表对比主要结果与最强基线',
      '哪些后续研究验证或质疑了主要结论？',
    ],
    recentConversation: {
      title: '论文500字概述',
      timeAgo: '1天前',
      messages: [
        {
          role: 'user',
          text: '请用500字左右概括 Ream 这篇论文的核心问题、方法与实验结论。',
        },
        {
          role: 'companion',
          text: '《Ream》探讨的是人类学习者与 AI Agent 共处同一文献研读空间时的「相互感知（Mutual Awareness）」难题：当 Agent 运行速度远超人类且不断输出后台日志时，会造成严重的注意力税收；反之如果彻底黑箱化，用户又会迷失在分叉的综合结果里。作者提出三层协同设计——文件列表上的双色活动轨迹、带引用芯片的分栏文献阅读器，以及支持并行调度综合 Agent 的共享画布。在 N=24 人的跨论文综合实验中，Ream 在概念召回率（84.2%）与引用准确率（93.4%）上显著优于 ChatPDF（68.5%）与全自动总结流程 AutoLit（61.0%），同时将认知负荷降到最低。',
        },
      ],
    },
  },
  {
    id: 'doc-learnspace-draft',
    title: 'Learn Space 新方案草稿 · Lemma AI',
    shortLabel: 'Learn Space 新方案草稿.pdf',
    url: '/assets/aistudio/learn_space_______1016_11_28_9dd026b3.pdf',
    meta: 'Lemma AI · 2026-11-28 · 12 Pages',
    floatingInsight: '对照第 11 页原型与当前 Wandering 模式的设计边界',
    starterPrompts: [
      '总结文档中 Grid / Canvas / Wandering 三种视角的关系',
      '为什么文档给第 11 页原型只打了 3/10 分？',
      '提炼 Wandering Mode 区别于普通聊天的六个活动维度',
      '文档对 Canvas View 提出了哪些防信息过载原则？',
    ],
    recentConversation: {
      title: '设计草稿核心脉络速览',
      timeAgo: '2小时前',
      messages: [
        {
          role: 'user',
          text: '这份方案草稿最核心的批判点是什么？',
        },
        {
          role: 'companion',
          text: '草稿明确反对把 Learn Space 做成「左边 PDF + 右边聊天框」的 3/10 分静态割裂布局，强调同一个空间需要通过 Grid（概览）、Canvas（认知轨迹）和 Wandering（沉浸交互）三种观察视角保持上下文连续，并且不能把所有学习行为都压缩成聊天消息。',
        },
      ],
    },
  },
  {
    id: 'doc-linalg-ch4',
    title: 'Linear Algebra Ch.4: Eigenvalues & Invariant Directions',
    shortLabel: 'Ch4_Eigenvalues_Visual.pdf',
    url: '/assets/papers/ch4_eigenvalues_visual.pdf',
    meta: 'Linear Algebra · Chapter 4 · 2 Pages',
    floatingInsight: '从几何不变轴重新理解特征多项式 det(A - λI) = 0',
    starterPrompts: [
      '用几何直觉解释为什么特征向量在变换后方向不变',
      '代数重数和几何重数不一致时会发生什么？',
      '帮我出 3 道结合矩阵对角化的直觉判别题',
      '特征值如何串联微分方程与马尔可夫链？',
    ],
    recentConversation: {
      title: '几何变换直觉卡点复盘',
      timeAgo: '3天前',
      messages: [
        {
          role: 'user',
          text: '为什么剪切矩阵（Shear Matrix）不能对角化？',
        },
        {
          role: 'companion',
          text: '因为剪切矩阵虽然代数重数为 2（特征值都是 1），但在几何上只保留了水平一条不变方向，缺少第二个线性无关的特征向量去张成整个二维平面。',
        },
      ],
    },
  },
  {
    id: 'doc-spanish-b1',
    title: 'Spanish B1 Error Analysis: Subjuntivo vs. Indicativo',
    shortLabel: 'B1_Subjunctive_Errors.pdf',
    url: '/assets/papers/b1_subjunctive_errors.pdf',
    meta: 'Español B1 · Error Log · 1 Page',
    floatingInsight: '用马德里咖啡馆场景练习 Creo que 与 No creo que 的反转',
    starterPrompts: [
      '总结 Espero que 与 No creo que 触发虚拟式的共通心理机制',
      '基于这份错题切片设计一段马德里点单对话练习',
      '帮我对比陈述式与虚拟式在词尾元音上的反转规律',
      '给我 5 个最容易用错虚拟式的日常生活例句',
    ],
    recentConversation: {
      title: '确定性反转错题回顾',
      timeAgo: '昨天',
      messages: [
        {
          role: 'user',
          text: '为什么 Creo que 用陈述式，加个 No 就变虚拟式了？',
        },
        {
          role: 'companion',
          text: '“Creo que”表达的是说话者心中认定的既定事实，而“No creo que”打破了确定性，把从句推入了怀疑与未定的心理空间，所以动词必须切换成虚拟式。',
        },
      ],
    },
  },
];

export interface PrototypeTabItem {
  id: string;
  label: string;
  docId?: string;
  closable?: boolean;
}

export const INITIAL_PROTOTYPE_TABS: PrototypeTabItem[] = [
  { id: 'tab-1123', label: '2026-11-23', docId: 'doc-ream', closable: true },
  { id: 'tab-1121', label: '2026-11-21', docId: 'doc-learnspace-draft' },
  { id: 'tab-1120', label: '2026-11-20', docId: 'doc-linalg-ch4' },
  { id: 'tab-thylac-plan', label: 'Thylac 学习计划表', docId: 'doc-spanish-b1' },
  { id: 'tab-lemma-mvp', label: 'Lemma AI 上线 MVP', docId: 'doc-learnspace-draft' },
  { id: 'tab-thylac-arch', label: 'Thylac 架构分析', docId: 'doc-ream' },
  { id: 'tab-brand', label: '11_21 品牌重塑', docId: 'doc-learnspace-draft' },
];

export function resolvePdfForItem(
  item: OnboardingItem,
  subfile?: FolderChildFile
): PdfCatalogDoc {
  if (item.sourceDocId) {
    const matched = PDF_CATALOG.find((d) => d.id === item.sourceDocId);
    if (matched) return matched;
  }
  if (subfile?.id === 'f-la-1' || item.id === 'item-folder-linalg') {
    return PDF_CATALOG[2];
  }
  if (
    subfile?.id === 'f-sp-3' ||
    item.id === 'item-folder-spanish' ||
    item.id === 'item-course-cafe' ||
    item.id === 'item-practice-subjunctive'
  ) {
    return PDF_CATALOG[3];
  }
  if (item.id === 'item-note-abstract' || item.id === 'item-dialogue-leap') {
    return PDF_CATALOG[1];
  }
  return PDF_CATALOG[0];
}
