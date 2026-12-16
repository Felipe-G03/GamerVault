import React from 'react';
import {
  Send,
  Sparkles,
  Gamepad2,
  MessageSquareQuote,
  Ban,
  Trash2,
  Star,
  RotateCcw
} from 'lucide-react';
import { normalizeTitle } from '../../services/challengeService';

export default function ChallengeNominationsSection({
  activeChallenge,
  myGrid = [],
  gridSize = 8,
  receivedNoms = [],
  sentNoms = [],
  locked = false,
  actionBusy = false,
  vetoesLeft = 0,
  onToggleGrid,
  onVeto,
  onOpenNominate,
  onRemoveNomination,
  onTogglePrimary,
  onUnveto
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Recebidas para mim */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-gamer font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Indicados para Você ({receivedNoms.filter((n) => n.status !== 'vetoed').length})
          </h3>
          <span className="text-xs font-mono text-zinc-400">
            Grid: {myGrid.length}/{gridSize}
          </span>
        </div>

        {receivedNoms.length === 0 ? (
          <div className="p-8 rounded-2xl bg-surface-container border border-border text-center text-zinc-400 text-sm">
            Seus amigos ainda não enviaram indicações para você. Compartilhe o código{' '}
            <strong className="text-amber-300 font-mono">{activeChallenge.code}</strong>!
          </div>
        ) : (
          <div className="space-y-2.5">
            {receivedNoms.map((nom) => {
              const isVetoed = nom.status === 'vetoed';
              const inGrid = myGrid.some(
                (g) => g.nominationId === nom.id || normalizeTitle(g.title) === normalizeTitle(nom.title)
              );
              return (
                <div
                  key={nom.id}
                  className={`p-3.5 rounded-2xl border flex gap-3 transition-all ${
                    isVetoed
                      ? 'bg-surface/40 border-rose-500/25 opacity-60'
                      : inGrid
                      ? 'bg-emerald-950/20 border-emerald-500/45'
                      : 'bg-surface-container border-border'
                  }`}
                >
                  {nom.imageUrl ? (
                    <img src={nom.imageUrl} alt={nom.title} className="w-20 h-16 rounded-xl object-cover shrink-0" />
                  ) : (
                    <div className="w-20 h-16 rounded-xl bg-zinc-900 flex items-center justify-center shrink-0">
                      <Gamepad2 className="w-6 h-6 text-zinc-600" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate flex items-center gap-1.5"><span className="truncate">{nom.title}</span>{nom.isPrimary && !isVetoed && (<span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-400/50 text-amber-300 text-[10px] font-bold shrink-0"><Star className="w-2.5 h-2.5 fill-amber-400" />Principal</span>)}</div>
                        <div className="text-[11px] font-mono text-zinc-400">
                          Indicado por <strong className="text-amber-300">{nom.fromName}</strong>
                          {nom.released ? ` • ${nom.released.slice(0, 4)}` : ''}
                        </div>
                      </div>
                      {isVetoed && (
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold shrink-0">
                          VETADO
                        </span>
                      )}
                    </div>

                    {nom.pitch && (
                      <div className="text-xs text-zinc-300 italic flex items-start gap-1.5">
                        <MessageSquareQuote className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>"{nom.pitch}"</span>
                      </div>
                    )}

                    {!locked && !isVetoed && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => onToggleGrid(nom)}
                          className={`px-3 py-1 rounded-lg text-xs font-gamer font-bold transition-all cursor-pointer ${
                            inGrid
                              ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
                              : 'bg-amber-500 hover:bg-amber-400 text-black'
                          }`}
                        >
                          {inGrid ? 'No Meu Grid ✓' : '+ Adicionar ao Grid'}
                        </button>

                        <button
                          type="button"
                          disabled={actionBusy || vetoesLeft <= 0}
                          onClick={() => onVeto(nom.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold disabled:opacity-35 transition-all cursor-pointer"
                          title="Usa 1 veto e obriga seu amigo a indicar outro jogo no lugar"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Vetar ({vetoesLeft})
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Minhas indicações enviadas */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-gamer font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-2">
            <Send className="w-4 h-4" />
            Suas Indicações Enviadas ({sentNoms.filter((n) => n.status !== 'vetoed').length})
          </h3>
          {!locked && (
            <button
              type="button"
              onClick={() => onOpenNominate(null)}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-gamer font-bold cursor-pointer"
            >
              + Nova Indicação
            </button>
          )}
        </div>

        {sentNoms.length === 0 ? (
          <div className="p-8 rounded-2xl bg-surface-container border border-border text-center text-zinc-400 text-sm">
            Você ainda não indicou nenhum jogo para os amigos da pool.
          </div>
        ) : (
          <div className="space-y-2.5">
            {sentNoms.map((nom) => {
              const targetName = activeChallenge.participants?.[nom.targetUid]?.nickname || 'Amigo';
              const isVetoed = nom.status === 'vetoed';
              return (
                <div
                  key={nom.id}
                  className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                    isVetoed ? 'bg-rose-950/20 border-rose-500/40' : 'bg-surface-container border-border'
                  }`}
                >
                  {nom.imageUrl ? (
                    <img src={nom.imageUrl} alt={nom.title} className="w-16 h-12 rounded-lg object-cover shrink-0" />
                  ) : (
                    <div className="w-16 h-12 rounded-lg bg-zinc-900 flex items-center justify-center shrink-0">
                      <Gamepad2 className="w-5 h-5 text-zinc-600" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-white truncate flex items-center gap-1.5"><span className="truncate">{nom.title}</span>{nom.isPrimary && !isVetoed && (<span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-400/50 text-amber-300 text-[10px] font-bold shrink-0"><Star className="w-2.5 h-2.5 fill-amber-400" />Principal</span>)}</div>
                    <div className="text-[11px] font-mono text-zinc-400">
                      Para <strong className="text-cyan-300">{targetName}</strong>
                    </div>
                    {isVetoed && (
                      <div className="text-[11px] text-rose-300 font-bold mt-0.5">
                        Vetado! Envie outro jogo para {targetName}.
                      </div>
                    )}
                  </div>
                  {!locked &&
                    (isVetoed ? (
                      <button
                        type="button"
                        onClick={() => onOpenNominate(nom.targetUid)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 text-black text-xs font-gamer font-bold shrink-0 cursor-pointer"
                      >
                        Repor
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => onTogglePrimary?.(nom.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-gamer font-bold transition-all cursor-pointer ${
                            nom.isPrimary
                              ? 'bg-amber-500/25 border-amber-400 text-amber-300'
                              : 'bg-surface hover:bg-amber-500/15 border-border hover:border-amber-500/40 text-zinc-300 hover:text-amber-300'
                          }`}
                          title={
                            nom.isPrimary
                              ? 'Esta é sua Indicação Principal (entra direto no grid do amigo). Clique para desmarcar.'
                              : 'Tornar Indicação Principal (vai direto pro grid do amigo; só sai com Veto ou Carta Troca)'
                          }
                        >
                          <Star className={`w-3.5 h-3.5 ${nom.isPrimary ? 'fill-amber-400 text-amber-400' : ''}`} />
                          {nom.isPrimary ? 'Principal' : 'Tornar Principal'}
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => onRemoveNomination(nom.id)}
                          className="p-2 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Remover indicação"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}