import React, { useState } from 'react';
import {
  Trophy,
  Coins,
  Plus,
  Send,
  Lock,
  Unlock,
  Copy,
  Check,
  Users,
  Dices,
  Calendar,
  Trash2
} from 'lucide-react';

export default function ChallengeHeroBanner({
  challenges = [],
  activeChallenge,
  potInfo,
  locked,
  daysLeft,
  isCreator,
  actionBusy,
  onSelectChallengeId,
  onToggleLock,
  onDeletePool,
  onOpenCreateJoin,
  onOpenRaffle,
  onOpenNominate
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!activeChallenge) return null;

  const handleCopyCode = () => {
    if (!activeChallenge.code) return;
    navigator.clipboard?.writeText(activeChallenge.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#191307] via-surface-container to-[#0c1614] border border-amber-500/35 p-5 sm:p-6 shadow-2xl">
      <div className="absolute -top-24 right-10 w-64 h-64 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        {/* Esquerda: Título, Pool Selector, Status & Código */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {challenges.length > 1 ? (
              <select
                value={activeChallenge.id}
                onChange={(e) => onSelectChallengeId?.(e.target.value)}
                className="bg-surface border border-amber-500/40 rounded-xl px-3 py-1.5 text-sm font-gamer font-bold text-amber-200 focus:outline-none cursor-pointer"
              >
                {challenges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            ) : (
              <h2 className="text-2xl sm:text-3xl font-gamer font-extrabold tracking-wide text-white flex items-center gap-2.5">
                <Trophy className="w-7 h-7 text-amber-400" />
                {activeChallenge.name}
              </h2>
            )}

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${
                locked
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
              }`}
            >
              {locked ? <Lock className="w-3 h-3" /> : <Calendar className="w-3 h-3" />}
              {locked
                ? 'Grids Travados • Valendo!'
                : daysLeft !== null && daysLeft >= 0
                ? `Montagem • ${daysLeft}d até ${activeChallenge.deadline.split('-').reverse().join('/')}`
                : `Prazo: ${activeChallenge.deadline}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface/90 hover:bg-white/10 border border-border text-zinc-200 font-mono transition-colors cursor-pointer"
              title="Copiar código de convite da pool"
            >
              <span className="text-zinc-400">Código:</span>
              <strong className="text-amber-300 tracking-wider">{activeChallenge.code}</strong>
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-zinc-400" />
              )}
            </button>

            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface/60 border border-border/60 text-zinc-300 font-mono">
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              {potInfo.participantBreakdown.length} participante(s)
            </span>

            {isCreator && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={onToggleLock}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface/80 hover:bg-white/10 border border-border text-zinc-300 hover:text-white font-mono transition-colors cursor-pointer"
                title="Criador pode travar ou destravar os grids manualmente"
              >
                {activeChallenge.locked ? (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-amber-400" />
                    Destravar Grids
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-emerald-400" />
                    Travar Grids Agora
                  </>
                )}
              </button>
            )}

            {isCreator && (
              confirmDelete ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-500/20 border border-rose-500/50">
                  <span className="text-[11px] font-bold text-rose-200">Excluir mesmo?</span>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => {
                      setConfirmDelete(false);
                      onDeletePool?.();
                    }}
                    className="px-2 py-0.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Sim
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-0.5 rounded-lg bg-surface hover:bg-white/10 text-zinc-300 text-[11px] font-bold cursor-pointer"
                  >
                    Não
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-mono transition-colors cursor-pointer"
                  title="Excluir esta pool permanentemente"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Excluir Pool
                </button>
              )
            )}

            <button
              type="button"
              onClick={onOpenCreateJoin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface/60 hover:bg-white/10 border border-border/70 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Nova / Entrar
            </button>
          </div>
        </div>

        {/* Direita: CARD DE DESTAQUE DO POTE ATUAL */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="px-5 py-3.5 rounded-2xl bg-gradient-to-br from-amber-500/20 via-amber-500/10 to-orange-500/15 border border-amber-400/50 shadow-[0_0_30px_rgba(245,158,11,0.18)] flex items-center gap-4">
            <div className="p-2.5 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300">
              <Coins className="w-7 h-7" />
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-amber-200/80">
                Pote Atual • Steam Gift Card
              </div>
              <div className="text-2xl sm:text-3xl font-gamer font-extrabold text-amber-300 leading-tight">
                R$ {potInfo.totalPot}
              </div>
              <div className="text-[11px] font-mono text-zinc-300/90 mt-0.5">
                Base R$ {potInfo.basePot} + Pendentes R$ {potInfo.penaltyPot}
              </div>
            </div>
          </div>

          <div className="flex sm:flex-col gap-2">
            <button
              type="button"
              onClick={onOpenRaffle}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-gamer font-bold text-xs tracking-wide shadow-md shadow-amber-500/20 transition-all cursor-pointer"
            >
              <Dices className="w-4 h-4" />
              Sorteio do Pote
            </button>
            {!locked && (
              <button
                type="button"
                onClick={onOpenNominate}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-gamer font-bold text-xs tracking-wide transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Indicar Jogo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}