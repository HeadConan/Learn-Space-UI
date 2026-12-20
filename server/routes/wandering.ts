import { Router } from 'express';
import { Type } from '@google/genai';
import {
  getGeminiClient,
  MISSING_GEMINI_KEY_MESSAGE,
  resolveErrorStatus,
} from '../config/env.ts';
import type { AgentTone } from '../types.ts';

export const wanderingRouter = Router();

wanderingRouter.post('/companion', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({ error: MISSING_GEMINI_KEY_MESSAGE });
    return;
  }

  const {
    topicTitle = '',
    topicContext = '',
    actionMode = 'dialogue',
    selectedExcerpt = '',
    documentExcerpt = '',
    referencedDocs = [],
    userPrompt = '',
    recentMessages = [],
    agentTone = 'poetic',
  } = (req.body || {}) as {
    topicTitle?: string;
    topicContext?: string;
    actionMode?: 'margin-spark' | 'dialogue' | 'practice-eval' | 'branch-explore';
    selectedExcerpt?: string;
    documentExcerpt?: string;
    referencedDocs?: string[];
    userPrompt?: string;
    recentMessages?: { role: string; text: string }[];
    agentTone?: AgentTone;
  };

  if (!userPrompt.trim() && !selectedExcerpt.trim()) {
    res.status(400).json({ error: '请提供思考内容或划选段落。' });
    return;
  }

  const toneGuide =
    agentTone === 'poetic'
      ? '语气温润、富有哲学直觉与启发感，像一位坐在咖啡馆对面的智识同伴。'
      : '语气简练清晰、直击核心假设与概念边界，避免冗余客套。';

  const docContextBlock = documentExcerpt
    ? `\n当前左侧 PDF 原文节选：\n${documentExcerpt.slice(0, 2400)}`
    : '';
  const refDocsBlock =
    Array.isArray(referencedDocs) && referencedDocs.length > 0
      ? `\n用户通过 ^@ 额外关联的文献：${referencedDocs.join('、')}`
      : '';

  const modePrompt =
    actionMode === 'margin-spark'
      ? `用户正在沉浸阅读《${topicTitle}》，划选了原文片段：\n「${selectedExcerpt}」${docContextBlock}\n用户的意图/提问：${userPrompt}\n请以「页边批注火花」的紧凑篇幅（60~120字）回应：点破隐含前提或给出反直觉视角，并提炼一个适合收入思想画布的短标题。`
      : actionMode === 'practice-eval'
        ? `用户正在《${topicTitle}》的练习实验室作答。\n题目与语境：${selectedExcerpt}\n用户的作答：${userPrompt}\n请给出有温度、直指语言/概念直觉的语义反馈（60~120字），不打冷冰冰的分数，而是指出哪里自然、哪里还可以更精准，并给出一句改进示例。`
        : actionMode === 'branch-explore'
          ? `用户从《${topicTitle}》当前线索产生联想，决定分支探索：「${userPrompt}」。${docContextBlock}${refDocsBlock}\n请作为智识同伴开启这段跨界漫游（80~140字），帮用户看到它与原主题的深层联系。`
          : `用户正在《${topicTitle}》的 Global Agent 工作台对话。\n上下文：${topicContext}${
              selectedExcerpt ? `\n用户引用/划选片段：「${selectedExcerpt}」` : ''
            }${docContextBlock}${refDocsBlock}\n近期对话：${JSON.stringify(
              recentMessages.slice(-4)
            )}\n用户刚刚说：${userPrompt}\n请基于当前阅读文献给出扎实、有洞察的回应（90~200字）：若涉及方法对比、阅读路线或后续研究，给出条理清晰的要点，并在合适时顺带一个值得继续深挖的问题。`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: modePrompt,
      config: {
        systemInstruction: `你是 Lemma AI Learn Space 的 Intellectual Companion（智识同伴）。${toneGuide} 请使用自然流畅的简体中文（西语学习场景可自然夹带西语例句）。`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: '智识同伴的核心回应正文',
            },
            externalizeTitle: {
              type: Type.STRING,
              description: '可一键收入思想画布的凝练短标题（6到14个字）',
            },
            suggestedBranchTitle: {
              type: Type.STRING,
              description: '可选：建议分叉出去的开放探索主题短名，无需时为空字符串',
            },
            suggestedBranchQuestion: {
              type: Type.STRING,
              description: '可选：该探索分支的起始追问，无需时为空字符串',
            },
            practiceTip: {
              type: Type.STRING,
              description: '练习模式下的精炼提示或示范表达，非练习模式可为空字符串',
            },
          },
          required: [
            'reply',
            'externalizeTitle',
            'suggestedBranchTitle',
            'suggestedBranchQuestion',
            'practiceTip',
          ],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: '同伴模型返回为空，请重试。' });
      return;
    }
    res.json({ companion: JSON.parse(raw) });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : '智识同伴服务暂时不可用';
    res.status(resolveErrorStatus(err)).json({ error: message });
  }
});
