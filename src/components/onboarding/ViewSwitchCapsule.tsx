import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LayoutGrid, Waypoints, Compass, BookText } from 'lucide-react';

export type LearnSpaceView = 'grid' | 'canvas' | 'wandering' | 'notes';

interface ViewSwitchCapsuleProps {
  activeView: LearnSpaceView;
  onChangeView: (view: LearnSpaceView) => void;
}

const VIEWS: {
  id: LearnSpaceView;
  label: string;
  dotColor: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'grid', label: 'Grid', dotColor: 'bg-sky-700', icon: LayoutGrid },
  { id: 'canvas', label: 'Canvas', dotColor: 'bg-emerald-700', icon: Waypoints },
  { id: 'wandering', label: 'Wandering', dotColor: 'bg-stone-900', icon: Compass },
  { id: 'notes', label: 'Notes', dotColor: 'bg-amber-700', icon: BookText },
];

export const ViewSwitchCapsule: React.FC<ViewSwitchCapsuleProps> = ({
  activeView,
  onChangeView,
}) => {
  const [expanded, setExpanded] = useState(false);
  const collapseTimerRef = useRef<number | null>(null);

  const clearCollapseTimer = () => {
    if (collapseTimerRef.current !== null) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
  };

  const handleOpen = () => {
    clearCollapseTimer();
    setExpanded(true);
  };

  const handleScheduleClose = () => {
    clearCollapseTimer();
    collapseTimerRef.current = window.setTimeout(() => {
      setExpanded(false);
    }, 150);
  };

  useEffect(() => {
    return () => clearCollapseTimer();
  }, []);

  const currentViewMeta = VIEWS.find((v) => v.id === activeView) || VIEWS[2];

  return (
    <div
      className="relative flex items-center justify-end p-1 -m-1 select-none"
      onMouseEnter={handleOpen}
      onMouseLeave={handleScheduleClose}
      onFocusCapture={handleOpen}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          handleScheduleClose();
        }
      }}
    >
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 440, damping: 32, mass: 0.8 }}
        className={`liquid-glass-surface relative flex items-center justify-center rounded-full shadow-lg overflow-hidden ${
          expanded ? 'p-1.5 gap-1' : 'w-10 h-10 p-0 cursor-pointer'
        }`}
        onClick={() => {
          if (!expanded) handleOpen();
        }}
        role={!expanded ? 'button' : 'tablist'}
        aria-label="Learn Space 视角切换胶囊"
        aria-expanded={expanded}
        tabIndex={!expanded ? 0 : undefined}
        onKeyDown={(e) => {
          if (!expanded && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleOpen();
          }
        }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {!expanded ? (
            <motion.div
              key="collapsed-dot"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="w-10 h-10 flex items-center justify-center"
              title={`当前视角：${currentViewMeta.label}（悬停展开切换）`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${currentViewMeta.dotColor} ring-4 ring-white/55 transition-colors`}
              />
            </motion.div>
          ) : (
            <motion.div
              key="expanded-capsule"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="flex items-center gap-1"
            >
              {VIEWS.map((view) => {
                const Icon = view.icon;
                const isActive = activeView === view.id;
                return (
                  <motion.button
                    key={view.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    whileTap={{ scale: 0.96 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChangeView(view.id);
                    }}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      isActive ? 'text-white' : 'text-stone-700 hover:text-stone-950'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="view-capsule-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-stone-900 shadow-sm"
                        style={{ zIndex: 0 }}
                      />
                    )}
                    <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" />
                    <span className="relative z-10">{view.label}</span>
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
