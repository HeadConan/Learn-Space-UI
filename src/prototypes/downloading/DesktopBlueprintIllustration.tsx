import React, { useState } from 'react';
import { motion } from 'motion/react';

/**
 * Refined steel-blue blueprint wireframe illustration matching the Lemma AI Desktop
 * hero aesthetic: open laptop workspace with sidebar, conversation feed, live trend
 * chart, and overlapping front-left local folder stack with peeking document sheets.
 */
export const DesktopBlueprintIllustration: React.FC = () => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ x: nx, y: ny });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      className="relative w-full max-w-[540px] select-none"
    >
      {/* Subtle cool steel-blue ambient glow behind the blueprint laptop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 -z-10 rounded-full blur-3xl opacity-35"
        style={{
          background:
            'radial-gradient(ellipse at 54% 50%, rgba(120, 152, 186, 0.28) 0%, rgba(76, 102, 130, 0.08) 48%, transparent 74%)',
        }}
      />

      <motion.svg
        viewBox="0 0 600 400"
        fill="none"
        role="img"
        aria-label="Lemma AI 桌面工作台与本地文件夹示意图"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="w-full h-auto overflow-visible"
      >
        <defs>
          <linearGradient id="screenGlass" x1="120" y1="54" x2="510" y2="306" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#161920" />
            <stop offset="55%" stopColor="#0E1015" />
            <stop offset="100%" stopColor="#0B0D11" />
          </linearGradient>
          <linearGradient id="lidBezel" x1="90" y1="44" x2="520" y2="318" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E242D" />
            <stop offset="100%" stopColor="#101318" />
          </linearGradient>
          <linearGradient id="baseDeck" x1="76" y1="308" x2="554" y2="342" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1B222C" />
            <stop offset="50%" stopColor="#12161D" />
            <stop offset="100%" stopColor="#0D1015" />
          </linearGradient>
          <linearGradient id="folderFront" x1="36" y1="242" x2="180" y2="362" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2A3644" />
            <stop offset="100%" stopColor="#161C25" />
          </linearGradient>
          <linearGradient id="folderBack" x1="28" y1="206" x2="195" y2="338" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B4B5E" />
            <stop offset="100%" stopColor="#1D2631" />
          </linearGradient>
          <linearGradient id="chartArea" x1="395" y1="168" x2="395" y2="232" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8AA8C7" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#8AA8C7" stopOpacity="0" />
          </linearGradient>
          <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Ground hairline shadow */}
        <line
          x1="44"
          y1="352"
          x2="556"
          y2="352"
          stroke="#6F86A0"
          strokeOpacity="0.18"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Laptop body group with delicate parallax */}
        <g
          style={{
            transform: `translate(${tilt.x * 5}px, ${tilt.y * 4}px)`,
            transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Outer lid frame */}
          <rect
            x="92"
            y="48"
            width="444"
            height="264"
            rx="16"
            fill="url(#lidBezel)"
            stroke="#88A1BC"
            strokeWidth="1.35"
            strokeOpacity="0.72"
          />

          {/* Inner screen bezel */}
          <rect
            x="105"
            y="61"
            width="418"
            height="238"
            rx="8"
            fill="url(#screenGlass)"
            stroke="#6F88A2"
            strokeWidth="0.9"
            strokeOpacity="0.45"
          />

          {/* Top webcam dot */}
          <circle cx="314" cy="54.5" r="2" fill="#88A1BC" fillOpacity="0.55" />

          {/* Screen Top Bar */}
          <line x1="105" y1="84" x2="523" y2="84" stroke="#6F88A2" strokeOpacity="0.22" strokeWidth="0.8" />
          <circle cx="117" cy="72.5" r="1.8" fill="#88A1BC" fillOpacity="0.45" />
          <circle cx="124" cy="72.5" r="1.8" fill="#88A1BC" fillOpacity="0.32" />
          <circle cx="131" cy="72.5" r="1.8" fill="#88A1BC" fillOpacity="0.22" />

          {/* Top bar center breadcrumb lines */}
          <rect x="206" y="70" width="44" height="3.5" rx="1.75" fill="#9BB3CC" fillOpacity="0.5" />
          <rect x="256" y="70" width="24" height="3.5" rx="1.75" fill="#6F88A2" fillOpacity="0.28" />
          {/* Top right plus */}
          <path d="M498 69 V76 M494.5 72.5 H501.5" stroke="#88A1BC" strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />

          {/* Left Sidebar inside screen */}
          <line x1="192" y1="84" x2="192" y2="299" stroke="#6F88A2" strokeOpacity="0.22" strokeWidth="0.8" />
          {/* Mini brand lockup inside screen */}
          <rect x="116" y="96" width="8" height="8" rx="1.8" stroke="#9BB3CC" strokeOpacity="0.65" strokeWidth="0.9" />
          <text
            x="128"
            y="103"
            fill="#CBD7E4"
            fillOpacity="0.85"
            fontSize="8.5"
            fontFamily="Plus Jakarta Sans, PingFang SC, sans-serif"
            fontWeight="600"
          >
            Lemma AI
          </text>

          {/* New task button pill */}
          <rect
            x="116"
            y="115"
            width="64"
            height="16"
            rx="4.5"
            fill="#1D242E"
            stroke="#88A1BC"
            strokeOpacity="0.32"
            strokeWidth="0.8"
          />
          <path d="M127 120.5 V125.5 M124.5 123 H129.5" stroke="#9BB3CC" strokeOpacity="0.8" strokeWidth="1" strokeLinecap="round" />
          <rect x="135" y="121.5" width="32" height="3" rx="1.5" fill="#9BB3CC" fillOpacity="0.45" />

          {/* Sidebar file list rows */}
          {[148, 166, 184, 206, 224].map((y, idx) => (
            <g key={y}>
              <rect
                x="116"
                y={y - 2}
                width="8"
                height="8"
                rx="1.8"
                stroke="#7B93AC"
                strokeOpacity={idx === 2 ? '0.65' : '0.36'}
                strokeWidth="0.8"
              />
              <rect
                x="130"
                y={y}
                width={idx % 2 === 0 ? '42' : '32'}
                height="3"
                rx="1.5"
                fill="#88A1BC"
                fillOpacity={idx === 2 ? '0.45' : '0.26'}
              />
            </g>
          ))}

          {/* Center Conversation & Task Area */}
          {/* Top prompt bubble */}
          <rect
            x="236"
            y="104"
            width="138"
            height="28"
            rx="6"
            fill="#181D25"
            stroke="#6F88A2"
            strokeOpacity="0.28"
            strokeWidth="0.85"
          />
          <rect x="248" y="113" width="84" height="3.2" rx="1.6" fill="#9BB3CC" fillOpacity="0.48" />
          <rect x="248" y="121" width="52" height="2.8" rx="1.4" fill="#6F88A2" fillOpacity="0.3" />

          {/* Task check row */}
          <rect x="206" y="148" width="11" height="11" rx="3" fill="#2A3A4E" stroke="#88A1BC" strokeOpacity="0.7" strokeWidth="0.9" />
          <path d="M209 153.5 L211 155.5 L214.5 151.5" stroke="#CFE0F0" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="224" y="150" width="112" height="3.2" rx="1.6" fill="#CBD7E4" fillOpacity="0.55" />
          <rect x="224" y="158" width="142" height="2.6" rx="1.3" fill="#6F88A2" fillOpacity="0.32" />
          <rect x="224" y="166" width="96" height="2.6" rx="1.3" fill="#6F88A2" fillOpacity="0.24" />

          {/* Output file card inside chat */}
          <rect
            x="206"
            y="188"
            width="168"
            height="34"
            rx="7"
            fill="#151921"
            stroke="#7B93AC"
            strokeOpacity="0.38"
            strokeWidth="0.9"
          />
          <rect x="218" y="197" width="12" height="15" rx="2" stroke="#9BB3CC" strokeOpacity="0.6" strokeWidth="0.9" />
          <rect x="238" y="200" width="68" height="3.2" rx="1.6" fill="#CBD7E4" fillOpacity="0.55" />
          <rect x="238" y="208" width="44" height="2.6" rx="1.3" fill="#6F88A2" fillOpacity="0.34" />
          <path d="M356 205 L359 208 L364 202" stroke="#9BB3CC" strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />

          {/* Bottom composer input inside screen */}
          <rect
            x="206"
            y="246"
            width="168"
            height="36"
            rx="8"
            fill="#141820"
            stroke="#6F88A2"
            strokeOpacity="0.32"
            strokeWidth="0.85"
          />
          <path d="M219 266 V272 M216 269 H222" stroke="#88A1BC" strokeOpacity="0.5" strokeWidth="1" strokeLinecap="round" />
          <circle cx="358" cy="268" r="7.5" fill="#9BB3CC" fillOpacity="0.88" />
          <path d="M358 271 V265 M355.5 267.5 L358 265 L360.5 267.5" stroke="#0D1015" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />

          {/* Right Preview Panel inside screen */}
          <line x1="388" y1="84" x2="388" y2="299" stroke="#6F88A2" strokeOpacity="0.22" strokeWidth="0.8" />
          <rect
            x="400"
            y="98"
            width="108"
            height="184"
            rx="7"
            fill="#12161D"
            stroke="#7B93AC"
            strokeOpacity="0.32"
            strokeWidth="0.9"
          />
          <rect x="412" y="112" width="54" height="3.8" rx="1.9" fill="#CBD7E4" fillOpacity="0.62" />
          <rect x="412" y="122" width="84" height="2.6" rx="1.3" fill="#6F88A2" fillOpacity="0.3" />
          <rect x="412" y="130" width="70" height="2.6" rx="1.3" fill="#6F88A2" fillOpacity="0.24" />

          {/* Mini chart container with subtle animated line drawing */}
          <rect
            x="412"
            y="148"
            width="84"
            height="86"
            rx="5"
            fill="#0E1117"
            stroke="#6F88A2"
            strokeOpacity="0.25"
            strokeWidth="0.8"
          />
          {[168, 188, 208].map((gy) => (
            <line key={gy} x1="418" y1={gy} x2="490" y2={gy} stroke="#6F88A2" strokeOpacity="0.12" strokeWidth="0.7" />
          ))}
          <path
            d="M418 214 L436 202 L454 206 L472 184 L490 166 L490 226 L418 226 Z"
            fill="url(#chartArea)"
          />
          <motion.path
            d="M418 214 L436 202 L454 206 L472 184 L490 166"
            stroke="#B4CBE2"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#softGlow)"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.4, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          />
          {[
            [418, 214],
            [436, 202],
            [454, 206],
            [472, 184],
            [490, 166],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={idx === 4 ? '3' : '2'}
              fill={idx === 4 ? '#DCE8F4' : '#88A1BC'}
            />
          ))}

          {/* Bottom document summary lines */}
          <rect x="412" y="248" width="76" height="2.6" rx="1.3" fill="#6F88A2" fillOpacity="0.3" />
          <rect x="412" y="256" width="58" height="2.6" rx="1.3" fill="#6F88A2" fillOpacity="0.22" />
          <rect x="412" y="264" width="68" height="2.6" rx="1.3" fill="#6F88A2" fillOpacity="0.18" />

          {/* Laptop base keyboard deck */}
          <path
            d="M66 312 H562 L546 334 C542 339 536 341 530 341 H98 C92 341 86 339 82 334 Z"
            fill="url(#baseDeck)"
            stroke="#88A1BC"
            strokeWidth="1.25"
            strokeOpacity="0.62"
          />
          {/* Subtle keyboard rows */}
          <rect x="138" y="317" width="352" height="5" rx="1.5" fill="#6F88A2" fillOpacity="0.14" />
          <rect x="132" y="324" width="364" height="5" rx="1.5" fill="#6F88A2" fillOpacity="0.1" />
          {/* Trackpad notch */}
          <rect
            x="266"
            y="331"
            width="96"
            height="6"
            rx="2"
            stroke="#88A1BC"
            strokeOpacity="0.35"
            strokeWidth="0.8"
          />
        </g>

        {/* Overlapping Front-Left Local Folder Stack with stronger parallax depth */}
        <g
          style={{
            transform: `translate(${tilt.x * -7}px, ${tilt.y * -5}px)`,
            transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Back angled folder tab silhouette */}
          <path
            d="M42 234 C42 227 47 222 54 222 H92 L106 236 H168 C175 236 180 241 180 248 V332 C180 339 175 344 168 344 H54 C47 344 42 339 42 332 Z"
            transform="rotate(-9 111 283)"
            fill="url(#folderBack)"
            stroke="#94AFCB"
            strokeWidth="1.25"
            strokeOpacity="0.72"
          />

          {/* Peeking crisp dark-glass documents */}
          <g transform="rotate(-7 120 264)">
            <rect
              x="76"
              y="206"
              width="78"
              height="94"
              rx="6"
              fill="#1E2530"
              stroke="#9BB3CC"
              strokeOpacity="0.62"
              strokeWidth="1.05"
            />
            <rect x="86" y="218" width="46" height="3.2" rx="1.6" fill="#CBD7E4" fillOpacity="0.6" />
            <rect x="86" y="227" width="58" height="2.4" rx="1.2" fill="#88A1BC" fillOpacity="0.4" />
            <rect x="86" y="235" width="42" height="2.4" rx="1.2" fill="#88A1BC" fillOpacity="0.32" />
          </g>
          <g transform="rotate(6 130 268)">
            <rect
              x="92"
              y="214"
              width="76"
              height="90"
              rx="6"
              fill="#262F3C"
              stroke="#B4CBE2"
              strokeOpacity="0.65"
              strokeWidth="1.05"
            />
            <rect x="102" y="227" width="42" height="3" rx="1.5" fill="#DCE8F4" fillOpacity="0.58" />
            <rect x="102" y="236" width="54" height="2.4" rx="1.2" fill="#88A1BC" fillOpacity="0.38" />
          </g>

          {/* Front tilted folder flap */}
          <g transform="rotate(-8 118 308)">
            <rect
              x="52"
              y="256"
              width="136"
              height="88"
              rx="11"
              fill="url(#folderFront)"
              stroke="#A9C1D9"
              strokeWidth="1.35"
              strokeOpacity="0.82"
            />
            {/* Minimal folder label emblem */}
            <rect
              x="86"
              y="286"
              width="68"
              height="28"
              rx="5"
              fill="#11161E"
              fillOpacity="0.68"
              stroke="#88A1BC"
              strokeOpacity="0.42"
              strokeWidth="0.9"
            />
            <rect x="96" y="295" width="38" height="2.8" rx="1.4" fill="#CBD7E4" fillOpacity="0.62" />
            <rect x="96" y="303" width="26" height="2.4" rx="1.2" fill="#88A1BC" fillOpacity="0.4" />
          </g>
        </g>
      </motion.svg>
    </div>
  );
};
