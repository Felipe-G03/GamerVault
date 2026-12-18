import React, { useState, useEffect } from 'react';
import { Sparkles, Flame, ShoppingBag, Bell, Check, Store } from 'lucide-react';
import { formatBRL } from '../../services/itadService';

export default function DealsSpotlightBanner({
  deals = [],
  trackedList = [],
  onSelectDeal,
  onToggleTrack
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const featured = deals.slice(0, 5);
  const current = featured[activeIndex] || featured[0];

  useEffect(() => {
    setActiveIndex(0);
  }, [deals]);

  useEffect(() => {
    if (featured.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featured.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [featured.length, isPaused]);

  if (!current) return null;
  const isTracked = trackedList.some((d) => d.id === current.id || d.title === current.title);

  return (
    <div
      className="fullbleed-banner-host relative w-screen left-1/2 -translate-x-1/2 -mt-6 mb-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Backdrop artístico full-bleed dissolvendo suavemente no fundo */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[520px] pointer-events-none overflow-hidden"
        style={{
          maskImage: 'linear-gradient(to bottom, black 0%, black 52%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 52%, transparent 100%)'
        }}
      >
        {current.coverUrl && (
          <img
            key={current.id}
            src={current.coverUrl}
            alt=""
            className="w-full h-full object-cover object-center opacity-35 blur-md scale-110 transition-all duration-700"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 90% at 22% 20%, color-mix(in srgb, var(--accent-bright) 22%, transparent), transparent 68%)'
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/75 to-surface/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-surface/30" />
      </div>

      {/* Conteúdo Principal do Spotlight */}
      <div className="relative z-10 max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-10 pt-8 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Esquerda (8 cols): Card Artístico Principal */}
          <div className="lg:col-span-8 relative rounded-3xl overflow-hidden bg-black/45 backdrop-blur-md p-6 sm:p-8 flex flex-col justify-between min-h-[310px] shadow-2xl">
            {current.coverUrl && (
              <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
                <img
                  key={`fg-${current.id}`}
                  src={current.coverUrl}
                  alt=""
                  className="w-full h-full object-cover object-center opacity-45 transition-all duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#090c12]/95 via-[#090c12]/78 to-[#090c12]/25" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090c12]/90 via-transparent to-transparent" />
              </div>
            )}

            <div className="relative z-10 space-y-3 max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-dim/70 text-accent-bright text-[10px] font-mono font-extrabold uppercase tracking-wider backdrop-blur-md">
                  <Sparkles className="w-3 h-3" />
                  Vitrine em Destaque
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/55 text-zinc-200 text-[10px] font-mono font-bold backdrop-blur-md">
                  <Store className="w-3 h-3 text-accent-bright" />
                  Menor preço real na {current.store?.name || 'Steam'}
                </span>
                {current.isHistoricalLow && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/85 text-white text-[10px] font-mono font-extrabold">
                    <Flame className="w-3 h-3 fill-current" />
                    Mínima Histórica
                  </span>
                )}
              </div>

              <h2 className="text-3xl sm:text-4xl font-gamer font-extrabold text-white tracking-tight leading-tight drop-shadow">
                {current.title}
              </h2>
            </div>

            <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 pt-6">
              <div className="flex items-center gap-3.5">
                {current.cut > 0 && (
                  <div className="px-3.5 py-1.5 rounded-xl bg-accent-bright text-black font-mono font-black text-xl sm:text-2xl shadow-lg">
                    -{current.cut}%
                  </div>
                )}
                <div className="flex flex-col">
                  {current.regularPrice > current.currentPrice && (
                    <span className="text-xs font-mono text-zinc-400 line-through">
                      {formatBRL(current.regularPrice)}
                    </span>
                  )}
                  <span className="text-2xl sm:text-3xl font-gamer font-extrabold text-white leading-none">
                    {formatBRL(current.currentPrice)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectDeal?.(current)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent-bright hover:brightness-110 text-black text-xs sm:text-sm font-gamer font-extrabold transition-all cursor-pointer shadow-lg"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Comparar Lojas
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTrack?.(current)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-gamer font-bold transition-colors cursor-pointer backdrop-blur-md ${
                    isTracked
                      ? 'bg-accent-bright/20 text-accent-bright'
                      : 'bg-white/[0.1] hover:bg-white/[0.18] text-white'
                  }`}
                >
                  {isTracked ? <Check className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                  {isTracked ? 'Monitorando' : 'Monitorar'}
                </button>
              </div>
            </div>
          </div>

          {/* Direita (4 cols): Rail interativo estilo Steam com os 5 destaques */}
          <div className="lg:col-span-4 flex flex-col justify-between gap-2">
            {featured.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`group relative flex items-center gap-3 p-2 rounded-2xl text-left transition-all cursor-pointer overflow-hidden ${
                    active
                      ? 'bg-surface-high/90 shadow-lg ring-1 ring-accent-bright/40'
                      : 'bg-black/35 hover:bg-surface-container/80'
                  }`}
                >
                  <div className="w-20 h-11 rounded-xl overflow-hidden bg-black shrink-0">
                    {item.coverUrl && (
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs font-gamer font-bold truncate ${
                        active ? 'text-white' : 'text-zinc-300 group-hover:text-white'
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 text-[10px] font-mono">
                      {item.cut > 0 && (
                        <span className="text-accent-bright font-extrabold">-{item.cut}%</span>
                      )}
                      <span className="text-zinc-300 font-bold">{formatBRL(item.currentPrice)}</span>
                      <span className="text-zinc-500 truncate">• {item.store?.name}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}