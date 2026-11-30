import React from 'react';
import { motion } from 'motion/react';
import { LayoutGrid, Waypoints, Compass } from 'lucide-react';

export type LearnSpaceView = 'grid' | 'canvas' | 'wandering';

interface ViewSwitchCapsuleProps {
  activeView: LearnSpaceView;
  onChangeView: (view: LearnSpaceView) => void;
}

const VIEWS: { id: LearnSpaceView; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'grid', label: 'Grid', icon: LayoutGrid },
  { id: 'canvas', label: 'Canvas', icon: Waypoints },
  { id: 'wandering', label: 'Wandering', icon: Compass },
];

export const ViewSwitchCapsule: React.FC<ViewSwitchCapsuleProps> = ({
  activeView,
  onChangeView,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Learn Space 视角切换胶囊"
      className="liquid-glass-surface inline-flex items-center gap-1 p-1.5 rounded-full shadow-lg select-none"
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
            onClick={() => onChangeView(view.id)}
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
    </div>
  );
};
