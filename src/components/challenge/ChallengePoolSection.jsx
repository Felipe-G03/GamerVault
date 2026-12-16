import React, { useState } from 'react';
import {
  UserPlus,
  Plus,
  Ticket,
  Trash2,
  ChevronDown,
  ChevronUp,
  CheckCircle2
} from 'lucide-react';

export default function ChallengePoolSection({
  activeChallenge,
  user,
  potInfo,
  gridSize = 8,
  locked = false,
  isCreator = false,
  actionBusy = false,
  friendsNotInPool = [],
  onAddFriend,
  onOpenNominate,
  onRemoveParticipant
}) {
  const [expandedFriendUid, setExpandedFriendUid] = useState(null);
  const [confirmRemoveUid, setConfirmRemoveUid] = useState(null);

  return (
    <div className="space-y-5">
      {!locked && friendsNotInPool.length > 0 && (
        <div className="p-4 rounded-2xl bg-surface-container border border-border space-y-3">
          <div className="flex items-center gap-2 text-xs font-gamer font-bold uppercase tracking-wider text-cyan-300">
            <UserPlus className="w-4 h-4" />
            Adicionar Amigos do GamerVault nesta Pool
          </div>
          <div className="flex flex-wrap gap-2">
            {friendsNotInPool.map((fp) => (
              <button
                key={fp.id}
                type="button"
                disabled={actionBusy}
                onClick={() => onAddFriend(fp.id)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface hover:bg-cyan-500/15 border border-border hover:border-cyan-500/40 text-xs font-bold text-zinc-200 hover:text-cyan-300 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {fp.nickname || fp.email}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {potInfo.participantBreakdown.map((p, index) => {
          const pData = activeChallenge.participants?.[p.uid];
          const pGrid = Array.isArray(pData?.grid) ? pData.grid : [];
          const isExpanded = expandedFriendUid === p.uid;
          const pct = Math.round((p.completedCount / gridSize) * 100);

          return (
            <div key={p.uid} className="rounded-2xl bg-surface-container border border-border overflow-hidden">
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-gamer font-extrabold text-sm text-white border shrink-0"
                    style={{ borderColor: `${p.auraColor}80`, backgroundColor: `${p.auraColor}22` }}
                  >
                    #{index + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-gamer font-bold text-white truncate">{p.nickname}</span>
                      {p.uid === user?.uid && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono">
                          Você
                        </span>
                      )}
                      {p.isComplete && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold">
                          8/8 COMPLETO
                        </span>
                      )}
                      {p.wasSwappedTarget && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-mono">
                          Já sofreu Troca
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-[11px] font-mono text-zinc-400">
                      <span>Grid: {p.gridCount}/{gridSize}</span>
                      <span>•</span>
                      <span className="text-emerald-300">Zerados: {p.completedCount}/{gridSize}</span>
                      <span>•</span>
                      <span className="text-amber-300 inline-flex items-center gap-1">
                        <Ticket className="w-3 h-3" />
                        {p.tickets} bilhete(s)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right font-mono">
                    <div className="text-xs text-zinc-400">Contribuição atual</div>
                    <div className="text-sm font-bold text-white">
                      R$ {p.totalContribution}{' '}
                      <span className={`text-[11px] ${p.penalty > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        ({p.penalty > 0 ? `+R$ ${p.penalty} multa` : 'isento'})
                      </span>
                    </div>
                  </div>

                  {!locked && p.uid !== user?.uid && (
                    <button
                      type="button"
                      onClick={() => onOpenNominate(p.uid)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-gamer font-bold cursor-pointer"
                    >
                      Indicar
                    </button>
                  )}

                  {isCreator && p.uid !== user?.uid && (
                    confirmRemoveUid === p.uid ? (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-500/20 border border-rose-500/50">
                        <span className="text-[11px] font-bold text-rose-200">Tirar?</span>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => {
                            setConfirmRemoveUid(null);
                            onRemoveParticipant(p.uid);
                          }}
                          className="px-2 py-0.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Sim
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveUid(null)}
                          className="px-2 py-0.5 rounded-lg bg-surface hover:bg-white/10 text-zinc-300 text-[11px] font-bold cursor-pointer"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => setConfirmRemoveUid(p.uid)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-gamer font-bold transition-colors cursor-pointer"
                        title="Remover participante da pool (apenas criador)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remover
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => setExpandedFriendUid(isExpanded ? null : p.uid)}
                    className="p-2 rounded-xl bg-surface hover:bg-white/10 text-zinc-300 cursor-pointer"
                    title="Ver grid deste participante"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="h-1.5 w-full bg-surface">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>

              {isExpanded && (
                <div className="p-4 bg-black/25 border-t border-border/60">
                  {pGrid.length === 0 ? (
                    <p className="text-xs text-zinc-500">Ainda não adicionou jogos ao grid.</p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {pGrid.map((g, i) => (
                        <div
                          key={`${g.title}_${i}`}
                          className={`p-2.5 rounded-xl border text-xs ${
                            g.completed ? 'bg-emerald-500/15 border-emerald-500/40' : 'bg-surface border-border/70'
                          }`}
                        >
                          <div className="font-bold text-white truncate flex items-center justify-between gap-1">
                            <span className="truncate">{g.title}</span>
                            {g.completed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          </div>
                          <div className="text-[10px] font-mono text-zinc-400 mt-0.5 truncate">
                            Por {g.nominatedByName}
                            {g.isMandatorySwap ? ' • Troca' : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}