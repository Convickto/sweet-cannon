import React from 'react';

interface MeltTransitionProps {
  active: boolean;
  color?: string;
}

export const MeltTransition: React.FC<MeltTransitionProps> = ({ active, color = '#ff5ca8' }) => {
  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
    >
      <div className="w-full h-full animate-melt-wipe">
        <div className="w-full h-[90%]" style={{ backgroundColor: color }} />
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="w-full h-24 -mt-1 block"
        >
          <path
            d="M0,0 L1200,0 L1200,32 C1140,86 1080,10 1020,58 C960,104 900,14 840,70 C780,118 720,24 660,72 C600,112 540,18 480,68 C420,110 360,20 300,64 C240,114 180,16 120,66 C60,112 30,22 0,48 Z"
            fill={color}
          />
        </svg>
      </div>
    </div>
  );
};
