import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Trophy, Plus, KeyRound, Coins, Calendar, Sparkles, Loader2 } from 'lucide-react';
import { createChallengePool, joinChallengeByCode } from '../../services/challengeService';

export default function CreateJoinPoolModal({ user, profile, onClose, onSuccess }) {
  const [mode, setMode] = useState('create'); // 'create' | 'join'
  const [name, setName] = useState('Desafio 2027');
  const [deadline, setDeadline] = useState('2026-12-31');
  const [entryFee, setEntryFee] = useState(20);
  const [penaltyPerMissing, setPenaltyPerMissing] = useState(10);
  const [raffleMode, setRaffleMode] = useState('weighted_tickets');
  const [prizeSplit, setPrizeSplit] = useState('winner_takes_all');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (typeof document === 'undefined') return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'create') {
        const created = await createChallengePool(user, profile, {
          name,
          year: 2027,
          deadline,
          gridSize: 8,
          maxNominationsPerFriend: 4,
          maxVetoes: 2,
          maxSwaps: 1,
          entryFee: Number(entryFee) || 0,
          penaltyPerMissing: Number(penaltyPerMissing) || 0,
          raffleMode,
          prizeSplit
        });
        onSuccess?.(created.id);
        onClose();
      } else {
        const joined = await joinChallengeByCode(inviteCode, user, profile);
        onSuccess?.(joined.id);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Erro ao processar solicitação.');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl bg-surface-container border border-border shadow-2xl p-6 text-white space-y-5 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-gamer font-bold tracking-wide">
                Pool do Desafio 2027
              </h2>
              <p className="text-xs text-zinc-400">
                Crie uma pool fechada ou entre com código de convite
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-surface transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Seletor Criar vs Entrar */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface border border-border/60">
          <button
            type="button"
            onClick={() => { setMode('create'); setError(''); }}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-gamer font-bold transition-all cursor-pointer ${
              mode === 'create'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            Criar Nova Pool
          </button>
          <button
            type="button"
            onClick={() => { setMode('join'); setError(''); }}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-gamer font-bold transition-all cursor-pointer ${
              mode === 'join'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            Entrar com Código
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'create' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    Nome do Desafio
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Desafio 2027"
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-border focus:border-amber-500/60 focus:outline-none text-sm text-white"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    Prazo p/ Fechar Grid
                  </label>
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-border focus:border-amber-500/60 focus:outline-none text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                    Entrada (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={entryFee}
                    onChange={(e) => setEntryFee(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-border focus:border-amber-500/60 focus:outline-none text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    <Coins className="w-3.5 h-3.5 text-rose-400" />
                    Por Jogo Não Zerado (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={penaltyPerMissing}
                    onChange={(e) => setPenaltyPerMissing(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-border focus:border-amber-500/60 focus:outline-none text-sm text-white font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  Regra dos Bilhetes no Sorteio
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRaffleMode('weighted_tickets')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      raffleMode === 'weighted_tickets'
                        ? 'bg-amber-500/15 border-amber-500/50 text-white'
                        : 'bg-surface border-border text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="text-xs font-gamer font-bold text-amber-300">Bilhetes + Bônus 2x</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      1 bilhete por jogo zerado. Quem fecha 8/8 ganha 16 bilhetes.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRaffleMode('only_completed')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      raffleMode === 'only_completed'
                        ? 'bg-amber-500/15 border-amber-500/50 text-white'
                        : 'bg-surface border-border text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="text-xs font-gamer font-bold text-amber-300">Exclusivo 8/8</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      Só entra no sorteio quem zerar os 8 (fallback por bilhetes).
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  Divisão do Prêmio (Gift Card Steam)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPrizeSplit('winner_takes_all')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      prizeSplit === 'winner_takes_all'
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-surface border-border text-zinc-400 hover:text-white'
                    }`}
                  >
                    100% pro 1º Sorteado
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrizeSplit('top_2_70_30')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      prizeSplit === 'top_2_70_30'
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-surface border-border text-zinc-400 hover:text-white'
                    }`}
                  >
                    70% (1º) / 30% (2º)
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-surface/80 border border-border/60 text-[11px] text-zinc-400 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Regras fixas: Grid de 8 jogos • 4 indicações por amigo • 2 Vetos • 1 Carta Troca.</span>
              </div>
            </>
          ) : (
            <div className="space-y-3 py-2">
              <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                Código da Pool (ex: D27X9K)
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="D27XXXX"
                maxLength={10}
                className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:border-emerald-500/60 focus:outline-none text-center text-xl font-mono font-bold tracking-[0.25em] text-emerald-300 uppercase"
              />
              <p className="text-xs text-zinc-400 text-center">
                Peça o código para quem criou a Pool do Desafio 2027.
              </p>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface hover:bg-white/10 text-xs font-bold text-zinc-300 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-gamer font-bold text-xs tracking-wide shadow-lg shadow-amber-500/20 disabled:opacity-50 transition-all cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'create' ? 'Criar Pool 2027' : 'Entrar na Pool'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}