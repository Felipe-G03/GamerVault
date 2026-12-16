import React from 'react';

const SPARK_PRESETS = [
  { bottom: '10%', left: '4px', size: 4, delay: '0s', duration: '2.1s' },
  { bottom: '28%', left: '8px', size: 3, delay: '0.6s', duration: '2.6s' },
  { bottom: '50%', left: '5px', size: 4.5, delay: '1.1s', duration: '2.2s' },
  { bottom: '70%', left: '10px', size: 3, delay: '1.7s', duration: '2.5s' },
  { bottom: '18%', left: '12px', size: 3.5, delay: '0.3s', duration: '2.9s' }
];

export function getGuildAuraMeta(level = 1) {
  if (level >= 100) {
    return { tier: 100, label: 'Aura Prismática Imortal', short: 'Prismática + Faíscas' };
  }
  if (level >= 50) {
    return { tier: 50, label: 'Aura Lendária Dourada', short: 'Ouro + Brasas' };
  }
  if (level >= 25) {
    return { tier: 25, label: 'Aura Plasma', short: 'Feixe Plasma + Faíscas' };
  }
  if (level >= 10) {
    return { tier: 10, label: 'Aura com Faíscas', short: 'Faixa Animada + Faíscas' };
  }
  if (level >= 5) {
    return { tier: 5, label: 'Faixa de Aura', short: 'Cor Personalizada' };
  }
  return { tier: 1, label: 'Sem Aura (Lv 5+)', short: 'Padrão' };
}

/**
 * Renderiza o efeito de aura lateral/borda nos cards da Guilda de acordo com o Nível do jogador.
 * - Lv 1-4: Sem aura personalizada
 * - Lv 5-9: Faixa sólida na cor do jogador
 * - Lv 10-24: Faixa com fluxo de energia + faíscas animadas
 * - Lv 25-49: Faixa dupla + feixe de plasma na borda superior + faíscas + glow
 * - Lv 50-99: Faixa metálica dourada/aura + brasas douradas + brilho lendário
 * - Lv 100+: Faixa prismática arco-íris fluida + feixe prismático + faíscas coloridas
 */
export default function GuildCardAura({ level = 1, color = '#10b981' }) {
  if (level < 5) return null;

  const isPrism = level >= 100;
  const isLegend = level >= 50 && level < 100;
  const isPlasma = level >= 25;
  const hasSparks = level >= 10;

  const barBg = isPrism
    ? 'linear-gradient(180deg, #f43f5e, #f59e0b, #10b981, #06b6d4, #8b5cf6, #ec4899, #f43f5e)'
    : isLegend
    ? `linear-gradient(180deg, #fef08a, #f59e0b, ${color}, #fde047, #f59e0b)`
    : hasSparks
    ? `linear-gradient(180deg, ${color}, #ffffff, ${color}, ${color}80, ${color})`
    : color;

  const barShadow = isPrism
    ? '0 0 18px rgba(236, 72, 153, 0.8)'
    : isLegend
    ? '0 0 18px rgba(245, 158, 11, 0.8)'
    : `0 0 14px ${color}85`;

  const prismSparkColors = ['#f43f5e', '#f59e0b', '#10b981', '#06b6d4', '#ec4899'];

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl z-20">
      {/* Faixa lateral principal */}
      <div
        className={`absolute top-0 left-0 bottom-0 ${isPlasma ? 'w-2' : 'w-1.5'} ${
          hasSparks ? 'guild-aura-bar-flow' : ''
        }`}
        style={{
          background: barBg,
          boxShadow: barShadow
        }}
      />

      {/* Glow suave emanando da faixa (Lv 25+) */}
      {isPlasma && (
        <div
          className="absolute top-0 left-0 bottom-0 w-24 opacity-25"
          style={{
            background: isPrism
              ? 'linear-gradient(90deg, rgba(236,72,153,0.5), rgba(6,182,212,0.25), transparent)'
              : isLegend
              ? 'linear-gradient(90deg, rgba(245,158,11,0.55), transparent)'
              : `linear-gradient(90deg, ${color}70, transparent)`
          }}
        />
      )}

      {/* Feixe de Plasma / Luz percorrendo a borda superior (Lv 25+) */}
      {isPlasma && (
        <div
          className="guild-plasma-beam"
          style={{
            background: isPrism
              ? 'linear-gradient(90deg, transparent, #f43f5e, #06b6d4, #ec4899, transparent)'
              : isLegend
              ? 'linear-gradient(90deg, transparent, #fef08a, #f59e0b, transparent)'
              : `linear-gradient(90deg, transparent, ${color}, #ffffff, ${color}, transparent)`
          }}
        />
      )}

      {/* Faíscas / Brasas animadas subindo pela lateral (Lv 10+) */}
      {hasSparks &&
        SPARK_PRESETS.map((sp, idx) => {
          const sparkColor = isPrism
            ? prismSparkColors[idx % prismSparkColors.length]
            : isLegend
            ? idx % 2 === 0
              ? '#fef08a'
              : '#f59e0b'
            : idx % 2 === 0
            ? '#ffffff'
            : color;
          return (
            <span
              key={idx}
              className="guild-aura-spark"
              style={{
                bottom: sp.bottom,
                left: sp.left,
                width: `${sp.size}px`,
                height: `${sp.size}px`,
                backgroundColor: sparkColor,
                boxShadow: `0 0 8px ${sparkColor}`,
                animationDelay: sp.delay,
                animationDuration: sp.duration
              }}
            />
          );
        })}
    </div>
  );
}