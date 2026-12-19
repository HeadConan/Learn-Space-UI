import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Download, Laptop, X } from 'lucide-react';

export type DownloadPlatformId = 'mac-arm64' | 'mac-x64' | 'win-x64';

export interface DownloadPlatformOption {
  id: DownloadPlatformId;
  osLabel: string;
  buttonLabel: string;
  title: string;
  archLabel: string;
  fileName: string;
  fileSize: string;
  requirement: string;
  steps: string[];
}

export const DOWNLOAD_PLATFORMS: DownloadPlatformOption[] = [
  {
    id: 'mac-arm64',
    osLabel: 'macOS',
    buttonLabel: '下载 Apple 芯片版',
    title: 'macOS（Apple 芯片版）',
    archLabel: 'ARM64 · M1 / M2 / M3 / M4',
    fileName: 'Lemma-AI-Desktop-arm64.dmg',
    fileSize: '124 MB',
    requirement: 'macOS 13.0 及以上',
    steps: [
      '打开下载完成的 Lemma-AI-Desktop-arm64.dmg 磁盘镜像。',
      '将 Lemma AI 图标拖入 Applications（应用程序）文件夹。',
      '启动后登录账号，即可直接授权本地学习资料夹并连接工作台。',
    ],
  },
  {
    id: 'mac-x64',
    osLabel: 'macOS',
    buttonLabel: '下载 Intel 芯片版',
    title: 'macOS（Intel 芯片版）',
    archLabel: 'x64 · Intel 处理器',
    fileName: 'Lemma-AI-Desktop-x64.dmg',
    fileSize: '132 MB',
    requirement: 'macOS 12.0 及以上',
    steps: [
      '打开下载完成的 Lemma-AI-Desktop-x64.dmg 安装镜像。',
      '将 Lemma AI 拖入 Applications（应用程序）文件夹完成拷贝。',
      '首次打开如遇系统提示，在「系统设置 → 隐私与安全性」中点击「仍要打开」。',
    ],
  },
  {
    id: 'win-x64',
    osLabel: 'Windows',
    buttonLabel: '下载 Windows 版',
    title: 'Windows 安装版',
    archLabel: 'x64 · Windows 10 / 11',
    fileName: 'Lemma-AI-Desktop-Setup.exe',
    fileSize: '118 MB',
    requirement: 'Windows 10 (64-bit) 及以上',
    steps: [
      '双击运行 Lemma-AI-Desktop-Setup.exe 安装向导。',
      '按提示完成安装后，Lemma AI 将出现在系统托盘与开始菜单。',
      '登录账号后新建任务，即可选择在此电脑本地目录或云主机上运行。',
    ],
  },
];

interface DownloadInstallModalProps {
  platform: DownloadPlatformOption | null;
  onSelectPlatform: (id: DownloadPlatformId) => void;
  onClose: () => void;
  onOpenWebApp: () => void;
}

export const DownloadInstallModal: React.FC<DownloadInstallModalProps> = ({
  platform,
  onSelectPlatform,
  onClose,
  onOpenWebApp,
}) => {
  const [prepProgress, setPrepProgress] = useState(0);

  useEffect(() => {
    if (!platform) return;
    setPrepProgress(18);
    const t1 = window.setTimeout(() => setPrepProgress(64), 260);
    const t2 = window.setTimeout(() => setPrepProgress(100), 680);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [platform?.id]);

  useEffect(() => {
    if (!platform) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [platform, onClose]);

  const ready = prepProgress >= 100;

  return (
    <AnimatePresence>
      {platform && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/72 backdrop-blur-[6px] flex items-center justify-center px-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${platform.title} 安装引导`}
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] rounded-[24px] bg-[#121215] border border-white/[0.1] shadow-[0_32px_80px_-14px_rgba(0,0,0,0.85)] overflow-hidden text-[#F5F5F7]"
          >
            {/* Header */}
            <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-4 border-b border-white/[0.07]">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-[#B4CBE2] shrink-0">
                  {ready ? (
                    <Check className="w-4 h-4 text-emerald-300" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[16px] font-semibold tracking-tight text-white truncate">
                    {platform.title}
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-white/48 tabular-nums">
                    {platform.archLabel} · {platform.fileSize}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="关闭弹窗"
                onClick={onClose}
                className="p-1.5 -mr-1 rounded-full text-white/45 hover:text-white hover:bg-white/[0.08] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-5">
              {/* Simulated Package Prep Bar */}
              <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] p-4">
                <div className="flex items-center justify-between gap-3 text-[12.5px]">
                  <span className="font-mono text-white/85 truncate">
                    {platform.fileName}
                  </span>
                  <span className="text-white/48 tabular-nums shrink-0">
                    {ready ? '已就绪' : `${prepProgress}%`}
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#B4CBE2] transition-all duration-300 ease-out"
                    style={{ width: `${prepProgress}%` }}
                  />
                </div>
                <p className="mt-2.5 text-[12px] text-white/42 leading-relaxed">
                  当前为网页预览原型演示，未分发真实本地安装包。您可以参考下方步骤或直接进入网页版体验完整功能（{platform.requirement}）。
                </p>
              </div>

              {/* 3-Step Install Guide */}
              <div>
                <div className="text-[12.5px] font-medium text-white/65 mb-3">
                  安装步骤
                </div>
                <ol className="space-y-2.5">
                  {platform.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-[13px] leading-relaxed text-white/75">
                      <span className="font-mono text-[11.5px] tabular-nums text-white/45 pt-0.5 shrink-0">
                        0{idx + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Switch platform */}
              <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-white/[0.07]">
                <span className="inline-flex items-center gap-1.5 text-[12px] text-white/40 mr-1">
                  <Laptop className="w-3.5 h-3.5" />
                  切换版本
                </span>
                {DOWNLOAD_PLATFORMS.map((opt) => {
                  const active = opt.id === platform.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectPlatform(opt.id)}
                      className={`px-2.5 py-1 rounded-full text-[12px] transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white/[0.12] text-white font-medium'
                          : 'text-white/48 hover:text-white/85 hover:bg-white/[0.05]'
                      }`}
                    >
                      {opt.id === 'mac-arm64'
                        ? 'Apple 芯片'
                        : opt.id === 'mac-x64'
                          ? 'Intel 芯片'
                          : 'Windows'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-white/[0.02] border-t border-white/[0.07] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full text-[13px] font-medium text-white/65 hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap"
              >
                关闭
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWebApp();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium bg-[#ECECEE] text-[#0B0B0D] hover:bg-white transition-colors whitespace-nowrap"
              >
                <span>打开网页版立即体验</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
