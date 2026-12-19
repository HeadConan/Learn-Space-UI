import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronRight,
  Cloud,
  Download,
  Folder,
  Monitor,
} from 'lucide-react';
import { DesktopBlueprintIllustration } from './DesktopBlueprintIllustration';
import {
  DOWNLOAD_PLATFORMS,
  DownloadInstallModal,
  type DownloadPlatformId,
  type DownloadPlatformOption,
} from './DownloadInstallModal';

interface DesktopDownloadPageProps {
  onNavigate: (path: string) => void;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-chip',
    question: 'Mac 如何选择 Apple 芯片版或 Intel 芯片版？',
    answer:
      '打开屏幕左上角的苹果菜单，选择「关于本机」。如果「芯片」一栏显示 Apple M 系列，请下载 Apple 芯片版；如果「处理器」一栏显示 Intel，请下载 Intel 芯片版。',
  },
  {
    id: 'faq-mac-install',
    question: 'Mac 上如何安装？',
    answer:
      '下载完成后双击打开 .dmg 安装包，将 Lemma AI 图标拖入 Applications（应用程序）文件夹即可。首次打开时若系统弹窗提醒，可在「系统设置 → 隐私与安全性」中选择仍要打开。',
  },
  {
    id: 'faq-win-install',
    question: 'Windows 上如何安装？',
    answer:
      '运行下载的 .exe 安装程序，按向导提示完成即可。安装完毕后可通过系统托盘图标或开始菜单随时唤起工作台，并选择需要授权的本地学习目录。',
  },
  {
    id: 'faq-sleep',
    question: '合上电脑后，任务还会继续吗？',
    answer:
      '在「此电脑」上运行的本地任务会随系统休眠暂停，重新唤醒后自动恢复；如果希望合上盖子后任务继续执行，可以在新建任务时切换到云主机运行。',
  },
];

const FEATURE_ITEMS = [
  {
    id: 'feat-local',
    Icon: Folder,
    title: '直接处理此电脑上的文件',
    description: '在项目源文件夹里读写资料、分析数据。成果就保存在此电脑上。',
  },
  {
    id: 'feat-desktop',
    Icon: Monitor,
    title: '融入你的桌面',
    description:
      '从菜单栏或系统托盘唤起工作台，在访达或文件资源管理器中定位成果，或把文件直接拖到其他应用。',
  },
  {
    id: 'feat-host',
    Icon: Cloud,
    title: '按任务选择主机',
    description:
      '在此电脑与云主机之间选择。需要关电脑后继续运行的任务，可以交给云主机。',
  },
];

