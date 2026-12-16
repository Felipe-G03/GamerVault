import React from 'react';
import { User, Crown, Sparkles } from 'lucide-react';

export default function ProfileAvatar({
  src,
  nickname = 'Gamer',
  auraColor = '#10b981',
  frame = 'none',
  size = 'lg' // 'sm' | 'md' | 'lg' | 'xl'
}) {
  const sizeClass =
    size === 'xl'
      ? 'w-28 h-28 sm:w-32 sm:h-32'
      : size === 'lg'
      ? 'w-24 h-24'
      : size === 'md'
      ? 'w-14 h-14'
      : 'w-10 h-10';

  const isSmall = size === 'sm';
  const color = auraColor || '#10b981';

  const frameClass =
    frame === 'none'
      ? ''
      : frame === 'cyber-pulse'
      ? 'avatar-frame-cyber-pulse'
      : frame === 'prism-spin'
      ? 'avatar-frame-prism-spin'
      : frame === 'gold-crown'
      ? 'avatar-frame-gold-crown'
      : frame === 'holo-corners'
      ? 'avatar-frame-holo-corners'
      : 'avatar-frame-aura-ring';

  return (
    <div
      className={`avatar-frame-wrap shrink-0 ${frameClass}`}
      style={{ '--profile-aura': color }}
    >
      {/* Lv 10: Cantos HUD Táticos + Linha de Scan */}
      {frame === 'cyber-pulse' && (
        <>
          <span
            aria-hidden="true"
            className="avatar-cyber-scanline"
          />
          <span aria-hidden="true" className="absolute -top-0.5 -left-0.5 w-3 h-3 border-t-2 border-l-2 rounded-tl-md z-20 pointer-events-none" style={{ borderColor: color }} />
          <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 w-3 h-3 border-t-2 border-r-2 rounded-tr-md z-20 pointer-events-none" style={{ borderColor: color }} />
          <span aria-hidden="true" className="absolute -bottom-0.5 -left-0.5 w-3 h-3 border-b-2 border-l-2 rounded-bl-md z-20 pointer-events-none" style={{ borderColor: color }} />
          <span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 w-3 h-3 border-b-2 border-r-2 rounded-br-md z-20 pointer-events-none" style={{ borderColor: color }} />
        </>
      )}

      {/* Lv 25: 4 Nodos Arcanos Brilhantes nos Cantos */}
      {frame === 'holo-corners' && (
        <>
          <span aria-hidden="true" className="absolute -top-1 -left-1 w-2 h-2 rotate-45 z-20 pointer-events-none animate-pulse" style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }} />
          <span aria-hidden="true" className="absolute -top-1 -right-1 w-2 h-2 rotate-45 z-20 pointer-events-none animate-pulse" style={{ backgroundColor: '#ffffff', boxShadow: `0 0 8px ${color}` }} />
          <span aria-hidden="true" className="absolute -bottom-1 -left-1 w-2 h-2 rotate-45 z-20 pointer-events-none animate-pulse" style={{ backgroundColor: '#ffffff', boxShadow: `0 0 8px ${color}` }} />
          <span aria-hidden="true" className="absolute -bottom-1 -right-1 w-2 h-2 rotate-45 z-20 pointer-events-none animate-pulse" style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }} />
        </>
      )}

      {/* Lv 50: Coroa Dourada no Topo */}
      {frame === 'gold-crown' && (
        <div
          aria-hidden="true"
          className={`absolute left-1/2 -translate-x-1/2 z-30 pointer-events-none flex items-center justify-center rounded-full bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 text-black shadow-lg ${
            isSmall ? '-top-2 w-4 h-4' : '-top-3.5 w-7 h-7'
          }`}
          style={{ boxShadow: '0 0 14px rgba(245, 158, 11, 0.85)' }}
        >
          <Crown className={isSmall ? 'w-2.5 h-2.5 fill-current' : 'w-4 h-4 fill-current'} />
        </div>
      )}

      {/* Lv 100: Gema Prismática no Topo */}
      {frame === 'prism-spin' && (
        <div
          aria-hidden="true"
          className={`absolute left-1/2 -translate-x-1/2 z-30 pointer-events-none flex items-center justify-center rounded-full text-white shadow-lg ${
            isSmall ? '-top-2 w-4 h-4' : '-top-3.5 w-7 h-7'
          }`}
          style={{
            background: 'linear-gradient(135deg, #ec4899, #8b5cf6, #06b6d4)',
            boxShadow: '0 0 16px rgba(236, 72, 153, 0.9)'
          }}
        >
          <Sparkles className={isSmall ? 'w-2.5 h-2.5' : 'w-4 h-4'} />
        </div>
      )}

      <div className={`relative z-10 ${sizeClass} rounded-2xl overflow-hidden bg-surface-low flex items-center justify-center`}>
        {src ? (
          <img
            src={src}
            alt={nickname}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        ) : (
          <span className={`font-gamer font-extrabold text-white/90 ${isSmall ? 'text-sm' : 'text-3xl'}`}>
            {nickname?.[0]?.toUpperCase() || <User className={isSmall ? 'w-4 h-4 text-zinc-400' : 'w-8 h-8 text-zinc-400'} />}
          </span>
        )}
      </div>
    </div>
  );
}