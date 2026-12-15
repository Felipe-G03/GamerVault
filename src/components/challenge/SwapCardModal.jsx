import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowLeftRight, ShieldAlert, Lock, Loader2, Gamepad2, Sparkles } from 'lucide-react';
import { executeSwapCard } from '../../services/challengeService';

export default function SwapCardModal({ challenge, currentUser, onClose }) {
  const me = challenge?.participants?.[currentUser?.uid];
  const myGrid = Array.isArray(me?.grid) ? me.grid : [];

  const eligibleFriends = useMemo(() => {
    const obj = challenge?.participants || {};
    return (challenge?.participantIds || Object.keys(obj))
      .filter((uid) => uid !== currentUser?.uid)
      .map((uid) => obj[uid])
      .filter((p) => p && !p.wasSwappedTarget && Array.isArray(p.grid) && p.grid.some((g) => !g.isMandatorySwap));
  }, [challenge, currentUser]);

  const [mySlotIndex, setMySlotIndex] = useState(null);
  const [targetUid, setTargetUid] = useState(eligibleFriends[0]?.uid || '');
  const [targetSlotIndex, setTargetSlotIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (typeof document === 'undefined') return null;

  const targetFriend = eligibleFriends.find((f) => f.uid === targetUid);
  const targetGrid = Array.isArray(targetFriend?.grid) ? targetFriend.grid : [];

  const handleConfirmSwap = async () => {
    setError('');
    if (mySlotIndex === null || !targetUid || targetSlotIndex === null) {
      setError('Escolha 1 jogo do seu grid e 1 jogo do grid do amigo.');
      return;
    }
    setLoading(true);
    try {
      await executeSwapCard(challenge.id, currentUser.uid, mySlotIndex, targetUid, targetSlotIndex);
      onClose();
    } catch (err) {
      setError(err.message || 'Erro ao executar a Carta Troca.');
    } finally {
      setLoading(false);
    }
  };

  const mySelected = mySlotIndex !== null ? myGrid[mySlotIndex] : null;
  const targetSelected = targetSlotIndex !== null ? targetGrid[targetSlotIndex] : null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-surface-container border border-purple-500/40 shadow-2xl text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 shrink-0 bg-gradient-to-r from-purple-500/10 to-fuchsia-500/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-500/20 border border-purple-500/40 text-purple-300">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-gamer font-bold tracking-wide text-purple-200">
                Carta Troca / Roubo (Uso Único)
              </h2>
              <p className="text-xs text-zinc-400">
                Troque 1 jogo do seu grid com 1 jogo de um amigo. Ambos viram obrigatórios!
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

        <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar">
          <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 text-xs text-purple-200 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
            <span>
              Regras da Troca: cada amigo só pode ser alvo de <strong>1 troca</strong> na pool inteira.
              Os jogos trocados entram como <strong>obrigatórios</strong> (não podem ser vetados nem removidos) e o sistema valida se nenhum dos dois já zerou/dropou o jogo.
            </span>
          </div>

          {eligibleFriends.length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-surface border border-border text-zinc-400 text-sm">
              Nenhum amigo disponível para troca no momento (precisam ter pelo menos 1 jogo no grid e ainda não terem sido alvo de outra troca).
            </div>
          ) : myGrid.filter((g) => !g.isMandatorySwap).length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-surface border border-border text-zinc-400 text-sm">
              Adicione pelo menos 1 jogo ao seu grid antes de usar a Carta Troca.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Coluna 1: Seu Grid */}
              <div className="space-y-2.5">
                <div className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  1. Escolha qual jogo seu vai enviar
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                  {myGrid.map((g, idx) => {
                    const locked = Boolean(g.isMandatorySwap);
                    const selected = mySlotIndex === idx;
                    return (
                      <button
                        key={`${g.title}_${idx}`}
                        type="button"
                        disabled={locked}
                        onClick={() => setMySlotIndex(idx)}
                        className={`w-full flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all ${
                          locked
                            ? 'bg-surface/40 border-border opacity-50 cursor-not-allowed'
                            : selected
                            ? 'bg-purple-500/20 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.25)] cursor-pointer'
                            : 'bg-surface border-border hover:border-white/25 cursor-pointer'
                        }`}
                      >
                        {g.imageUrl ? (
                          <img src={g.imageUrl} alt={g.title} className="w-12 h-9 rounded-lg object-cover shrink-0" />
                        ) : (
                          <div className="w-12 h-9 rounded-lg bg-zinc-900 flex items-center justify-center shrink-0">
                            <Gamepad2 className="w-4 h-4 text-zinc-600" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-white truncate">{g.title}</div>
                          <div className="text-[10px] text-zinc-400 truncate">
                            Indicado por {g.nominatedByName}
                          </div>
                        </div>
                        {locked && <Lock className="w-3.5 h-3.5 text-purple-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Coluna 2: Grid do Amigo */}
              <div className="space-y-2.5">
                <div className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  2. Escolha o amigo e o jogo que quer roubar
                </div>
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {eligibleFriends.map((f) => (
                    <button
                      key={f.uid}
                      type="button"
                      onClick={() => {
                        setTargetUid(f.uid);
                        setTargetSlotIndex(null);
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                        targetUid === f.uid
                          ? 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-200'
                          : 'bg-surface border-border text-zinc-400 hover:text-white'
                      }`}
                    >
                      {f.nickname}
                    </button>
                  ))}
                </div>
                <div className="space-y-2 max-h-52 overflow-y-auto custom-scrollbar pr-1">
                  {targetGrid.map((g, idx) => {
                    const locked = Boolean(g.isMandatorySwap);
                    const selected = targetSlotIndex === idx;
                    return (
                      <button
                        key={`${g.title}_${idx}`}
                        type="button"
                        disabled={locked}
                        onClick={() => setTargetSlotIndex(idx)}
                        className={`w-full flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all ${
                          locked
                            ? 'bg-surface/40 border-border opacity-50 cursor-not-allowed'
                            : selected
                            ? 'bg-fuchsia-500/20 border-fuchsia-400 shadow-[0_0_15px_rgba(217,70,239,0.25)] cursor-pointer'
                            : 'bg-surface border-border hover:border-white/25 cursor-pointer'
                        }`}
                      >
                        {g.imageUrl ? (
                          <img src={g.imageUrl} alt={g.title} className="w-12 h-9 rounded-lg object-cover shrink-0" />
                        ) : (
                          <div className="w-12 h-9 rounded-lg bg-zinc-900 flex items-center justify-center shrink-0">
                            <Gamepad2 className="w-4 h-4 text-zinc-600" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-white truncate">{g.title}</div>
                          <div className="text-[10px] text-zinc-400 truncate">
                            Indicado por {g.nominatedByName}
                          </div>
                        </div>
                        {locked && <Lock className="w-3.5 h-3.5 text-fuchsia-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Preview da troca */}
          {mySelected && targetSelected && (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-purple-500/15 via-surface to-fuchsia-500/15 border border-purple-500/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="text-center sm:text-left">
                <span className="text-zinc-400 block text-[10px] uppercase font-mono">Você envia</span>
                <strong className="text-white">{mySelected.title}</strong>
              </div>
              <ArrowLeftRight className="w-5 h-5 text-purple-400 shrink-0" />
              <div className="text-center sm:text-right">
                <span className="text-zinc-400 block text-[10px] uppercase font-mono">
                  Você recebe de {targetFriend?.nickname}
                </span>
                <strong className="text-fuchsia-300">{targetSelected.title}</strong>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface hover:bg-white/10 text-xs font-bold text-zinc-300 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={loading || !mySelected || !targetSelected}
              onClick={handleConfirmSwap}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 hover:from-purple-400 hover:to-fuchsia-400 text-white font-gamer font-bold text-xs tracking-wide disabled:opacity-40 transition-all cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Confirmar Troca Irreversível
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}