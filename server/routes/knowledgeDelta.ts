import { Router } from 'express';
import { Type } from '@google/genai';
import {
  getGeminiClient,
  MISSING_GEMINI_KEY_MESSAGE,
  resolveErrorStatus,
} from '../config/env.ts';
import type { AgentTone, GridOrientation, TrajectoryEntryInput } from '../types.ts';

export const knowledgeDeltaRouter = Router();

knowledgeDeltaRouter.post('/', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({ error: MISSING_GEMINI_KEY_MESSAGE });
    return;
  }

  const {
    trajectory = [],
    agentTone = 'poetic',
    orientation = 'goal',
  } = (req.body || {}) as {
    trajectory?: TrajectoryEntryInput[];
    agentTone?: AgentTone;
    orientation?: GridOrientation;
  };

  if (!Array.isArray(trajectory) || trajectory.length === 0) {
    res.status(400).json({ error: '缺少认知轨迹交互数据。' });
    return;
  }

  const sortedTrajectory = [...trajectory]
    .sort(
      (a, b) =>
        b.wanderingCount + b.canvasCount - (a.wanderingCount + a.canvasCount)
    )
    .slice(0, 8);

  const toneGuide =
    agentTone === 'poetic'
      ? '语气知性、有洞察感与温度（类似思想随笔），但不要浮夸或堆砌空洞形容词。'
      : '语气简练、客观、结构清晰，直指本周认知重点与下一步行动。';

  const orientationHint =
    orientation === 'goal'
      ? '当前用户在 Grid 中处于 Goal-oriented（目标推进）视角，重点点出支撑目标的关键概念增量。'
      : orientation === 'explore'
        ? '当前用户在 Grid 中处于 Exploration-oriented（好奇探索）视角，重点点出跨界联结与新激发的好奇点。'
        : '当前用户在 Grid 中处于 Reflection-oriented（反思回顾）视角，重点点出认知视角的前后变化。';

  const promptText = `以下是用户（Ceaser）本周在 Learn Space 的 Wandering Mode 与 Canvas View 中真实交互的认知轨迹记录（按互动频次排列）：

${JSON.stringify(sortedTrajectory, null, 2)}

请基于这些交互数据，提炼用户的「本周知识增量（Weekly Knowledge Delta）」：
1. 选出交互最密集、认知推进最明显的 Top 3 核心概念（必须严格引用给定数据中的 targetWanderingId 之一，不能编造不存在的 id）。
2. 用简明中文总结：用户本周在这 3 个概念上具体发生了什么认知增量或联结。
3. 给出 1 个简洁的整体标题（10~18字）、1~2 句总括（约 45~80 字），以及 1 条值得延续到 Wandering 的下一步思考火花。`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptText,
      config: {
        systemInstruction: `你是 Lemma AI Learn Space 的认知总结助手。${toneGuide} ${orientationHint} 严禁虚构分数或百分比评分。所有字段请使用自然流畅的简体中文。`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: {
              type: Type.STRING,
              description: '本周知识增量核心标题，10到18个汉字',
            },
            synthesis: {
              type: Type.STRING,
              description: '1到2句话总结本周 Wandering 与 Canvas 的交互是如何汇流产生认知增量的',
            },
            topConcepts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: {
                    type: Type.STRING,
                    description: '核心概念名称',
                  },
                  sourceTag: {
                    type: Type.STRING,
                    description: '交互来源说明，例如 "Wandering 9次 · Canvas 4次"',
                  },
                  deltaInsight: {
                    type: Type.STRING,
                    description: '一句话说明该概念本周新增了什么理解或跨域联结',
                  },
                  targetWanderingId: {
                    type: Type.STRING,
                    description: '对应的 Wandering item id，必须来自输入数据',
                  },
                },
                required: ['name', 'sourceTag', 'deltaInsight', 'targetWanderingId'],
              },
            },
            nextSpark: {
              type: Type.STRING,
              description: '一句值得带入下一次 Wandering 的延伸追问',
            },
          },
          required: ['headline', 'synthesis', 'topConcepts', 'nextSpark'],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: '模型返回为空，请稍后重试。' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json({ delta: parsed });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : '调用 Gemini 生成本周知识增量失败';
    res.status(resolveErrorStatus(err)).json({ error: message });
  }
});
