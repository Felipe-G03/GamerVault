import React from 'react';
import {
  Plus,
  Check,
  CheckCircle2,
  ArrowLeftRight,
  Gamepad2,
  Trash2,
  ShieldCheck,
  Star,
  Ban
} from 'lucide-react';
import { isFinished } from '../../utils/gameUtils';
import { normalizeTitle } from '../../services/challengeService';

export default function ChallengeGridSection({
  myGrid = [],
  gridSize = 8,
  locked = false,
  actionBusy = false,
  myBreakdown,
  balanceRules,
  vaultGamesByNorm,
  onOpenNominations,
  onCardCheckClick,
  onSyncVaultCompleted,
  onRemoveFromGrid,
  vetoesLeft = 0,
  onVetoSlot
}) {
  return (
    <div className="space-y-5">
      {/* Barra de resumo pessoal + balanceamento */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-surface-container border border-border flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono uppercase text-zinc-400">Seu Progresso em 2027</div>
            <div className="text-lg font-gamer font-bold text-white mt-0.5">
              {myBreakdown?.completedCount || 0} / {gridSize} Zerados
            </div>
            <div className="text-xs text-zinc-400 mt-0.5">
              {myBreakdown?.isComplete ? (
                <span className="text-emerald-400 font-bold">
                  Meta concluída! Multa R$ 0 • {myBreakdown.tickets} bilhetes no sorteio!
                </span>
              ) : (
                <span>
                  Multa atual se encerrar hoje:{' '}
                  <strong className="text-rose-300 font-mono">R$ {myBreakdown?.penalty || 0}</strong> •{' '}
                  <span className="text-amber-300 font-mono">{myBreakdown?.tickets || 0} bilhete(s)</span>
                </span>
              )}
            </div>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-surface border border-border flex flex-col items-center justify-center shrink-0">
            <span className="text-lg font-gamer font-extrabold text-emerald-400">
              {Math.round(((myBreakdown?.completedCount || 0) / gridSize) * 100)}%
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-container border border-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase text-zinc-400">
              Balanceamento entre Amigos
            </span>
            {balanceRules.allSatisfied ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                Grid Balanceado!
              </span>
            ) : (
              <span className="text-[11px] font-mono text-amber-300">
                Mín. {balanceRules.minPerFriend} de cada amigo
              </span>
            )}
          </div>

          {balanceRules.byFriend.length === 0 ? (
            <p className="text-xs text-zinc-500">
              Convide amigos para a pool e peça indicações para montar seu grid.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {balanceRules.byFriend.map((f) => (
                <span
                  key={f.uid}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
                    f.availableCount === 0
                      ? 'bg-surface border-border text-zinc-500'
                      : f.satisfied
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  }`}
                >
                  <span>{f.nickname}:</span>
                  <strong>
                    {f.selectedCount}/{f.targetMin}
                  </strong>
                  {f.availableCount > 0 && f.satisfied && <Check className="w-3 h-3" />}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* GRID DE 8 SLOTS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: gridSize }).map((_, idx) => {
          const slot = myGrid[idx];

          if (!slot) {
            return (
              <button
                key={`empty_${idx}`}
                type="button"
                disabled={locked}
                onClick={onOpenNominations}
                className={`min-h-[250px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-5 text-center transition-all ${
                  locked
                    ? 'border-border/40 bg-surface/20 text-zinc-600 cursor-not-allowed'
                    : 'border-border/80 hover:border-amber-500/50 bg-surface/40 hover:bg-amber-500/5 text-zinc-400 hover:text-amber-300 cursor-pointer'
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-surface border border-border flex items-center justify-center mb-3">
                  <Plus className="w-5 h-5" />
                </div>
                <div className="text-xs font-gamer font-bold uppercase tracking-wider">
                  Slot #{idx + 1}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">
                  {locked ? 'Vazio' : 'Escolher das indicações'}
                </div>
              </button>
            );
          }

          const vaultMatch = vaultGamesByNorm.get(normalizeTitle(slot.title));
          const alreadyFinishedInVault = vaultMatch && isFinished(vaultMatch.status, vaultMatch.dateFinished);

          return (
            <div
              key={`${slot.title}_${idx}`}
              className={`group relative rounded-2xl overflow-hidden border flex flex-col transition-all ${
                slot.completed
                  ? 'bg-emerald-950/25 border-emerald-500/50 shadow-[0_0_24px_rgba(16,185,129,0.14)]'
                  : slot.isMandatorySwap
                  ? 'bg-surface-container border-purple-500/45'
                  : 'bg-surface-container border-border hover:border-white/25'
              }`}
            >
              {/* Capa */}
              <div className="relative h-36 bg-zinc-900 overflow-hidden">
                {slot.imageUrl ? (
                  <img
                    src={slot.imageUrl}
                    alt={slot.title}
                    className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                      slot.completed ? 'brightness-90' : ''
                    }`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950">
                    <Gamepad2 className="w-10 h-10 text-zinc-700" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] font-mono font-bold text-zinc-200">
                    #{idx + 1}
                  </span>
                  {slot.isMandatorySwap && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-600/90 text-white text-[10px] font-bold">
                      <ArrowLeftRight className="w-2.5 h-2.5" />
                      Troca Obrigatória
                    </span>
                  )}
                  {!slot.isMandatorySwap && slot.isPrimaryNomination && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/95 text-black text-[10px] font-extrabold">
                      <Star className="w-2.5 h-2.5 fill-black" />
                      Principal
                    </span>
                  )}
                </div>

                {/* Check rápido (igual no HUB) */}
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => onCardCheckClick(idx, slot)}
                  className={`absolute top-2.5 right-2.5 p-2 rounded-xl border backdrop-blur-md transition-all cursor-pointer ${
                    slot.completed
                      ? 'bg-emerald-500 border-emerald-300 text-black shadow-[0_0_15px_rgba(16,185,129,0.7)]'
                      : 'bg-black/65 hover:bg-emerald-500/90 border-white/25 hover:border-emerald-300 text-white hover:text-black'
                  }`}
                  title={slot.completed ? 'Zerado! Clique para desmarcar' : 'Marcar como Zerado (salva nos Zerados do Vault)'}
                >
                  <Check className="w-4 h-4 stroke-[2.75]" />
                </button>

                <div className="absolute bottom-2.5 left-3 right-3">
                  <h3 className="text-sm font-gamer font-bold text-white leading-snug line-clamp-2 drop-shadow">
                    {slot.title}
                  </h3>
                </div>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-zinc-400 truncate">
                      Por <strong className="text-amber-300">{slot.nominatedByName}</strong>
                    </span>
                    {slot.completed && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-bold shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Zerado
                      </span>
                    )}
                  </div>

                  {slot.pitch && (
                    <p className="text-xs text-zinc-300/90 italic line-clamp-2 bg-surface/70 rounded-lg px-2.5 py-1.5 border border-border/50">
                      "{slot.pitch}"
                    </p>
                  )}

                  {!slot.completed && alreadyFinishedInVault && (
                    <button
                      type="button"
                      onClick={() => onSyncVaultCompleted(idx, vaultMatch.id)}
                      className="w-full py-1 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      Já tá Zerado no Vault! Sincronizar ✓
                    </button>
                  )}
                </div>

                {!locked && !slot.isMandatorySwap && (
                  <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-border/50">
                    {slot.isPrimaryNomination ? (
                      <>
                        <span className="text-[10px] font-mono text-amber-300/80">
                          Sai só com Veto ou Troca
                        </span>
                        <button
                          type="button"
                          disabled={actionBusy || vetoesLeft <= 0 || !slot.nominationId}
                          onClick={() => onVetoSlot?.(slot.nominationId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-[11px] font-bold disabled:opacity-35 transition-colors cursor-pointer"
                          title="Gastar 1 Veto para tirar esta Indicação Principal do grid"
                        >
                          <Ban className="w-3 h-3" />
                          Vetar ({vetoesLeft})
                        </button>
                      </>
                    ) : (
                      <div className="w-full flex justify-end">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => onRemoveFromGrid(slot)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 text-[11px] font-mono transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Tirar do Grid
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}