import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, Trophy, Dices, Coins, Sparkles, Ticket, Crown } from 'lucide-react';
import { calculateChallengePot, saveRaffleResult } from '../../services/challengeService';

const WHEEL_COLORS = [
  '#f59e0b',
  '#10b981',
  '#06b6d4',
  '#8b5cf6',
  '#ec4899',
  '#3b82f6',
  '#ef4444',
  '#14b8a6'
];

export default function PotRaffleModal({ challenge, isCreator, onClose }) {
  const potInfo = useMemo(() => calculateChallengePot(challenge), [challenge]);
  const eligibleEntries = useMemo(
    () => potInfo.participantBreakdown.filter((p) => p.tickets > 0),
    [potInfo]
  );

  // Expande os bilhetes em fatias proporcionais (cada participante ocupa arc proporcional aos tickets)
  const totalTickets = useMemo(
    () => eligibleEntries.reduce((acc, p) => acc + p.tickets, 0),
    [eligibleEntries]
  );

  const canvasRef = useRef(null);
  const rotationRef = useRef(0);
  const [spinning, setSpinning] = useState(false);
  const [drawResult, setDrawResult] = useState(challenge?.raffleResult || null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const radius = cx - 12;

    ctx.clearRect(0, 0, size, size);

    if (eligibleEntries.length === 0 || totalTickets === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#18181b';
      ctx.fill();
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#a1a1aa';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Nenhum bilhete ainda', cx, cy);
      return;
    }

    let startAngle = rotationRef.current;
    eligibleEntries.forEach((entry, idx) => {
      const sliceAngle = (entry.tickets / totalTickets) * Math.PI * 2;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = WHEEL_COLORS[idx % WHEEL_COLORS.length];
      ctx.fill();
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 4;
      const label = entry.nickname.length > 14 ? `${entry.nickname.slice(0, 12)}…` : entry.nickname;
      ctx.fillText(`${label} (${entry.tickets})`, radius - 14, 4);
      ctx.restore();

      startAngle = endAngle;
    });

    // Centro da roleta
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#09090b';
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();
  }, [eligibleEntries, totalTickets, spinning, drawResult]);

  if (typeof document === 'undefined') return null;

  const pickWeightedWinner = (pool) => {
    const sum = pool.reduce((acc, p) => acc + p.tickets, 0);
    let r = Math.random() * sum;
    for (const p of pool) {
      r -= p.tickets;
      if (r <= 0) return p;
    }
    return pool[pool.length - 1];
  };

  const handleSpin = () => {
    if (spinning || eligibleEntries.length === 0) return;
    setSpinning(true);

    const first = pickWeightedWinner(eligibleEntries);
    const remaining = eligibleEntries.filter((p) => p.uid !== first.uid);
    const second =
      challenge.prizeSplit === 'top_2_70_30' && remaining.length > 0
        ? pickWeightedWinner(remaining)
        : null;

    // Calcula ângulo alvo para o ponteiro (topo = -Math.PI / 2) cair no vencedor
    let accAngle = 0;
    let targetCenter = 0;
    for (const entry of eligibleEntries) {
      const slice = (entry.tickets / totalTickets) * Math.PI * 2;
      if (entry.uid === first.uid) {
        targetCenter = accAngle + slice / 2;
        break;
      }
      accAngle += slice;
    }

    const startRot = rotationRef.current;
    const extraSpins = Math.PI * 2 * (6 + Math.floor(Math.random() * 3));
    const finalAngle = -Math.PI / 2 - targetCenter;
    const normalizedDelta = ((finalAngle - startRot) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const totalDelta = extraSpins + normalizedDelta;
    const duration = 4200;
    const startTime = performance.now();

    const animate = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const easeOut = 1 - Math.pow(1 - t, 4);
      rotationRef.current = startRot + totalDelta * easeOut;

      // Redesenha
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const size = canvas.width;
        const cx = size / 2;
        const cy = size / 2;
        const radius = cx - 12;
        ctx.clearRect(0, 0, size, size);

        let a = rotationRef.current;
        eligibleEntries.forEach((entry, idx) => {
          const sliceAngle = (entry.tickets / totalTickets) * Math.PI * 2;
          const endAngle = a + sliceAngle;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, radius, a, endAngle);
          ctx.closePath();
          ctx.fillStyle = WHEEL_COLORS[idx % WHEEL_COLORS.length];
          ctx.fill();
          ctx.strokeStyle = '#09090b';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(a + sliceAngle / 2);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 12px sans-serif';
          ctx.shadowColor = 'rgba(0,0,0,0.85)';
          ctx.shadowBlur = 4;
          const label = entry.nickname.length > 14 ? `${entry.nickname.slice(0, 12)}…` : entry.nickname;
          ctx.fillText(`${label} (${entry.tickets})`, radius - 14, 4);
          ctx.restore();

          a = endAngle;
        });

        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.fillStyle = '#09090b';
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        setSpinning(false);
        const winners = second
          ? [
              { uid: first.uid, nickname: first.nickname, prize: Math.round(potInfo.totalPot * 0.7) },
              { uid: second.uid, nickname: second.nickname, prize: Math.round(potInfo.totalPot * 0.3) }
            ]
          : [{ uid: first.uid, nickname: first.nickname, prize: potInfo.totalPot }];

        const result = {
          drawnAt: new Date().toISOString(),
          totalPot: potInfo.totalPot,
          winners
        };
        setDrawResult(result);
        if (isCreator) {
          saveRaffleResult(challenge.id, result).catch(console.error);
        }
      }
    };

    requestAnimationFrame(animate);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-surface-container border border-amber-500/40 shadow-2xl text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 bg-gradient-to-r from-amber-500/15 to-orange-500/5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-gamer font-bold tracking-wide text-amber-200">
                Sorteio Oficial do Pote: {challenge.name}
              </h2>
              <p className="text-xs text-zinc-400">
                Pote atual: <strong className="text-amber-300">R$ {potInfo.totalPot}</strong> em Steam Gift Card
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-surface cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          {/* Roleta */}
          <div className="flex flex-col items-center">
            <div className="relative">
              {/* Ponteiro superior */}
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-amber-400 drop-shadow-[0_2px_6px_rgba(245,158,11,0.8)]" />
              <canvas ref={canvasRef} width={280} height={280} className="rounded-full" />
            </div>

            <button
              type="button"
              disabled={spinning || eligibleEntries.length === 0}
              onClick={handleSpin}
              className="mt-4 flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-gamer font-bold text-xs tracking-wider shadow-lg shadow-amber-500/25 disabled:opacity-40 transition-all cursor-pointer"
            >
              <Dices className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
              {spinning ? 'Sorteando...' : 'Girar Roleta do Pote'}
            </button>
            {!isCreator && (
              <span className="mt-1.5 text-[10px] font-mono text-zinc-500 text-center">
                Modo simulação (apenas o criador salva o resultado oficial)
              </span>
            )}
          </div>

          {/* Bilhetes e Vencedor */}
          <div className="space-y-4">
            {drawResult && drawResult.winners?.length > 0 && (
              <div className="p-4 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 border border-amber-400/50 space-y-2">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-gamer font-bold uppercase tracking-wider">
                  <Crown className="w-4 h-4" />
                  Resultado do Sorteio
                </div>
                {drawResult.winners.map((w, idx) => (
                  <div key={w.uid} className="flex items-center justify-between text-sm">
                    <span className="font-bold text-white">
                      {idx + 1}º {w.nickname}
                    </span>
                    <span className="font-mono font-bold text-emerald-300">
                      R$ {w.prize} Steam
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-zinc-400 uppercase">
                <span className="flex items-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5 text-amber-400" />
                  Bilhetes na Roleta
                </span>
                <span>Total: {totalTickets}</span>
              </div>

              <div className="space-y-1.5 max-h-52 overflow-y-auto custom-scrollbar pr-1">
                {potInfo.participantBreakdown.map((p) => {
                  const chance = totalTickets > 0 ? Math.round((p.tickets / totalTickets) * 100) : 0;
                  return (
                    <div
                      key={p.uid}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-surface border border-border/70 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate flex items-center gap-1.5">
                          <span>{p.nickname}</span>
                          {p.isComplete && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono">
                              8/8
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-zinc-400 font-mono">
                          {p.completedCount}/{potInfo.gridSize} zerados
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-amber-300 font-bold">{p.tickets} bilhete(s)</div>
                        <div className="text-[10px] text-zinc-500">{chance}% chance</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-surface/80 border border-border/60 text-[11px] text-zinc-400 flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Entrada R$ {potInfo.entryFee} + R$ {potInfo.penaltyPerMissing} por jogo não zerado.
                {challenge.prizeSplit === 'top_2_70_30' ? ' Divisão 70% / 30%.' : ' 100% pro 1º sorteado.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}