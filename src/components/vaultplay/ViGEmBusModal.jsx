import React from 'react';
import { X, ExternalLink, ShieldCheck, Download, CheckCircle2, Cpu, AlertTriangle, Layers } from 'lucide-react';

export default function ViGEmBusModal({ onClose }) {
  const downloadUrl = 'https://github.com/nefarius/ViGEmBus/releases/latest';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-page-enter">
      <div className="relative w-full max-w-2xl bg-surface-low border border-border/80 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border bg-surface-default/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-accent-subtle/70 border border-accent/40 text-accent-bright">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-gamer font-bold text-lg text-white">
                Driver ViGEmBus: O Motor do VaultPlay Together
              </h3>
              <p className="text-xs text-zinc-400 font-sans">
                Emulação de controles virtuais Xbox 360 & DualShock no Windows
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-surface hover:bg-surface-high border border-border text-zinc-400 hover:text-white transition-all cursor-pointer"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm font-sans text-zinc-300">
          {/* O que é */}
          <div className="p-4 rounded-xl bg-surface-default border border-border space-y-2">
            <div className="flex items-center gap-2 text-accent-bright font-gamer font-bold text-sm">
              <ShieldCheck className="w-4 h-4" />
              <span>Por que este driver é necessário no Host (Seu PC)?</span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Jogos locais de PC (como <i>Cuphead, Overcooked, It Takes Two, Street Fighter</i>) procuram portas USB para saber se há um <strong>Player 2, 3 ou 4</strong>.
            </p>
            <p className="text-xs text-zinc-300 leading-relaxed">
              O <strong>ViGEmBus</strong> (Virtual Gamepad Emulation Bus) é um driver de kernel para Windows 100% gratuito e de código aberto mantido pelo projeto Nefarius. Ele é exatamente o mesmo driver oficial utilizado pelo <strong>Parsec, DS4Windows, Chiaki e Moonlight</strong>.
            </p>
          </div>

          {/* Como funciona o fluxo */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-widest text-zinc-400">
              Fluxo em 3 Etapas Simples:
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-surface-default/70 border border-border flex flex-col gap-1.5">
                <span className="text-xs font-mono font-bold text-cyan-400">1. Instalação Única</span>
                <p className="text-[11px] text-zinc-400">
                  Instale o ViGEmBus apenas uma vez no PC que vai hospedar os jogos (Host).
                </p>
              </div>

              <div className="p-3 rounded-xl bg-surface-default/70 border border-border flex flex-col gap-1.5">
                <span className="text-xs font-mono font-bold text-accent-bright">2. Seus Amigos Entram</span>
                <p className="text-[11px] text-zinc-400">
                  Seus amigos <strong>NÃO</strong> precisam instalar driver nenhum! Eles conectam pelo GamerVault apenas com o controle plugado.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-surface-default/70 border border-border flex flex-col gap-1.5">
                <span className="text-xs font-mono font-bold text-amber-400">3. Jogatina Instantânea</span>
                <p className="text-[11px] text-zinc-400">
                  Ao pressionarem os botões, o Windows injeta como um controle físico no jogo.
                </p>
              </div>
            </div>
          </div>

          {/* Segurança & Licença */}
          <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-start gap-3 text-xs text-emerald-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-medium mb-0.5">Assinado Digitalmente pela Microsoft & Seguro</strong>
              O driver é assinado com certificado oficial de hardware da Microsoft, não aciona antivírus e tem código fonte aberto para auditoria pública no GitHub.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-5 border-t border-border bg-surface-default/50">
          <span className="text-xs font-mono text-zinc-400">
            Versão Recomendada: v1.22.0+ (x64)
          </span>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface hover:bg-surface-high border border-border text-xs font-mono text-zinc-300 transition-all cursor-pointer flex-1 sm:flex-none"
            >
              Entendido
            </button>

            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-accent-bright hover:bg-accent-bright/90 text-black font-gamer font-bold text-xs tracking-wider transition-all shadow-[0_0_15px_var(--accent-glow)] active-press cursor-pointer flex-1 sm:flex-none"
            >
              <Download className="w-4 h-4" />
              <span>Baixar ViGEmBus no GitHub</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
