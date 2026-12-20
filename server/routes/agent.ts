import { Router } from 'express';
import { Type } from '@google/genai';
import {
  getGeminiClient,
  MISSING_GEMINI_KEY_MESSAGE,
  resolveErrorStatus,
} from '../config/env.ts';
import type {
  AgentPersonaMode,
  AgentTone,
  AttachedContextInput,
  WorkspaceView,
} from '../types.ts';

export const agentRouter = Router();

agentRouter.post('/converse', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({ error: MISSING_GEMINI_KEY_MESSAGE });
    return;
  }

  const {
    activeView = 'wandering',
    userPrompt = '',
    personaMode = 'rym-default',
    agentTone = 'poetic',
    selectedExcerpt = '',
    documentExcerpt = '',
    topicTitle = '',
    attachedContexts = [],
    spaceOverview = '',
    recentMessages = [],
  } = (req.body || {}) as {
    activeView?: WorkspaceView;
    userPrompt?: string;
    personaMode?: AgentPersonaMode;
    agentTone?: AgentTone;
    selectedExcerpt?: string;
    documentExcerpt?: string;
    topicTitle?: string;
    attachedContexts?: AttachedContextInput[];
    spaceOverview?: string;
    recentMessages?: { role: 'user' | 'companion'; text: string }[];
  };

  if (!userPrompt.trim() && !selectedExcerpt.trim()) {
    res.status(400).json({ error: '请输入思考内容或附带上下文片段。' });
    return;
  }

  const toneGuide =
    agentTone === 'poetic'
      ? '语气温润知性、富有思想洞察与人文温度，像杂志思想专栏般克制而有余韵。'
      : '语气简练清晰、结构分明，直击问题本质与行动线索。';

  const personaGuide =
    personaMode === 'rym-critique'
      ? '当前启用「批判审视」视角：重点挑出隐含前提、概念漏洞、反例或可证伪边界。'
      : personaMode === 'rym-socratic'
        ? '当前启用「苏格拉底」视角：不急于包办全部答案，先点亮关键矛盾并抛出 1~2 个引导追问。'
        : '当前启用「Rym 研究同伴」视角：兼顾结构梳理、跨领域联想与可落地的下一步建议。';

  const viewLabel =
    activeView === 'grid'
      ? 'Grid 空间概览与多格式文件库'
      : activeView === 'canvas'
        ? 'Canvas 认知轨迹与跨界连线画布'
        : activeView === 'notes'
          ? 'Notes 笔记整理与知识沉淀库'
          : activeView === 'agent'
            ? 'Global Agent 独立对话主页'
            : 'Wandering 沉浸桌面与文献阅读空间';

  const contextsBlock =
    Array.isArray(attachedContexts) && attachedContexts.length > 0
      ? `\n用户本轮挂载的跨视图参考上下文：\n${JSON.stringify(
          attachedContexts.map((c, idx) => ({
            index: idx + 1,
            refId: c.targetId,
            sourceView: c.sourceView,
            title: c.title,
            subtitle: c.subtitle,
            snippet: c.snippet || '',
          })),
          null,
          2
        )}`
      : '';

  const docBlock = documentExcerpt
    ? `\n当前激活文献《${topicTitle || '正在阅读的文档'}》正文节选：\n${documentExcerpt.slice(
        0,
        2400
      )}`
    : '';

  const excerptBlock = selectedExcerpt
    ? `\n用户特别划选/引用的原文片段：「${selectedExcerpt}」`
    : '';

  const overviewBlock = spaceOverview
    ? `\n整个 Learn Space 的近期内容脉络：\n${spaceOverview.slice(0, 1200)}`
    : '';

  const promptText = `用户当前正处于「${viewLabel}」。
${personaGuide}
${contextsBlock}${excerptBlock}${docBlock}${overviewBlock}

近期对话历史：
${JSON.stringify(recentMessages.slice(-6))}

用户最新提问/指令：
${userPrompt.trim() || '请结合我附带的上下文，给我一份有洞察的梳理。'}

请输出结构化 JSON 回应：
1. reply：用编辑部思想笔记的排版风格回答（100~260字，可自然分段或用简明项目符号；若引用了上方 attachedContexts 中的条目，请在句中自然标注 [1]、[2] 等索引号）。
2. citations：列出你在 reply 中实际引用的上下文溯源（refId 必须严格来自上方 attachedContexts 的 refId；若用户划选了 selectedExcerpt 且没有对应 attachedContexts，可用 refId: "pdf-selection"）。没有引用时返回空数组。
3. crystallizeSuggestion：为这轮探讨提炼一条「可一键沉淀到 Wandering 桌面或 Canvas 节点」的认知结晶（title 6~16字，summary 1句不超过42字，domain 选数学与视觉/语言与文学/AI 与人机交互/元认知反思之一，color 选 amber/rose/mint/cobalt 之一）。
4. followUpPrompts：给出 2 个简短具体的后续追问建议（每条 10~22 字）。`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptText,
      config: {
        systemInstruction: `你是 Lemma AI Learn Space 的 Global Agent（研究同伴 Rym）。${toneGuide} 请使用自然流畅的简体中文（西语或英文术语可自然夹带），绝不编造不存在的引用 id 或假分数。`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            citations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  index: { type: Type.INTEGER },
                  refId: { type: Type.STRING },
                  label: { type: Type.STRING },
                  sourceView: { type: Type.STRING },
                  snippet: { type: Type.STRING },
                },
                required: ['index', 'refId', 'label', 'sourceView', 'snippet'],
              },
            },
            crystallizeSuggestion: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                domain: { type: Type.STRING },
                color: { type: Type.STRING },
                actionHint: { type: Type.STRING },
              },
              required: ['title', 'summary', 'domain', 'color', 'actionHint'],
            },
            followUpPrompts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'reply',
            'citations',
            'crystallizeSuggestion',
            'followUpPrompts',
          ],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: 'Global Agent 返回为空，请稍后重试。' });
      return;
    }

    const parsed = JSON.parse(raw) as {
      reply?: string;
      citations?: {
        index: number;
        refId: string;
        label: string;
        sourceView: string;
        snippet: string;
      }[];
      crystallizeSuggestion?: {
        title?: string;
        summary?: string;
        domain?: string;
        color?: string;
        actionHint?: string;
      };
      followUpPrompts?: string[];
    };

    const allowedViews = ['wandering', 'grid', 'canvas', 'pdf', 'notes'] as const;
    const allowedDomains = [
      '数学与视觉',
      '语言与文学',
      'AI 与人机交互',
      '元认知反思',
    ] as const;
    const allowedColors = ['amber', 'rose', 'mint', 'cobalt'] as const;

    const safeCitations = (parsed.citations || []).slice(0, 4).map((c, idx) => ({
      index: typeof c.index === 'number' ? c.index : idx + 1,
      refId: c.refId || `ctx-${idx + 1}`,
      label: (c.label || '引用上下文').slice(0, 36),
      sourceView: allowedViews.includes(
        c.sourceView as (typeof allowedViews)[number]
      )
        ? (c.sourceView as 'wandering' | 'grid' | 'canvas' | 'pdf' | 'notes')
        : 'wandering',
      snippet: (c.snippet || '').slice(0, 120),
    }));

    const rawSugg = parsed.crystallizeSuggestion || {};
    const safeSuggestion = {
      title: (rawSugg.title || '新思考结晶').trim().slice(0, 26),
      summary: (rawSugg.summary || '').trim().slice(0, 72),
      domain: allowedDomains.includes(
        rawSugg.domain as (typeof allowedDomains)[number]
      )
        ? (rawSugg.domain as (typeof allowedDomains)[number])
        : '元认知反思',
      color: allowedColors.includes(
        rawSugg.color as (typeof allowedColors)[number]
      )
        ? (rawSugg.color as (typeof allowedColors)[number])
        : 'amber',
      actionHint: (rawSugg.actionHint || '可投入桌面或画布').slice(0, 28),
    };

    res.json({
      reply: (parsed.reply || '').trim(),
      citations: safeCitations,
      crystallizeSuggestion: safeSuggestion,
      followUpPrompts: (parsed.followUpPrompts || []).slice(0, 2),
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Global Agent 服务暂时不可用';
    res.status(resolveErrorStatus(err)).json({ error: message });
  }
});