export const DesktopDownloadPage: React.FC<DesktopDownloadPageProps> = ({
  onNavigate,
}) => {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);
  const [selectedPlatformId, setSelectedPlatformId] =
    useState<DownloadPlatformId | null>(null);

  const recommendedId = useMemo<DownloadPlatformId>(() => {
    if (typeof navigator === 'undefined') return 'mac-arm64';
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('win')) return 'win-x64';
    return 'mac-arm64';
  }, []);

  const selectedPlatform: DownloadPlatformOption | null = useMemo(
    () => DOWNLOAD_PLATFORMS.find((p) => p.id === selectedPlatformId) || null,
    [selectedPlatformId]
  );

  const macOptions = DOWNLOAD_PLATFORMS.filter((p) => p.osLabel === 'macOS');
  const winOption = DOWNLOAD_PLATFORMS.find((p) => p.osLabel === 'Windows')!;

  return (
    <div className="min-h-screen w-full bg-[#09090B] text-[#F5F5F7] selection:bg-[#88A1BC]/30 selection:text-white overflow-x-hidden">
      {/* Top Bar Contract: clean brand left, login + primary start right */}
      <header className="w-full">
        <div className="max-w-[1160px] mx-auto px-6 sm:px-10 h-[72px] flex items-center justify-between gap-8">
          <a
            href="/downloading"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-[18px] font-semibold tracking-tight text-[#F5F5F7] whitespace-nowrap shrink-0"
          >
            Lemma AI Desktop
          </a>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-1.5 rounded-full text-[13.5px] font-medium text-white/82 border border-white/[0.16] hover:border-white/[0.3] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              登录
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/onboarding')}
              className="px-4 py-1.5 rounded-full text-[13.5px] font-medium bg-[#ECECEE] text-[#09090B] hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              快速开始
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1160px] mx-auto px-6 sm:px-10">
        {/* Hero Split Section */}
        <section className="pt-14 sm:pt-20 pb-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Copy & Downloads */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col items-start"
          >
            <span className="text-[12.5px] font-medium tracking-[0.02em] text-white/62 px-3 py-1 rounded-full border border-white/[0.14] bg-white/[0.02]">
              macOS · Windows
            </span>

            <h1 className="mt-6 text-[40px] sm:text-[52px] font-semibold tracking-[-0.025em] leading-[1.12] text-[#F7F7F8]">
              适用于桌面的
              <br />
              Lemma AI
            </h1>

            <p className="mt-5 max-w-[380px] text-[15px] leading-[1.68] text-white/56">
              让智能体直接在此电脑上处理文件、运行代码。熟悉的研究工作台，现在就在桌面上。
            </p>

            {/* macOS Downloads */}
            <div className="mt-9 w-full">
              <div className="text-[13px] font-medium text-white/85">macOS</div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {macOptions.map((opt) => {
                  const isPrimary = opt.id === 'mac-arm64';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedPlatformId(opt.id)}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isPrimary
                          ? 'bg-[#ECECEE] text-[#09090B] hover:bg-white'
                          : 'bg-transparent text-white/88 border border-white/[0.16] hover:border-white/[0.34] hover:bg-white/[0.04]'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5 stroke-[2]" />
                      <span>{opt.buttonLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Windows Download */}
            <div className="mt-7 w-full">
              <div className="text-[13px] font-medium text-white/85">
                Windows
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedPlatformId(winOption.id)}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    recommendedId === 'win-x64'
                      ? 'bg-[#ECECEE] text-[#09090B] hover:bg-white'
                      : 'bg-transparent text-white/88 border border-white/[0.16] hover:border-white/[0.34] hover:bg-white/[0.04]'
                  }`}
                >
                  <Download className="w-3.5 h-3.5 stroke-[2]" />
                  <span>{winOption.buttonLabel}</span>
                </button>
              </div>
            </div>

            {/* Web App Secondary Link */}
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="mt-9 inline-flex items-center gap-1 text-[13.5px] font-medium text-white/76 hover:text-white transition-colors"
            >
              <span>使用网页版</span>
              <ChevronRight className="w-4 h-4 stroke-[1.8]" />
            </button>
          </motion.div>

          {/* Right Steel-Blue Wireframe Illustration */}
          <div className="lg:col-span-7 flex items-center justify-center lg:justify-end">
            <DesktopBlueprintIllustration />
          </div>
        </section>

        {/* 3-Column Capability Strip delimited by 1px hairline rules */}
        <section className="py-14 sm:py-16 border-t border-b border-white/[0.08]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12">
            {FEATURE_ITEMS.map(({ id, Icon, title, description }) => (
              <div key={id} className="flex flex-col items-start">
                <Icon className="w-[19px] h-[19px] stroke-[1.6] text-white/70" />
                <h2 className="mt-4 text-[16px] font-medium tracking-tight text-[#F5F5F7]">
                  {title}
                </h2>
                <p className="mt-2.5 text-[13.5px] leading-[1.68] text-white/50">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom Split: Create First Learning Space + Interactive FAQ Accordion */}
        <section className="py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          <div className="lg:col-span-5">
            <h2 className="text-[30px] sm:text-[34px] font-semibold tracking-[-0.02em] leading-[1.2] text-[#F5F5F7]">
              创建你的第一个学习空间
            </h2>
            <p className="mt-4 max-w-[360px] text-[14px] leading-[1.7] text-white/50">
              下载、安装并登录，Lemma AI 会连接这台电脑。新建任务时即可选择此电脑。
            </p>
          </div>

          <div className="lg:col-span-7 rounded-[18px] border border-white/[0.09] bg-[#101013] overflow-hidden divide-y divide-white/[0.08]">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div
                  key={item.id}
                  className={isOpen ? 'bg-white/[0.03]' : 'bg-transparent'}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setOpenFaqId((cur) => (cur === item.id ? null : item.id))
                    }
                    className="w-full px-6 py-4.5 flex items-center justify-between gap-4 text-left text-[14.5px] font-medium text-[#F0F0F2] hover:text-white transition-colors"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-white/48 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="answer"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="px-6 pb-5 text-[13.5px] leading-[1.7] text-white/52">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Download Install Guide Modal */}
      <DownloadInstallModal
        platform={selectedPlatform}
        onSelectPlatform={(id) => setSelectedPlatformId(id)}
        onClose={() => setSelectedPlatformId(null)}
        onOpenWebApp={() => onNavigate('/')}
      />
    </div>
  );
};
