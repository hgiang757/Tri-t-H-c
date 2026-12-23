import React from 'react';

const PARTICLES = [
  { tx: '-72px', ty: '-58px', rot: '-45deg', color: '#10b981', size: 8 },
  { tx: '-46px', ty: '-78px', rot: '35deg', color: '#6366f1', size: 7 },
  { tx: '-18px', ty: '-88px', rot: '-25deg', color: '#f59e0b', size: 9 },
  { tx: '16px', ty: '-86px', rot: '50deg', color: '#ec4899', size: 7 },
  { tx: '48px', ty: '-76px', rot: '-60deg', color: '#14b8a6', size: 8 },
  { tx: '76px', ty: '-54px', rot: '40deg', color: '#eab308', size: 8 },
  { tx: '-88px', ty: '-20px', rot: '-80deg', color: '#38bdf8', size: 6 },
  { tx: '88px', ty: '-22px', rot: '75deg', color: '#a855f7', size: 6 },
  { tx: '-60px', ty: '22px', rot: '25deg', color: '#34d399', size: 7 },
  { tx: '62px', ty: '20px', rot: '-35deg', color: '#fb7185', size: 7 },
  { tx: '-30px', ty: '-50px', rot: '90deg', color: '#22c55e', size: 6 },
  { tx: '30px', ty: '-52px', rot: '-90deg', color: '#818cf8', size: 6 },
];

export const ConfettiBurst: React.FC<{ xp?: number }> = ({ xp }) => {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30 flex items-center justify-center overflow-visible">
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className="animate-confetti-fly absolute rounded-sm"
          style={
            {
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              '--tx': p.tx,
              '--ty': p.ty,
              '--rot': p.rot,
            } as React.CSSProperties
          }
        />
      ))}
      {xp && xp > 0 && (
        <span className="animate-xp-float absolute -top-4 rounded-full bg-emerald-500 text-white text-xs font-extrabold px-3 py-1 shadow-lg shadow-emerald-500/30">
          +{xp} XP ✨
        </span>
      )}
    </div>
  );
};
