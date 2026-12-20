import { Router } from 'express';
import { Type } from '@google/genai';
import {
  getGeminiClient,
  MISSING_GEMINI_KEY_MESSAGE,
  resolveErrorStatus,
} from '../config/env.ts';
import type { AgentTone, CanvasBridgeNodeInput } from '../types.ts';

export const canvasRouter = Router();

canvasRouter.post('/discover-bridges', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({ error: MISSING_GEMINI_KEY_MESSAGE });
    return;
  }

  const {
    nodes = [],
    existingPairs = [],
    agentTone = 'poetic',
  } = (req.body || {}) as {
    nodes?: CanvasBridgeNodeInput[];
    existingPairs?: [string, string][];
    agentTone?: AgentTone;
  };

  if (!Array.isArray(nodes) || nodes.length < 2) {
    res.status(400).json({ error: '画布上至少需要 2 个节点才能发现跨界联结。' });
    return;
  }

  const pairSet = new Set<string>();
  for (const pair of existingPairs) {
    if (Array.isArray(pair) && pair.length === 2) {
      pairSet.add(`${pair[0]}::${pair[1]}`);
      pairSet.add(`${pair[1]}::${pair[0]}`);
    }
  }

  const validNodeIds = new Set(nodes.map((n) => n.id));
  const toneGuide =
    agentTone === 'poetic'
      ? '洞察语言兼具思想穿透力与意象美感，像哲学性的跨界点拨。'
      : '洞察语言简练精准、直指概念底层结构同构或矛盾张力。';

  const promptText = `以下是用户（Ceaser）当前在 Learn Space Canvas 画布上的知识节点：
${JSON.stringify(
  nodes.map((n) => ({
    id: n.id,
    title: n.title,
    summary: n.summary,
    domain: n.domain,
    origin: n.origin,
    excerpt: n.excerpt || '',
  })),
  null,
  2
)}

以下节点对之间已经存在连线或建议连线（严禁重复推荐）：
${JSON.stringify(existingPairs)}

请从中发现 2~3 对尚未连线、但存在深层认知共振的节点组合（优先连接不同 domain 之间，或连接新近从 Wandering 汇入的 pdf-annotation / voice-fragment / agent-crystallize 节点与其他领域节点）：
1. sourceId 与 targetId 必须严格来自上面给定节点的 id，不能相同，且不能重复已存在的连线。
2. bridgeKind 只能是 cross-domain（跨界共振）、evolution（时间演进）或 tension（认知张力）。
3. label 为 3~6 个字的精炼桥接词（例如“提取悖论”“结构同构”“无感锚点”）。
4. rationale 用 1~2 句话说明为什么这两个节点在思维底层相通或形成互补张力。
5. followUpQuestion 给出一句可以直接带回 Wandering 模式继续探索的追问。`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptText,
      config: {
        systemInstruction: `你是 Learn Space Canvas 的跨界联结发现官（Serendipity Weaver）。${toneGuide} 所有字段均使用自然流畅的简体中文。`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bridges: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sourceId: { type: Type.STRING },
                  targetId: { type: Type.STRING },
                  bridgeKind: { type: Type.STRING },
                  label: { type: Type.STRING },
                  rationale: { type: Type.STRING },
                  followUpQuestion: { type: Type.STRING },
                },
                required: [
                  'sourceId',
                  'targetId',
                  'bridgeKind',
                  'label',
                  'rationale',
                  'followUpQuestion',
                ],
              },
            },
          },
          required: ['bridges'],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: '模型返回为空，请稍后重试。' });
      return;
    }

    const parsed = JSON.parse(raw) as {
      bridges?: {
        sourceId: string;
        targetId: string;
        bridgeKind: string;
        label: string;
        rationale: string;
        followUpQuestion: string;
      }[];
    };

    const allowedKinds = ['cross-domain', 'evolution', 'tension'] as const;
    const filtered: {
      sourceId: string;
      targetId: string;
      bridgeKind: 'cross-domain' | 'evolution' | 'tension';
      label: string;
      rationale: string;
      followUpQuestion: string;
    }[] = [];

    for (const b of parsed.bridges || []) {
      if (!validNodeIds.has(b.sourceId) || !validNodeIds.has(b.targetId)) continue;
      if (b.sourceId === b.targetId) continue;
      const key = `${b.sourceId}::${b.targetId}`;
      if (pairSet.has(key)) continue;
      pairSet.add(key);
      pairSet.add(`${b.targetId}::${b.sourceId}`);
      const safeKind = allowedKinds.includes(
        b.bridgeKind as (typeof allowedKinds)[number]
      )
        ? (b.bridgeKind as 'cross-domain' | 'evolution' | 'tension')
        : 'cross-domain';
      filtered.push({
        sourceId: b.sourceId,
        targetId: b.targetId,
        bridgeKind: safeKind,
        label: (b.label || '跨界共鸣').trim().slice(0, 12),
        rationale: (b.rationale || '').trim(),
        followUpQuestion: (b.followUpQuestion || '').trim(),
      });
    }

    res.json({ bridges: filtered });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : '发现跨界连线失败，请稍后重试';
    res.status(resolveErrorStatus(err)).json({ error: message });
  }
});
