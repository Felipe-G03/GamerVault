import React from 'react';
import { Sparkles } from 'lucide-react';

export default function VaultLevelBadge({ levelInfo, compact = false }) {
  if (!levelInfo) return null;
  const {
    level,
    xp,
    currentLevelXp,
    xpForNextLevel,
    progressPct,
    tier,
    nextTier,
    count,
    totalHours,
    reviewedCount
  } = levelInfo;

  const tierColor = tier?.color || '#a1a1aa';
  const isPrism = Boolean(tier?.isPrism);

  return (
    <div
      className={`group relative flex items-center gap-3.5 rounded-2xl bg-black/50 backdrop-blur-md shrink-0 ${
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3'
      }`}
      title={`${count} zerados • ${totalHours}h • ${reviewedCount} reviews (15+ palavras) = ${xp.toLocaleString('pt-BR')} XP total`}
    >
      {/* Círculo de Nível com cor do Tier */}
      <div
        className={`relative rounded-full flex items-center justify-center font-gamer font-extrabold text-white shrink-0 ${
          compact ? 'w-12 h-12 text-lg' : 'w-14 h-14 text-2xl'
        }`}
        style={
          isPrism
            ? {
                background: 'linear-gradient(135deg, #ec4899, #a855f7, #06b6d4, #10b981)',
                padding: '2px',
                boxShadow: '0 0 22px rgba(236, 72, 153, 0.45)'
              }
            : {
                border: `2px solid ${tierColor}`,
                boxShadow: `0 0 18px ${tierColor}45`
              }
        }
      >
        <div
          className={`w-full h-full rounded-full flex items-center justify-center ${
            isPrism ? 'bg-[#0c0e14]' : 'bg-black/40'
          }`}
        >
          {level}
        </div>
      </div>

      {/* Info + Barra de Progresso */}
      <div className="min-w-[148px] space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[11px] font-gamer font-bold uppercase tracking-wider flex items-center gap-1"
            style={{ color: tierColor }}
          >
            <Sparkles className="w-3 h-3 shrink-0" />
            {tier?.name || 'Recruta do Vault'}
          </span>
          <span className="text-[10px] font-mono text-zinc-400">
            {xp.toLocaleString('pt-BR')} XP
          </span>
        </div>

        {/* Barra de progresso para o próximo nível */}
        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progressPct}%`,
              background: isPrism
                ? 'linear-gradient(90deg, #ec4899, #a855f7, #06b6d4)'
                : tierColor
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-zinc-400">
          <span>
            {currentLevelXp}/{xpForNextLevel} XP pro Lv {level + 1}
          </span>
          {nextTier && (
            <span className="text-zinc-500">
              Tier Lv {nextTier.minLevel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}