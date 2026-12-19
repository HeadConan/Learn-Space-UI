import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  Type,
  type LiveServerMessage,
} from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolvePort(): number {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } else if (arg === '--port' && i + 1 < args.length) {
      const parsed = Number(args[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  const envPort = Number(process.env.PORT);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}

const PORT = resolvePort();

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

  app.post('/api/agent/converse', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error: '未检测到 GEMINI_API_KEY，请在 Settings > Secrets 中配置后再试。',
      });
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
      activeView?: 'wandering' | 'grid' | 'canvas';
      userPrompt?: string;
      personaMode?: 'rym-default' | 'rym-critique' | 'rym-socratic';
      agentTone?: 'poetic' | 'crisp';
      selectedExcerpt?: string;
      documentExcerpt?: string;
      topicTitle?: string;
      attachedContexts?: {
        id: string;
        targetId: string;
        sourceView: 'wandering' | 'grid' | 'canvas' | 'pdf';
        title: string;
        subtitle: string;
        snippet?: string;
      }[];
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

      const allowedViews = ['wandering', 'grid', 'canvas', 'pdf'] as const;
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
          ? (c.sourceView as 'wandering' | 'grid' | 'canvas' | 'pdf')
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
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
      });
    }
  });

  app.post('/api/voice/crystallize', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error: '未检测到 GEMINI_API_KEY，请在 Settings > Secrets 中配置后再试。',
      });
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
      agentTone?: 'poetic' | 'crisp';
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

  app.post('/api/canvas/discover-bridges', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error: '未检测到 GEMINI_API_KEY，请在 Settings > Secrets 中配置后再试。',
      });
      return;
    }

    const {
      nodes = [],
      existingPairs = [],
      agentTone = 'poetic',
    } = (req.body || {}) as {
      nodes?: {
        id: string;
        title: string;
        summary: string;
        domain: string;
        origin: string;
        excerpt?: string;
      }[];
      existingPairs?: [string, string][];
      agentTone?: 'poetic' | 'crisp';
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
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
      });
    }
  });

  type ViteHandler = (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => void;

  let cachedViteHandler: ViteHandler | null = null;
  let viteInitError: unknown = null;

  const viteReady: Promise<ViteHandler | null> =
    process.env.NODE_ENV !== 'production'
      ? import('vite')
          .then(({ createServer: createViteServer }) =>
            createViteServer({
              server: { middlewareMode: true },
              appType: 'spa',
            })
          )
          .then((vite) => {
            cachedViteHandler = vite.middlewares as ViteHandler;
            return cachedViteHandler;
          })
          .catch((err) => {
            viteInitError = err;
            console.error('Failed to initialize Vite dev middleware:', err);
            return null;
          })
      : Promise.resolve(null);

  if (process.env.NODE_ENV !== 'production') {
    app.use(async (req, res, next) => {
      if (cachedViteHandler) {
        cachedViteHandler(req, res, next);
        return;
      }
      const handler = await viteReady;
      if (viteInitError) {
        next(viteInitError);
        return;
      }
      if (handler) {
        handler(req, res, next);
        return;
      }
      next();
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    if (request.url?.startsWith('/api/voice/live')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (clientWs: WebSocket) => {
    const ai = getGeminiClient();
    if (!ai) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          message: '未检测到 GEMINI_API_KEY，请在 Settings > Secrets 中配置后再试。',
        })
      );
      clientWs.close();
      return;
    }

    let liveSession: Awaited<ReturnType<typeof ai.live.connect>> | null = null;
    let isConnecting = false;
    let isClosed = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on('message', async (rawData) => {
      if (isClosed) return;
      let msg: {
        type: string;
        agentTone?: 'poetic' | 'crisp';
        topicTitle?: string;
        documentExcerpt?: string;
        boundExcerpt?: { text: string; docLabel: string; pageNumber: number } | null;
        data?: string;
        text?: string;
      };
      try {
        msg = JSON.parse(rawData.toString());
      } catch {
        return;
      }

      if (msg.type === 'setup' && !liveSession && !isConnecting) {
        isConnecting = true;
        const tone = msg.agentTone === 'crisp' ? 'crisp' : 'poetic';
        const voiceName = tone === 'poetic' ? 'Zephyr' : 'Kore';
        const toneInstruction =
          tone === 'poetic'
            ? '你的说话语气温润、有哲思与陪伴感，像坐在书桌对面的研究同伴，表达精炼自然。'
            : '你的说话语气简练、清晰、直击问题核心，避免冗长客套。';

        const docSection = msg.documentExcerpt
          ? `\n用户当前正在阅读的文献《${msg.topicTitle || '学习文档'}》原文节选：\n${msg.documentExcerpt.slice(
              0,
              2200
            )}`
          : msg.topicTitle
            ? `\n用户当前所处的学习主题：${msg.topicTitle}`
            : '';

        const excerptSection = msg.boundExcerpt
          ? `\n用户刚刚划选并附带的文献片段（出自《${msg.boundExcerpt.docLabel}》第 ${msg.boundExcerpt.pageNumber} 页）：「${msg.boundExcerpt.text}」`
          : '';

        try {
          liveSession = await ai.live.connect({
            model: 'gemini-3.8-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction: `你是 Lemma AI Learn Space 的语音智识同伴。${toneInstruction} 请使用自然口语化的简体中文回答（若用户用西语或英语练习则自然切换或双语带读），每次口头回应尽量控制在 2~4 句、节奏适合倾听。${docSection}${excerptSection}`,
            },
            callbacks: {
              onopen: () => {
                safeSend({ type: 'ready' });
              },
              onmessage: (message: LiveServerMessage) => {
                if (message.setupComplete) {
                  safeSend({ type: 'ready' });
                }
                const sc = message.serverContent;
                if (!sc) return;

                if (sc.interimInputTranscription?.text) {
                  safeSend({
                    type: 'inputTranscript',
                    text: sc.interimInputTranscription.text,
                    interim: true,
                  });
                }
                if (sc.inputTranscription?.text) {
                  safeSend({
                    type: 'inputTranscript',
                    text: sc.inputTranscription.text,
                    interim: false,
                  });
                }
                if (sc.outputTranscription?.text) {
                  safeSend({
                    type: 'outputTranscript',
                    text: sc.outputTranscription.text,
                  });
                }
                for (const part of sc.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    safeSend({
                      type: 'audio',
                      data: part.inlineData.data,
                    });
                  }
                }
                if (sc.interrupted) {
                  safeSend({ type: 'interrupted' });
                }
                if (sc.turnComplete) {
                  safeSend({ type: 'turnComplete' });
                }
              },
              onerror: (err: unknown) => {
                safeSend({
                  type: 'error',
                  message:
                    err instanceof Error
                      ? err.message
                      : '实时语音连接发生错误，请稍后重试。',
                });
              },
              onclose: () => {
                if (!isClosed) {
                  safeSend({ type: 'closed' });
                }
              },
            },
          });
        } catch (err: unknown) {
          safeSend({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : '无法建立 Gemini Live 实时语音会话',
          });
        } finally {
          isConnecting = false;
        }
        return;
      }

      if (!liveSession) return;

      if (msg.type === 'audio' && msg.data) {
        liveSession.sendRealtimeInput({
          audio: {
            data: msg.data,
            mimeType: 'audio/pcm;rate=16000',
          },
        });
      } else if (msg.type === 'audioStreamEnd') {
        liveSession.sendRealtimeInput({ audioStreamEnd: true });
      } else if (msg.type === 'context' && msg.text) {
        liveSession.sendRealtimeInput({ text: msg.text });
      } else if (msg.type === 'close') {
        isClosed = true;
        try {
          liveSession.close();
        } catch {
          // ignore
        }
        liveSession = null;
      }
    });

    clientWs.on('close', () => {
      isClosed = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore
        }
        liveSession = null;
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Lemma AI Learn Space server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
