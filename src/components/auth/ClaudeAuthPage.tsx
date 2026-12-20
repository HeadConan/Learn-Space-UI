import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Moon,
  Sun,
} from 'lucide-react';

import coastalArt from '../../assets/images/grid_reflection_coast_1796017422995.jpg';
import metacognitionArt from '../../assets/images/bento_metacognition_matte_1797510070471.jpg';
import systemsArt from '../../assets/images/bento_systems_thinking_matte_1797510073784.jpg';

export type AuthMode = 'login' | 'register';
type AuthStep = 'credentials' | 'otp' | 'success';

interface ClaudeAuthPageProps {
  initialMode?: AuthMode;
  onNavigate: (path: string) => void;
}

const EDITORIAL_SLIDES = [
  {
    image: coastalArt,
    quote: '真正的理解，从把散落的碎片连成一条自己的线索开始。',
    caption: 'Wandering · Canvas · Notes',
    note: '在一个连贯的思考空间里沉淀阅读、对话与跨界洞见。',
  },
  {
    image: metacognitionArt,
    quote: '好的工具不会替你思考，而是让你的思考更有回响。',
    caption: 'Global Agent · Rym',
    note: '随时引用你的文件、卡片与笔记，展开克制而深入的对话。',
  },
  {
    image: systemsArt,
    quote: '每一次跨领域的发问，都在重塑你看待世界的方式。',
    caption: 'Grid · Reflections',
    note: '随着时间推移，自动对照半年前与当下的思考重心变化。',
  },
];

