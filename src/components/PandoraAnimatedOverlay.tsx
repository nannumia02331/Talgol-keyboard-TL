import React from 'react';
import { PandoraAnimatedConfig, PandoraParticleEffect } from '../types/keyboard';

interface PandoraAnimatedOverlayProps {
  config: PandoraAnimatedConfig;
  typingBoostNonce?: number;
}

const SLOTS = [
  { left: 6, delay: 0.1, dx: 14, dy: -14, scale: 0.9 },
  { left: 16, delay: 1.4, dx: -10, dy: -18, scale: 1.05 },
  { left: 28, delay: 0.7, dx: 18, dy: -12, scale: 0.85 },
  { left: 41, delay: 2.1, dx: -14, dy: -16, scale: 1.1 },
  { left: 53, delay: 0.4, dx: 12, dy: -20, scale: 0.95 },
  { left: 65, delay: 1.8, dx: -16, dy: -15, scale: 1.0 },
  { left: 77, delay: 1.0, dx: 15, dy: -13, scale: 0.9 },
  { left: 89, delay: 2.5, dx: -12, dy: -17, scale: 1.08 },
];

export const PandoraAnimatedOverlay: React.FC<PandoraAnimatedOverlayProps> = ({
  config,
  typingBoostNonce = 0,
}) => {
  if (!config.enabled || config.particleOverlay === 'none') return null;

  const intensity01 = Math.max(0.15, Math.min(1, config.intensity / 100));
  const speedFactor = Math.max(0.5, Math.min(2.5, config.speed || 1));
  const baseDur = (4.8 / speedFactor).toFixed(2);
  const effect: PandoraParticleEffect = config.particleOverlay;
  const visibleCount = Math.max(3, Math.round(SLOTS.length * intensity01));
  const items = SLOTS.slice(0, visibleCount);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-[12]"
      style={{ opacity: Math.min(0.95, 0.35 + intensity01 * 0.65) }}
      data-typing-boost={typingBoostNonce}
    >
      {config.borderPulse && (
        <div
          className="absolute inset-0 rounded-inherit border border-white/25 animate-pulse"
          style={{
            boxShadow: 'inset 0 0 24px rgba(56, 189, 248, 0.16)',
            animationDuration: `${(2.8 / speedFactor).toFixed(2)}s`,
          }}
        />
      )}

      {config.keyShimmerWave && (
        <div
          className="absolute inset-y-0 -left-1/4 w-1/3 animate-talgol-sug-scanline opacity-25"
          style={{
            background:
              'linear-gradient(105deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)',
            ['--talgol-sug-speed-dur' as string]: `${(3.8 / speedFactor).toFixed(2)}s`,
          }}
        />
      )}

      {effect === 'aurora_ribbon' && (
        <div
          className="absolute -inset-6 opacity-35 animate-talgol-aurora"
          style={{
            background:
              'radial-gradient(ellipse at 20% 30%, rgba(45,212,191,0.5), transparent 55%), radial-gradient(ellipse at 80% 70%, rgba(168,85,247,0.5), transparent 55%)',
          }}
        />
      )}

      {effect === 'music_visualizer' && (
        <div className="absolute inset-x-3 bottom-1 h-8 flex items-end justify-between gap-1 opacity-45">
          {Array.from({ length: 16 }).map((_, idx) => (
            <span
              key={idx}
              className="flex-1 rounded-t-full animate-talgol-wave"
              style={{
                height: `${35 + ((idx * 17) % 60)}%`,
                background:
                  idx % 3 === 0 ? '#22D3EE' : idx % 3 === 1 ? '#EC4899' : '#A78BFA',
                animationDuration: `${(0.55 + (idx % 4) * 0.15) / speedFactor}s`,
                animationDelay: `${idx * 0.06}s`,
              }}
            />
          ))}
        </div>
      )}

      {effect === 'falling_sakura' &&
        items.map((s, idx) => (
          <span
            key={idx}
            className="absolute -top-3 text-xs animate-talgol-pandora-fall"
            style={{
              left: `${s.left}%`,
              animationDelay: `${s.delay}s`,
              ['--pdur' as string]: `${baseDur}s`,
              ['--pdx' as string]: `${s.dx}px`,
            }}
          >
            🌸
          </span>
        ))}

      {effect === 'snowfall' &&
        items.map((s, idx) => (
          <span
            key={idx}
            className="absolute -top-3 rounded-full bg-white animate-talgol-pandora-fall"
            style={{
              left: `${s.left}%`,
              width: `${4 + (idx % 3) * 2}px`,
              height: `${4 + (idx % 3) * 2}px`,
              boxShadow: '0 0 6px rgba(255,255,255,0.9)',
              animationDelay: `${s.delay}s`,
              ['--pdur' as string]: `${baseDur}s`,
              ['--pdx' as string]: `${s.dx}px`,
            }}
          />
        ))}

      {effect === 'butterfly_garden' &&
        items.map((s, idx) => (
          <span
            key={idx}
            className="absolute text-xs animate-talgol-pandora-firefly"
            style={{
              left: `${s.left}%`,
              top: `${20 + ((idx * 23) % 65)}%`,
              animationDelay: `${s.delay}s`,
              ['--pdur' as string]: `${baseDur}s`,
              ['--pdx' as string]: `${s.dx}px`,
              ['--pdy' as string]: `${s.dy}px`,
            }}
          >
            🦋
          </span>
        ))}

      {effect === 'floating_hearts' &&
        items.map((s, idx) => (
          <span
            key={idx}
            className="absolute -bottom-3 text-xs animate-talgol-pandora-rise"
            style={{
              left: `${s.left}%`,
              animationDelay: `${s.delay}s`,
              ['--pdur' as string]: `${baseDur}s`,
              ['--pdx' as string]: `${s.dx}px`,
            }}
          >
            {idx % 2 === 0 ? '💖' : '💗'}
          </span>
        ))}

      {effect === 'bubble_rise' &&
        items.map((s, idx) => (
          <span
            key={idx}
            className="absolute -bottom-3 rounded-full border border-white/75 bg-white/20 animate-talgol-pandora-rise"
            style={{
              left: `${s.left}%`,
              width: `${7 + (idx % 3) * 4}px`,
              height: `${7 + (idx % 3) * 4}px`,
              animationDelay: `${s.delay}s`,
              ['--pdur' as string]: `${baseDur}s`,
              ['--pdx' as string]: `${s.dx}px`,
            }}
          />
        ))}

      {effect === 'firefly_orbs' &&
        items.map((s, idx) => (
          <span
            key={idx}
            className="absolute rounded-full animate-talgol-pandora-firefly"
            style={{
              left: `${s.left}%`,
              top: `${16 + ((idx * 19) % 72)}%`,
              width: `${5 + (idx % 2) * 3}px`,
              height: `${5 + (idx % 2) * 3}px`,
              background: idx % 2 === 0 ? '#FDE047' : '#2DD4BF',
              boxShadow: idx % 2 === 0 ? '0 0 10px #FDE047' : '0 0 10px #2DD4BF',
              animationDelay: `${s.delay}s`,
              ['--pdur' as string]: `${(3.2 / speedFactor).toFixed(2)}s`,
              ['--pdx' as string]: `${s.dx}px`,
              ['--pdy' as string]: `${s.dy}px`,
            }}
          />
        ))}

      {effect === 'meteor_streaks' &&
        items.slice(0, 5).map((s, idx) => (
          <span
            key={idx}
            className="absolute -top-2 w-10 h-[2px] rounded-full animate-talgol-pandora-fall"
            style={{
              left: `${s.left}%`,
              background: 'linear-gradient(90deg, transparent, #38BDF8, #FFFFFF)',
              transform: 'rotate(35deg)',
              animationDelay: `${s.delay * 0.75}s`,
              ['--pdur' as string]: `${(2.8 / speedFactor).toFixed(2)}s`,
              ['--pdx' as string]: '45px',
            }}
          />
        ))}

      {effect === 'matrix_glyphs' &&
        items.map((s, idx) => (
          <span
            key={idx}
            className="absolute -top-4 font-mono text-[11px] font-bold text-emerald-400/80 animate-talgol-pandora-fall"
            style={{
              left: `${s.left}%`,
              animationDelay: `${s.delay}s`,
              ['--pdur' as string]: `${(3.6 / speedFactor).toFixed(2)}s`,
              ['--pdx' as string]: '0px',
            }}
          >
            {['ক', 'খ', '০', '১', '⚡', 'অ', 'গ', '৯'][idx % 8]}
          </span>
        ))}

      {effect === 'diamond_sparkles' &&
        items.map((s, idx) => (
          <span
            key={idx}
            className="absolute animate-talgol-pandora-twinkle"
            style={{
              left: `${s.left}%`,
              top: `${12 + ((idx * 21) % 76)}%`,
              fontSize: `${10 + (idx % 3) * 4}px`,
              color: idx % 3 === 0 ? '#FFFFFF' : idx % 3 === 1 ? '#FDE68A' : '#7DD3FC',
              textShadow:
                idx % 2 === 0
                  ? '0 0 10px rgba(255,255,255,0.95)'
                  : '0 0 12px rgba(253,224,71,0.9)',
              animationDelay: `${(s.delay * 0.65).toFixed(2)}s`,
              ['--pdur' as string]: `${(2.2 + (idx % 3) * 0.5) / speedFactor}s`,
            }}
          >
            ✦
          </span>
        ))}

      {effect === 'confetti_rain' &&
        items.map((s, idx) => {
          const colors = ['#F43F5E', '#FACC15', '#22D3EE', '#A78BFA', '#34D399', '#FB923C'];
          const color = colors[idx % colors.length];
          return (
            <span
              key={idx}
              className="absolute -top-3 rounded-[2px] animate-talgol-pandora-fall"
              style={{
                left: `${s.left}%`,
                width: `${idx % 2 === 0 ? 7 : 5}px`,
                height: `${idx % 2 === 0 ? 4 : 9}px`,
                backgroundColor: color,
                boxShadow: `0 0 8px ${color}AA`,
                animationDelay: `${s.delay}s`,
                ['--pdur' as string]: `${(3.8 / speedFactor).toFixed(2)}s`,
                ['--pdx' as string]: `${s.dx * 1.4}px`,
              }}
            />
          );
        })}

      {effect === 'rain_streaks' &&
        items.map((s, idx) => (
          <span
            key={idx}
            className="absolute -top-5 w-[1.5px] h-8 rounded-full animate-talgol-pandora-fall"
            style={{
              left: `${s.left}%`,
              background:
                idx % 2 === 0
                  ? 'linear-gradient(180deg, transparent, rgba(56,189,248,0.92), rgba(255,255,255,0.95))'
                  : 'linear-gradient(180deg, transparent, rgba(232,121,249,0.85), rgba(255,255,255,0.9))',
              boxShadow: idx % 2 === 0 ? '0 0 6px #38BDF8' : '0 0 6px #E879F9',
              animationDelay: `${(s.delay * 0.45).toFixed(2)}s`,
              ['--pdur' as string]: `${(1.9 / speedFactor).toFixed(2)}s`,
              ['--pdx' as string]: '22px',
            }}
          />
        ))}

      {effect === 'ember_sparks' &&
        items.map((s, idx) => (
          <span
            key={idx}
            className="absolute -bottom-2 rounded-full animate-talgol-pandora-rise"
            style={{
              left: `${s.left}%`,
              width: `${3 + (idx % 3) * 2}px`,
              height: `${3 + (idx % 3) * 2}px`,
              background: idx % 2 === 0 ? '#FB923C' : '#F43F5E',
              boxShadow:
                idx % 2 === 0
                  ? '0 0 10px #F97316, 0 0 16px #FDE047'
                  : '0 0 10px #F43F5E, 0 0 16px #FB923C',
              animationDelay: `${(s.delay * 0.7).toFixed(2)}s`,
              ['--pdur' as string]: `${(3.1 / speedFactor).toFixed(2)}s`,
              ['--pdx' as string]: `${s.dx * 1.2}px`,
            }}
          />
        ))}

      {effect === 'prism_rings' &&
        [
          { left: 26, top: 44, delay: 0, color: '#22D3EE' },
          { left: 72, top: 58, delay: 1.2, color: '#E879F9' },
          { left: 50, top: 48, delay: 2.3, color: '#FACC15' },
        ].map((ring, idx) => (
          <span
            key={idx}
            className="absolute rounded-full border-2 animate-talgol-pandora-ring"
            style={{
              left: `${ring.left}%`,
              top: `${ring.top}%`,
              width: '54px',
              height: '54px',
              borderColor: ring.color,
              boxShadow: `0 0 16px ${ring.color}88, inset 0 0 10px ${ring.color}44`,
              animationDelay: `${ring.delay}s`,
              ['--pdur' as string]: `${(3.6 / speedFactor).toFixed(2)}s`,
            }}
          />
        ))}

      {effect === 'autumn_leaves' &&
        items.map((s, idx) => (
          <span
            key={idx}
            className="absolute -top-3 text-xs animate-talgol-pandora-fall"
            style={{
              left: `${s.left}%`,
              animationDelay: `${s.delay}s`,
              ['--pdur' as string]: `${(5.1 / speedFactor).toFixed(2)}s`,
              ['--pdx' as string]: `${s.dx * 1.6}px`,
            }}
          >
            {idx % 3 === 0 ? '🍁' : idx % 3 === 1 ? '🍂' : '🧡'}
          </span>
        ))}
    </div>
  );
};
