import { Router } from 'express';
import { Type } from '@google/genai';
import { getGeminiClient, MISSING_GEMINI_KEY_MESSAGE } from '../config/env.ts';
import type { AgentTone } from '../types.ts';

export const voiceRouter = Router();

voiceRouter.post('/crystallize', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({ error: MISSING_GEMINI_KEY_MESSAGE });
    return;
  }

  const {
    userTranscript = '',
    assistantTranscript = '',
    topicTitle = '',
    boundExcerpt = '',
    agentTone = 'poetic',
  } = (req.body || {}) as {
    userTranscript?: string;
    assistantTranscript?: string;
    topicTitle?: string;
    boundExcerpt?: string;
    agentTone?: AgentTone;
  };

  const combined = `${userTranscript} ${assistantTranscript}`.trim();
  if (combined.length < 10) {
    res.json({ shouldCrystallize: false });
    return;
  }

  const explicitSave = /记下来|存到桌面|沉淀|保存|卡片|收藏/.test(userTranscript);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `主题上下文：${topicTitle || 'Learn Space 漫游空间'}
${boundExcerpt ? `引用原文：「${boundExcerpt}」\n` : ''}用户刚刚说：「${userTranscript}」
同伴回应：「${assistantTranscript}」
${explicitSave ? '注意：用户明确要求记录或保存到桌面，请务必返回 shouldCrystallize: true。' : ''}
请判断这轮语音交流是否沉淀出了值得放到 Wandering 空间桌面上的「知识碎片卡片」（例如新概念、反直觉洞察、核心结论、值得继续追踪的问题，或用户明确要求记下的内容）。若是纯寒暄（如“你好”“在吗”“嗯好的”）则返回 shouldCrystallize: false。`,
      config: {
        systemInstruction: `你是 Learn Space 的认知碎片提炼器（语气：${
          agentTone === 'poetic' ? '知性温润' : '克制凝练'
        }）。只输出合法 JSON，标题控制在 6~18 个汉字，详情控制在 1 句话（不超过 46 字）。`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            shouldCrystallize: {
              type: Type.BOOLEAN,
              description: '是否值得沉淀到 Wandering 桌面成为碎片卡片',
            },
            title: {
              type: Type.STRING,
              description: '凝练的碎片卡片标题，6~18 个字；不沉淀时为空字符串',
            },
            detail: {
              type: Type.STRING,
              description: '一句话洞察摘要，不超过 46 字；不沉淀时为空字符串',
            },
            color: {
              type: Type.STRING,
              description: '卡片配色倾向：amber、rose、mint 或 cobalt 之一',
            },
          },
          required: ['shouldCrystallize', 'title', 'detail', 'color'],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.json({ shouldCrystallize: false });
      return;
    }
    const parsed = JSON.parse(raw) as {
      shouldCrystallize?: boolean;
      title?: string;
      detail?: string;
      color?: string;
    };
    const allowedColors = ['amber', 'rose', 'mint', 'cobalt'] as const;
    const safeColor = allowedColors.includes(
      parsed.color as (typeof allowedColors)[number]
    )
      ? parsed.color
      : 'amber';

    res.json({
      shouldCrystallize: Boolean(parsed.shouldCrystallize && parsed.title?.trim()),
      title: (parsed.title || '').trim(),
      detail: (parsed.detail || '').trim(),
      color: safeColor,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : '提炼语音碎片失败';
    res.status(500).json({ error: message });
  }
});
