import React from 'react';
import { Flame, Bell, Check, Store, ArrowUpRight } from 'lucide-react';
import { formatBRL } from '../../services/itadService';
import { isDealTracked } from '../../services/dealTrackerService';

function DealCard({ deal, onClick, onToggleTrack }) {
  const isTracked = isDealTracked(deal.id, deal.title);

  const handleTrackClick = (e) => {
    e.stopPropagation();
    onToggleTrack?.(deal);
  };

  return (
    <div
      onClick={() => onClick?.(deal)}
      className="group relative flex flex-col card-perf-opt rounded-2xl overflow-hidden isolate [transform:translateZ(0)] bg-surface-container hover:bg-surface-high/70 transition-all duration-300 cursor-pointer shadow-md hover:shadow-[0_12px_30px_-6px_rgba(0,0,0,0.75)] hover:-translate-y-1 select-none"
    >
      {/* Capa 16:9 com recorte arredondado travado na GPU */}
      <div className="relative aspect-[16/9] w-full rounded-t-2xl overflow-hidden isolate [transform:translateZ(0)] bg-black/70">
        {deal.coverUrl ? (
          <img
            src={deal.coverUrl}
            alt={deal.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 will-change-transform"
            loading="lazy" decoding="async"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-3 text-center text-xs font-gamer font-bold text-zinc-500 bg-surface-low">
            {deal.title}
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-surface-container via-transparent to-black/35 pointer-events-none" />

        {/* Badge da Loja */}
        <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/75 text-[10px] font-mono font-bold text-zinc-200">
          <Store className="w-3 h-3 text-accent-bright" />
          <span className="truncate max-w-[96px]">{deal.store?.name || 'Oficial'}</span>
        </div>

        {/* Selo Menor Histórico */}
        {deal.isHistoricalLow && (
          <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/90 text-white text-[9px] font-mono font-extrabold shadow">
            <Flame className="w-2.5 h-2.5 fill-current" />
            <span>MÍNIMA</span>
          </div>
        )}

        {/* Botão de Monitorar */}
        <button
          type="button"
          onClick={handleTrackClick}
          className={`absolute bottom-2 right-2 p-1.5 rounded-xl transition-all cursor-pointer ${
            isTracked
              ? 'bg-accent-bright text-black shadow-md'
              : 'bg-black/65 text-zinc-300 hover:text-white hover:bg-black/85 opacity-85 group-hover:opacity-100'
          }`}
          title={isTracked ? 'Remover dos jogos monitorados' : 'Monitorar preço'}
        >
          {isTracked ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : <Bell className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Info e Preço */}
      <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
        <h3
          className="text-sm font-gamer font-bold text-white group-hover:text-accent-bright transition-colors line-clamp-1 leading-snug"
          title={deal.title}
        >
          {deal.title}
        </h3>

        <div className="flex items-end justify-between gap-2 pt-2 border-t border-white/[0.05]">
          <div className="flex items-center gap-2 min-w-0">
            {deal.cut > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-accent-bright text-black font-mono font-black text-xs shrink-0">
                -{deal.cut}%
              </span>
            )}
            <div className="flex flex-col min-w-0">
              {deal.regularPrice > deal.currentPrice && (
                <span className="text-[10px] font-mono text-zinc-500 line-through leading-none">
                  {formatBRL(deal.regularPrice)}
                </span>
              )}
              <span className="text-sm font-mono font-extrabold text-white leading-tight">
                {formatBRL(deal.currentPrice)}
              </span>
            </div>
          </div>

          <span className="w-7 h-7 rounded-xl bg-white/[0.06] group-hover:bg-accent-bright group-hover:text-black text-zinc-300 flex items-center justify-center transition-colors shrink-0">
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </div>
  );
}

export default React.memo(DealCard);
