import type http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { Modality, type LiveServerMessage } from '@google/genai';
import { getGeminiClient, MISSING_GEMINI_KEY_MESSAGE } from '../config/env.ts';
import type { AgentTone } from '../types.ts';

interface VoiceLiveClientMessage {
  type: string;
  agentTone?: AgentTone;
  topicTitle?: string;
  documentExcerpt?: string;
  boundExcerpt?: { text: string; docLabel: string; pageNumber: number } | null;
  data?: string;
  text?: string;
}

export function attachVoiceLiveWebSocket(server: http.Server): void {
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
          message: MISSING_GEMINI_KEY_MESSAGE,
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
      let msg: VoiceLiveClientMessage;
      try {
        msg = JSON.parse(rawData.toString()) as VoiceLiveClientMessage;
      } catch {
        return;
      }

      if (msg.type === 'setup' && !liveSession && !isConnecting) {
        isConnecting = true;
        const tone: AgentTone = msg.agentTone === 'crisp' ? 'crisp' : 'poetic';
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
}