/* Crisp alpha-knockout Lemma AI brand mark — zero white/black box seam */
const BrandLemmaMark: React.FC<{ dark: boolean; className?: string }> = ({
  dark,
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 200 200"
    className={`shrink-0 ${className}`}
    role="img"
    aria-label="Lemma AI"
  >
    <defs>
      <filter
        id={dark ? 'auth-lemma-dark' : 'auth-lemma-light'}
        colorInterpolationFilters="sRGB"
      >
        <feColorMatrix
          type="matrix"
          values={
            dark
              ? '0 0 0 0 0.88  0 0 0 0 0.56  0 0 0 0 0.44  -0.36 -0.36 -0.36 0 1.08'
              : '0 0 0 0 0.80  0 0 0 0 0.39  0 0 0 0 0.27  -0.36 -0.36 -0.36 0 1.08'
          }
        />
      </filter>
    </defs>
    <image
      href="/assets/aistudio/lemma_logo_848be642.png"
      width="200"
      height="200"
      filter={`url(#${dark ? 'auth-lemma-dark' : 'auth-lemma-light'})`}
    />
  </svg>
);

const GoogleGlyph: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

function evaluatePasswordStrength(pw: string): {
  level: 0 | 1 | 2 | 3;
  label: string;
} {
  if (!pw) return { level: 0, label: '' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { level: 1, label: '较弱' };
  if (score === 2) return { level: 2, label: '适中' };
  return { level: 3, label: '稳固' };
}

export const ClaudeAuthPage: React.FC<ClaudeAuthPageProps> = ({
  initialMode = 'login',
  onNavigate,
}) => {
  const prefersReduced = useReducedMotion();
  // Default to Claude's signature warm ivory parchment light look
  const [isDark, setIsDark] = useState(false);
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [step, setStep] = useState<AuthStep>('credentials');
  const [useOtpMethod, setUseOtpMethod] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<'email' | 'google' | 'otp' | null>(null);

  const [slideIdx, setSlideIdx] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    setMode(initialMode);
    setStep('credentials');
    setErrorMsg(null);
  }, [initialMode]);

  // Keep subtle right-hand editorial gallery gently rotating
  useEffect(() => {
    if (prefersReduced) return;
    const timer = window.setInterval(() => {
      setSlideIdx((idx) => (idx + 1) % EDITORIAL_SLIDES.length);
    }, 6800);
    return () => window.clearInterval(timer);
  }, [prefersReduced]);

  const strength = evaluatePasswordStrength(password);
  const activeSlide = EDITORIAL_SLIDES[slideIdx];

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setStep('credentials');
    setErrorMsg(null);
    setUseOtpMethod(false);
    setOtpDigits(['', '', '', '', '', '']);
    window.history.replaceState({}, '', nextMode === 'register' ? '/register' : '/login');
  };

  const finishAuth = () => {
    setStep('success');
    const target = mode === 'register' ? '/onboarding' : '/';
    window.setTimeout(() => {
      onNavigate(target);
    }, 760);
  };

  const handleGoogleContinue = () => {
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting('google');
    window.setTimeout(() => {
      setSubmitting(null);
      finishAuth();
    }, 620);
  };

  const handleSubmitCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('请输入有效的电子邮箱地址。');
      return;
    }

    if (mode === 'register' && !useOtpMethod && name.trim().length < 1) {
      setErrorMsg('请填写你的称呼，方便在空间里称呼你。');
      return;
    }

    if (!useOtpMethod) {
      if (!password) {
        setErrorMsg('请输入密码，或切换为邮箱验证码继续。');
        return;
      }
      if (mode === 'register' && password.length < 8) {
        setErrorMsg('为了账户安全，请设置至少 8 位密码。');
        return;
      }
    }

    setSubmitting('email');
    window.setTimeout(() => {
      setSubmitting(null);
      if (useOtpMethod) {
        setStep('otp');
        window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
      } else {
        finishAuth();
      }
    }, 640);
  };

  const handleOtpChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    setErrorMsg(null);
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const code = otpDigits.join('');
    if (code.length < 6) {
      setErrorMsg('请输入完整的 6 位验证码。');
      return;
    }
    setSubmitting('otp');
    window.setTimeout(() => {
      setSubmitting(null);
      finishAuth();
    }, 520);
  };

  return (
    <div
      className={`min-h-screen w-screen overflow-y-auto transition-colors duration-300 ${
        isDark
          ? 'bg-[#141413] text-[#F5F4EF]'
          : 'bg-[#FAF9F5] text-[#141413]'
      }`}
    >
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT COLUMN — Signature Calm Claude-Style Auth Column */}
        <section className="lg:col-span-6 flex flex-col px-6 sm:px-10 py-6">
          {/* Minimal Top Bar */}
          <header className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2.5 cursor-pointer group focus:outline-none"
            >
              <BrandLemmaMark dark={isDark} className="w-[22px] h-[22px]" />
              <span
                className={`font-display text-[20px] font-medium tracking-[-0.02em] ${
                  isDark ? 'text-[#F5F4EF]' : 'text-[#141413]'
                }`}
              >
                Lemma
              </span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsDark((v) => !v)}
                aria-label={isDark ? '切换为暖白日间模式' : '切换为深炭夜间模式'}
                title={isDark ? '切换为暖白日间' : '切换为深炭夜间'}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  isDark
                    ? 'text-[#B5B2A8] hover:text-[#F5F4EF] hover:bg-white/[0.08]'
                    : 'text-[#6B675E] hover:text-[#141413] hover:bg-[#141413]/[0.06]'
                }`}
              >
                {isDark ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/')}
                className={`inline-flex items-center gap-1 text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                  isDark
                    ? 'text-[#A8A59C] hover:text-[#F5F4EF]'
                    : 'text-[#6B675E] hover:text-[#141413]'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>返回空间</span>
              </button>
            </div>
          </header>

          {/* Centered Editorial Heading & Tactile Auth Card */}
          <main className="flex-1 flex flex-col items-center justify-center py-10 sm:py-12">
            <div className="w-full max-w-[396px] flex flex-col items-center text-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${mode}-${step}`}
                  initial={
                    prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="mb-7"
                >
                  <h1
                    className={`font-display text-[36px] sm:text-[42px] font-normal tracking-[-0.028em] leading-[1.14] whitespace-pre-line ${
                      isDark ? 'text-[#F6F5F0]' : 'text-[#141413]'
                    }`}
                    style={{ textWrap: 'balance' }}
                  >
                    {step === 'otp'
                      ? '请查收你的邮箱'
                      : step === 'success'
                        ? '欢迎回来'
                        : mode === 'register'
                          ? '开启你的\n连续学习空间'
                          : '你的思考，\n在此连贯生长'}
                  </h1>
                  <p
                    className={`mt-3 text-[14.5px] leading-[1.6] ${
                      isDark ? 'text-[#A8A59C]' : 'text-[#68645B]'
                    }`}
                  >
                    {step === 'otp'
                      ? `已向 ${email} 发送 6 位验证码`
                      : step === 'success'
                        ? mode === 'register'
                          ? '正在为你准备专属引导空间…'
                          : '正在进入 Lemma AI 工作台…'
                        : mode === 'register'
                          ? '几秒钟创建账号，让阅读与对话长期沉淀。'
                          : '登录 Lemma AI，继续你的研究、写作与跨界探索。'}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Warm Minimal Auth Surface */}
              <div
                className={`w-full rounded-[24px] p-6 sm:p-7 text-left transition-colors ${
                  isDark
                    ? 'bg-[#1D1D1B] border border-white/[0.09] shadow-[0_24px_64px_-28px_rgba(0,0,0,0.8)]'
                    : 'bg-[#FFFFFF] border border-[#141413]/[0.1] shadow-[0_1px_2px_rgba(20,20,19,0.03),0_22px_48px_-28px_rgba(20,20,19,0.14)]'
                }`}
              >
                <AnimatePresence mode="wait">
                  {step === 'success' && (
                    <motion.div
                      key="auth-success"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.24 }}
                      className="py-8 flex flex-col items-center text-center"
                    >
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${
                          isDark
                            ? 'bg-[#D97757]/18 text-[#F0A487]'
                            : 'bg-[#D97757]/12 text-[#C45D3B]'
                        }`}
                      >
                        <Check className="w-6 h-6 stroke-[2]" />
                      </div>
                      <div
                        className={`font-display text-[21px] font-medium ${
                          isDark ? 'text-[#F6F5F0]' : 'text-[#141413]'
                        }`}
                      >
                        {mode === 'register' ? '账号已就绪' : '验证通过'}
                      </div>
                      <p
                        className={`mt-1.5 text-[13px] ${
                          isDark ? 'text-[#A8A59C]' : 'text-[#6B675E]'
                        }`}
                      >
                        {mode === 'register'
                          ? '正在带你前往首次空间引导…'
                          : '正在打开 Global Agent…'}
                      </p>
                    </motion.div>
                  )}

                  {step === 'otp' && (
                    <motion.form
                      key="auth-otp"
                      onSubmit={handleVerifyOtp}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        {otpDigits.map((digit, idx) => (
                          <input
                            key={idx}
                            ref={(el) => {
                              otpRefs.current[idx] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            aria-label={`验证码第 ${idx + 1} 位`}
                            onChange={(e) => handleOtpChange(idx, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                            className={`w-11 h-12 rounded-[12px] text-center font-mono-tabular text-[18px] font-medium border transition-all focus:outline-none focus:ring-2 focus:ring-[#D97757]/30 ${
                              isDark
                                ? 'bg-[#141413] border-white/[0.12] text-[#F5F4EF] focus:border-[#E08A6C]'
                                : 'bg-[#FAF9F5] border-[#141413]/[0.14] text-[#141413] focus:border-[#C96B49]'
                            }`}
                          />
                        ))}
                      </div>

                      {errorMsg && (
                        <p
                          className={`text-[12.5px] ${
                            isDark ? 'text-[#F28B82]' : 'text-[#C44536]'
                          }`}
                        >
                          {errorMsg}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting === 'otp'}
                        className={`w-full h-11 rounded-[12px] text-[14px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 ${
                          isDark
                            ? 'bg-[#F5F4EF] hover:bg-white text-[#141413]'
                            : 'bg-[#141413] hover:bg-[#2B2B27] text-[#FAF9F5]'
                        }`}
                      >
                        {submitting === 'otp' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <span>验证并进入</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>

                      <div className="flex items-center justify-between text-[12.5px]">
                        <button
                          type="button"
                          onClick={() => {
                            setStep('credentials');
                            setErrorMsg(null);
                          }}
                          className={`cursor-pointer transition-colors ${
                            isDark
                              ? 'text-[#A8A59C] hover:text-[#F5F4EF]'
                              : 'text-[#6B675E] hover:text-[#141413]'
                          }`}
                        >
                          更换邮箱
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOtpDigits(['', '', '', '', '', '']);
                            otpRefs.current[0]?.focus();
                          }}
                          className={`cursor-pointer transition-colors ${
                            isDark
                              ? 'text-[#E89373] hover:text-[#F4B49A]'
                              : 'text-[#B85435] hover:text-[#983F24]'
                          }`}
                        >
                          重新发送
                        </button>
                      </div>
                    </motion.form>
                  )}

                  {step === 'credentials' && (
                    <motion.div
                      key="auth-credentials"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      {/* Google SSO Button */}
                      <button
                        type="button"
                        onClick={handleGoogleContinue}
                        disabled={Boolean(submitting)}
                        className={`w-full h-11 rounded-[12px] border text-[14px] font-medium flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 ${
                          isDark
                            ? 'bg-[#141413] hover:bg-[#252522] border-white/[0.12] text-[#F5F4EF]'
                            : 'bg-[#FFFFFF] hover:bg-[#F7F6F1] border-[#141413]/[0.14] text-[#141413]'
                        }`}
                      >
                        {submitting === 'google' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <GoogleGlyph />
                            <span>
                              {mode === 'register'
                                ? '使用 Google 账号注册'
                                : '使用 Google 账号继续'}
                            </span>
                          </>
                        )}
                      </button>

                      {/* Quiet Divider */}
                      <div className="flex items-center gap-3 py-0.5">
                        <span
                          className={`h-px flex-1 ${
                            isDark ? 'bg-white/[0.08]' : 'bg-[#141413]/[0.09]'
                          }`}
                        />
                        <span
                          className={`text-[11.5px] ${
                            isDark ? 'text-[#8C8980]' : 'text-[#8A867C]'
                          }`}
                        >
                          或
                        </span>
                        <span
                          className={`h-px flex-1 ${
                            isDark ? 'bg-white/[0.08]' : 'bg-[#141413]/[0.09]'
                          }`}
                        />
                      </div>

                      {/* Email / Password Form */}
                      <form onSubmit={handleSubmitCredentials} className="space-y-3.5">
                        {mode === 'register' && !useOtpMethod && (
                          <div>
                            <label
                              htmlFor="auth-name"
                              className={`block text-[12px] font-medium mb-1.5 ${
                                isDark ? 'text-[#C8C5BC]' : 'text-[#4F4B43]'
                              }`}
                            >
                              称呼
                            </label>
                            <input
                              id="auth-name"
                              type="text"
                              value={name}
                              onChange={(e) => {
                                setName(e.target.value);
                                if (errorMsg) setErrorMsg(null);
                              }}
                              placeholder="怎么称呼你？"
                              className={`w-full h-11 px-3.5 rounded-[12px] border text-[14px] transition-all focus:outline-none focus:ring-2 focus:ring-[#D97757]/28 ${
                                isDark
                                  ? 'bg-[#141413] border-white/[0.11] text-[#F5F4EF] placeholder:text-[#6E6C64] focus:border-[#E08A6C]'
                                  : 'bg-[#FAF9F5] border-[#141413]/[0.13] text-[#141413] placeholder:text-[#9A968C] focus:border-[#C96B49] focus:bg-[#FFFFFF]'
                              }`}
                            />
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor="auth-email"
                            className={`block text-[12px] font-medium mb-1.5 ${
                              isDark ? 'text-[#C8C5BC]' : 'text-[#4F4B43]'
                            }`}
                          >
                            电子邮箱
                          </label>
                          <input
                            id="auth-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (errorMsg) setErrorMsg(null);
                            }}
                            placeholder="name@example.com"
                            className={`w-full h-11 px-3.5 rounded-[12px] border text-[14px] transition-all focus:outline-none focus:ring-2 focus:ring-[#D97757]/28 ${
                              isDark
                                ? 'bg-[#141413] border-white/[0.11] text-[#F5F4EF] placeholder:text-[#6E6C64] focus:border-[#E08A6C]'
                                : 'bg-[#FAF9F5] border-[#141413]/[0.13] text-[#141413] placeholder:text-[#9A968C] focus:border-[#C96B49] focus:bg-[#FFFFFF]'
                            }`}
                          />
                        </div>

                        {!useOtpMethod && (
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label
                                htmlFor="auth-password"
                                className={`text-[12px] font-medium ${
                                  isDark ? 'text-[#C8C5BC]' : 'text-[#4F4B43]'
                                }`}
                              >
                                密码
                              </label>
                              {mode === 'login' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUseOtpMethod(true);
                                    setErrorMsg(null);
                                  }}
                                  className={`text-[11.5px] cursor-pointer transition-colors ${
                                    isDark
                                      ? 'text-[#A8A59C] hover:text-[#F5F4EF]'
                                      : 'text-[#736F66] hover:text-[#141413]'
                                  }`}
                                >
                                  改用验证码登录
                                </button>
                              )}
                            </div>
                            <div className="relative">
                              <input
                                id="auth-password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete={
                                  mode === 'register'
                                    ? 'new-password'
                                    : 'current-password'
                                }
                                value={password}
                                onChange={(e) => {
                                  setPassword(e.target.value);
                                  if (errorMsg) setErrorMsg(null);
                                }}
                                placeholder={
                                  mode === 'register'
                                    ? '至少 8 位字符'
                                    : '输入你的密码'
                                }
                                className={`w-full h-11 pl-3.5 pr-10 rounded-[12px] border text-[14px] transition-all focus:outline-none focus:ring-2 focus:ring-[#D97757]/28 ${
                                  isDark
                                    ? 'bg-[#141413] border-white/[0.11] text-[#F5F4EF] placeholder:text-[#6E6C64] focus:border-[#E08A6C]'
                                    : 'bg-[#FAF9F5] border-[#141413]/[0.13] text-[#141413] placeholder:text-[#9A968C] focus:border-[#C96B49] focus:bg-[#FFFFFF]'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? '隐藏密码' : '显示密码'}
                                className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md cursor-pointer transition-colors ${
                                  isDark
                                    ? 'text-[#8C8980] hover:text-[#F5F4EF]'
                                    : 'text-[#8A867C] hover:text-[#141413]'
                                }`}
                              >
                                {showPassword ? (
                                  <EyeOff className="w-4 h-4" />
                                ) : (
                                  <Eye className="w-4 h-4" />
                                )}
                              </button>
                            </div>

                            {mode === 'register' && password.length > 0 && (
                              <div className="mt-2 flex items-center gap-2">
                                <div className="flex-1 flex items-center gap-1">
                                  {[1, 2, 3].map((idx) => (
                                    <span
                                      key={idx}
                                      className={`h-[3px] flex-1 rounded-full transition-colors ${
                                        idx <= strength.level
                                          ? strength.level === 1
                                            ? 'bg-[#D97757]'
                                            : strength.level === 2
                                              ? 'bg-[#C99B3B]'
                                              : 'bg-[#4E8C65]'
                                          : isDark
                                            ? 'bg-white/[0.08]'
                                            : 'bg-[#141413]/[0.08]'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span
                                  className={`text-[11px] tabular-nums ${
                                    isDark ? 'text-[#A8A59C]' : 'text-[#6B675E]'
                                  }`}
                                >
                                  强度 · {strength.label}
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        {errorMsg && (
                          <p
                            className={`text-[12.5px] ${
                              isDark ? 'text-[#F28B82]' : 'text-[#C44536]'
                            }`}
                          >
                            {errorMsg}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={Boolean(submitting)}
                          className={`w-full h-11 mt-1 rounded-[12px] text-[14px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 ${
                            isDark
                              ? 'bg-[#F5F4EF] hover:bg-white text-[#141413]'
                              : 'bg-[#141413] hover:bg-[#2B2B27] text-[#FAF9F5]'
                          }`}
                        >
                          {submitting === 'email' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : useOtpMethod ? (
                            <>
                              <Mail className="w-4 h-4" />
                              <span>发送邮箱验证码</span>
                            </>
                          ) : (
                            <span>
                              {mode === 'register' ? '创建账号' : '继续登录'}
                            </span>
                          )}
                        </button>

                        {useOtpMethod && (
                          <button
                            type="button"
                            onClick={() => {
                              setUseOtpMethod(false);
                              setErrorMsg(null);
                            }}
                            className={`w-full pt-1 text-center text-[12.5px] cursor-pointer transition-colors ${
                              isDark
                                ? 'text-[#A8A59C] hover:text-[#F5F4EF]'
                                : 'text-[#6B675E] hover:text-[#141413]'
                            }`}
                          >
                            使用密码{mode === 'register' ? '注册' : '登录'}
                          </button>
                        )}
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Switch Login / Register Link */}
              <div
                className={`mt-5 text-[13.5px] ${
                  isDark ? 'text-[#A8A59C]' : 'text-[#68645B]'
                }`}
              >
                {mode === 'login' ? (
                  <>
                    还没有账号？{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className={`font-medium underline underline-offset-4 cursor-pointer transition-colors ${
                        isDark
                          ? 'text-[#F5F4EF] decoration-white/30 hover:decoration-white'
                          : 'text-[#141413] decoration-[#141413]/30 hover:decoration-[#141413]'
                      }`}
                    >
                      立即注册
                    </button>
                  </>
                ) : (
                  <>
                    已有账号？{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className={`font-medium underline underline-offset-4 cursor-pointer transition-colors ${
                        isDark
                          ? 'text-[#F5F4EF] decoration-white/30 hover:decoration-white'
                          : 'text-[#141413] decoration-[#141413]/30 hover:decoration-[#141413]'
                      }`}
                    >
                      返回登录
                    </button>
                  </>
                )}
              </div>

              {/* Quiet Terms Line */}
              <p
                className={`mt-4 text-[11.5px] leading-relaxed ${
                  isDark ? 'text-[#76736A]' : 'text-[#8E8A80]'
                }`}
              >
                继续即表示你同意 Lemma AI 的服务条款与隐私说明。
              </p>
            </div>
          </main>
        </section>

        {/* RIGHT COLUMN — Warm Editorial Showcase Panel (Claude Signature Poise) */}
        <aside className="hidden lg:flex lg:col-span-6 p-4">
          <div
            className={`relative w-full h-full min-h-[640px] rounded-[24px] overflow-hidden border ${
              isDark
                ? 'border-white/[0.08] bg-[#1A1917]'
                : 'border-[#141413]/[0.08] bg-[#ECE8DF]'
            }`}
          >
            {/* Cross-fading Matte Editorial Artwork */}
            <AnimatePresence mode="wait">
              <motion.img
                key={slideIdx}
                src={activeSlide.image}
                alt=""
                referrerPolicy="no-referrer"
                initial={
                  prefersReduced
                    ? { opacity: 1 }
                    : { opacity: 0.25, scale: 1.035 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0.2 }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            </AnimatePresence>

            {/* Measured Warm Contrast Scrim */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#12110F]/84 via-[#12110F]/34 to-[#12110F]/12"
            />

            {/* Bottom Quiet Editorial Quote */}
            <div className="absolute inset-x-0 bottom-0 p-10 xl:p-12 flex flex-col justify-end text-[#FAF9F5]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={slideIdx}
                  initial={
                    prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="max-w-[460px]"
                >
                  <p className="text-[12px] tracking-[0.04em] text-[#FAF9F5]/68">
                    {activeSlide.caption}
                  </p>
                  <blockquote
                    className="mt-3 font-display text-[26px] xl:text-[30px] font-normal leading-[1.35] tracking-[-0.015em] text-[#FAF9F5]"
                    style={{ textWrap: 'balance' }}
                  >
                    「{activeSlide.quote}」
                  </blockquote>
                  <p className="mt-3 text-[13.5px] leading-[1.6] text-[#FAF9F5]/74">
                    {activeSlide.note}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Interactive Slide Indicators */}
              <div className="mt-7 flex items-center gap-2">
                {EDITORIAL_SLIDES.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`查看第 ${idx + 1} 张引语`}
                    onClick={() => setSlideIdx(idx)}
                    className={`h-[3px] rounded-full transition-all duration-300 cursor-pointer ${
                      idx === slideIdx
                        ? 'w-7 bg-[#FAF9F5]'
                        : 'w-2.5 bg-[#FAF9F5]/35 hover:bg-[#FAF9F5]/60'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
