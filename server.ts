import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface TrajectoryEntryInput {
  id: string;
  concept: string;
  source: 'wandering' | 'canvas' | 'both';
  wanderingCount: number;
  canvasCount: number;
  recentAction: string;
  targetWanderingId?: string;
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/knowledge-delta', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error: '未检测到 GEMINI_API_KEY，请在 Settings > Secrets 中配置后再试。',
      });
      return;
    }

    const {
      trajectory = [],
      agentTone = 'poetic',
      orientation = 'goal',
    } = (req.body || {}) as {
      trajectory?: TrajectoryEntryInput[];
      agentTone?: 'poetic' | 'crisp';
      orientation?: 'goal' | 'explore' | 'reflect';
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
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
      });
    }
  });

  app.post('/api/wandering/companion', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error: '未检测到 GEMINI_API_KEY，请在 Settings > Secrets 中配置后再试。',
      });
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
      agentTone?: 'poetic' | 'crisp';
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
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lemma AI Learn Space server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
