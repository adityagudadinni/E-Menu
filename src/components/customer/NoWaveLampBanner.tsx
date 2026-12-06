import React from 'react';
import { motion } from 'framer-motion';

interface NoWaveLampBannerProps {
  hasLamp: boolean;
}

export const NoWaveLampBanner: React.FC<NoWaveLampBannerProps> = ({
  hasLamp,
}) => {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900 text-stone-50 p-4 shadow-lg border border-stone-700/60">
      <div className="flex items-start gap-3">
        <motion.div
          animate={{ rotate: [0, -12, 0, -8, 0] }}
          transition={{ duration: 3.5, repeat: Infinity, repeatDelay: 2 }}
          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300"
          title="NoWave Smart Table Lamp"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="w-5 h-5"
          >
            <path
              d="M8 21h8M12 17v4M6 12h12l-2-7H8l-2 7Z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M12 12v5" strokeLinecap="round" />
          </svg>
        </motion.div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              No Wave. Just Tilt.
            </span>
            {hasLamp && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Lamp Active
              </span>
            )}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-stone-200 leading-relaxed">
            Need water, napkins, or the bill?{' '}
            <span className="font-semibold text-white">
              Just tilt your NoWave table lamp
            </span>{' '}
            — No Wave. Just Tilt.
          </p>
        </div>
      </div>
    </div>
  );
};
