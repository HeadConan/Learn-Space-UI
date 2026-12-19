import metacognitionImg from '../../assets/images/bento_metacognition_matte_1797510070471.jpg';
import linearAlgebraImg from '../../assets/images/bento_linear_algebra_matte_1797510071500.jpg';
import apSeminarImg from '../../assets/images/bento_ap_seminar_matte_1797510070451.jpg';
import systemsThinkingImg from '../../assets/images/bento_systems_thinking_matte_1797510073784.jpg';
import positivePsychImg from '../../assets/images/bento_positive_psych_matte_1797510073812.jpg';
import electromagnetismImg from '../../assets/images/bento_electromagnetism_matte_1797510075274.jpg';

export type OnboardingLocale = 'zh' | 'en';

export interface OnboardingSubjectOption {
  id: string;
  title: { zh: string; en: string };
  description: { zh: string; en: string };
  targetRoute: string;
  accentColor: string;
  /** Deep low-saturation mineral backdrop harmonized with the #060609 onboarding canvas */
  mineralBg: string;
  /** Soft diagonal mineral gradient for subtle tonal depth */
  mineralSurfaceGradient: string;
  /** Custom matte 3D painted editorial illustration */
  imageUrl: string;
  /** Tailored CSS transform & origin so any embedded frame borders crop cleanly off edge */
  imageTransform: string;
  imageOrigin: string;
  /** Horizontal mask fade so the right 3D sculpture emerges smoothly out of the left mineral field */
  maskGradient: string;
}

export const ONBOARDING_SUBJECTS: OnboardingSubjectOption[] = [
  {
    id: 'metacognition',
    title: { zh: '元认知', en: 'Metacognition' },
    description: {
      zh: '校准注意分配与主动提取节奏',
      en: 'Calibrate attention & active recall',
    },
    targetRoute: '/',
    accentColor: '#E28E6B',
    mineralBg: '#221916',
    mineralSurfaceGradient:
      'linear-gradient(135deg, #281E1A 0%, #201715 58%, #171110 100%)',
    imageUrl: metacognitionImg,
    imageTransform: 'scale(1.18)',
    imageOrigin: '48% 54%',
    maskGradient:
      'linear-gradient(to right, transparent 0%, transparent 45%, rgba(0,0,0,0.6) 52%, rgba(0,0,0,0.95) 60%, black 70%)',
  },
  {
    id: 'linear-algebra',
    title: { zh: '线性代数', en: 'Linear Algebra' },
    description: {
      zh: '从向量空间与特征轴建立几何直觉',
      en: 'See transforms via vector spaces',
    },
    targetRoute: '/calculus/index',
    accentColor: '#F59E0B',
    mineralBg: '#141A21',
    mineralSurfaceGradient:
      'linear-gradient(135deg, #182029 0%, #131921 58%, #0E1319 100%)',
    imageUrl: linearAlgebraImg,
    imageTransform: 'scale(1.06)',
    imageOrigin: '60% 50%',
    maskGradient:
      'linear-gradient(to right, transparent 0%, transparent 38%, rgba(0,0,0,0.86) 52%, black 66%)',
  },
  {
    id: 'ap-seminar',
    title: { zh: 'AP Seminar', en: 'AP Seminar' },
    description: {
      zh: '多源文献对比、循证推理与答辩',
      en: 'Multi-source synthesis & inquiry',
    },
    targetRoute: '/toefl',
    accentColor: '#8FB99C',
    mineralBg: '#121E18',
    mineralSurfaceGradient:
      'linear-gradient(135deg, #16251D 0%, #111D17 58%, #0C1511 100%)',
    imageUrl: apSeminarImg,
    imageTransform: 'scale(1.16)',
    imageOrigin: '46% 50%',
    maskGradient:
      'linear-gradient(to right, transparent 0%, transparent 38%, rgba(0,0,0,0.88) 52%, black 65%)',
  },
  {
    id: 'systems-thinking',
    title: { zh: '系统性思维', en: 'Systems Thinking' },
    description: {
      zh: '拆解反馈回路与结构性杠杆支点',
      en: 'Map feedback loops & leverage nodes',
    },
    targetRoute: '/whiteboard/index',
    accentColor: '#A8A69E',
    mineralBg: '#1C1916',
    mineralSurfaceGradient:
      'linear-gradient(135deg, #211E1A 0%, #1A1714 58%, #13110F 100%)',
    imageUrl: systemsThinkingImg,
    imageTransform: 'scale(1.2)',
    imageOrigin: '44% 52%',
    maskGradient:
      'linear-gradient(to right, transparent 0%, transparent 41%, rgba(0,0,0,0.88) 54%, black 66%)',
  },
  {
    id: 'positive-psychology',
    title: { zh: '积极心理学', en: 'Positive Psychology' },
    description: {
      zh: '心流阈值、品格优势与内驱力稳态',
      en: 'Flow channels & intrinsic drive',
    },
    targetRoute: '/grid/liquid',
    accentColor: '#E4A86E',
    mineralBg: '#271F2A',
    mineralSurfaceGradient:
      'linear-gradient(135deg, #2C232F 0%, #231C26 58%, #1A151D 100%)',
    imageUrl: positivePsychImg,
    imageTransform: 'scale(1.2)',
    imageOrigin: '48% 55%',
    maskGradient:
      'linear-gradient(to right, transparent 0%, transparent 45%, rgba(0,0,0,0.62) 52%, rgba(0,0,0,0.96) 59%, black 68%)',
  },
  {
    id: 'electromagnetism',
    title: { zh: '电磁学', en: 'Electromagnetism' },
    description: {
      zh: '建立散度旋度与电磁波耦合直觉',
      en: 'Curl, flux & electromagnetic waves',
    },
    targetRoute: '/calculus/explore',
    accentColor: '#D69469',
    mineralBg: '#121B25',
    mineralSurfaceGradient:
      'linear-gradient(135deg, #16212E 0%, #111A24 58%, #0C131B 100%)',
    imageUrl: electromagnetismImg,
    imageTransform: 'scale(1.05)',
    imageOrigin: '68% 50%',
    maskGradient:
      'linear-gradient(to right, transparent 0%, transparent 38%, rgba(0,0,0,0.88) 54%, black 68%)',
  },
];
