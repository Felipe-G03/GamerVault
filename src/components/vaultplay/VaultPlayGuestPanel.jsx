import React, { useState, useEffect, useRef } from 'react';
import {
  Gamepad2,
  LogIn,
  Radio,
  Activity,
  CheckCircle2,
  AlertCircle,
  Maximize2,
  Minimize2,
  LogOut,
  Sliders,
  Sparkles,
  Zap,
  Volume2,
  VolumeX,
  Keyboard,
  Info
} from 'lucide-react';
import { joinVaultPlaySession, packGamepadInput } from '../../services/vaultPlayService';
import { connectViewerWebRTC } from '../../services/vaultCastWebRTC';
import { useGamepadState } from '../../utils/gamepadManager';

export default function VaultPlayGuestPanel({
  user,
  profile,
  onGoToTester,
  initialRoomCode = ''
}) {
  const [roomCode, setRoomCode] = useState(initialRoomCode || '');
  const [isJoining, setIsJoining] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [connectedSession, setConnectedSession] = useState(null);
  const [assignedSlot, setAssignedSlot] = useState(null);
  const [connectionState, setConnectionState] = useState('idle');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activePadName, setActivePadName] = useState(null);
  const [keyboardFallback, setKeyboardFallback] = useState(false);
  const [showFullscreenBanner, setShowFullscreenBanner] = useState(true);

  const viewerVideoRef = useRef(null);
  const viewerControllerRef = useRef(null);
  const inputLoopRef = useRef(null);
  const containerRef = useRef(null);
  const keysDownRef = useRef(new Set());

  const { connectedPads, activePad } = useGamepadState();

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode);
    }
  }, [initialRoomCode]);

  // Escuta atalhos de teclado (F11 para Tela Cheia e emulação de teclado)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F11') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (keyboardFallback && connectedSession) {
        keysDownRef.current.add(e.code);
      }
    };

    const handleKeyUp = (e) => {
      if (keyboardFallback) {
        keysDownRef.current.delete(e.code);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [keyboardFallback, connectedSession]);

  // Monitora mudanças de Fullscreen do navegador
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Encerra a conexão do espectador se desmontar
  useEffect(() => {
    return () => {
      handleDisconnect();
    };
  }, []);

  // Loop contínuo de envio de comandos de Gamepad via DataChannel WebRTC a 60 FPS
  useEffect(() => {
    if (!connectedSession || !viewerControllerRef.current) return;

    let isRunning = true;
    const sendLoop = () => {
      if (!isRunning) return;

      const raw = navigator.getGamepads ? navigator.getGamepads() : [];
      // Procura qualquer controle conectado na máquina (evita falha se o controle estiver no slot 1, 2 ou 3)
      const pad = Array.from(raw).find(p => p && p.connected);

      if (pad) {
        if (!activePadName || activePadName !== pad.id) {
          setActivePadName(pad.id);
        }

        const buttons = [];
        for (let i = 0; i < 17; i++) {
          const btn = pad.buttons[i];
          buttons[i] = btn ? (btn.pressed || btn.value > 0.5) : false;
        }

        const packed = packGamepadInput(assignedSlot || 2, {
          buttons,
          axes: {
            lx: pad.axes[0] || 0,
            ly: pad.axes[1] || 0,
            rx: pad.axes[2] || 0,
            ry: pad.axes[3] || 0,
          },
          triggerValues: {
            lt: pad.buttons[6]?.value || 0,
            rt: pad.buttons[7]?.value || 0
          }
        });

        viewerControllerRef.current?.sendGamepadInput?.(packed);
      } else if (keyboardFallback) {
        // Fallback: emulação de controle por teclado caso o amigo não tenha controle físico conectado
        const keys = keysDownRef.current;
        const buttons = new Array(17).fill(false);
        let lx = 0;
        let ly = 0;

        // Analógico Esquerdo: W, A, S, D ou Setas
        if (keys.has('KeyW') || keys.has('ArrowUp')) ly -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) ly += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) lx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) lx += 1;

        // Botões de Ação
        buttons[0] = keys.has('Space') || keys.has('KeyK'); // A
        buttons[1] = keys.has('ShiftLeft') || keys.has('KeyL'); // B
        buttons[2] = keys.has('KeyJ'); // X
        buttons[3] = keys.has('KeyI'); // Y
        buttons[4] = keys.has('KeyQ'); // LB
        buttons[5] = keys.has('KeyE'); // RB
        buttons[8] = keys.has('Backspace'); // BACK / SELECT
        buttons[9] = keys.has('Enter'); // START

        const packed = packGamepadInput(assignedSlot || 2, {
          buttons,
          axes: { lx, ly, rx: 0, ry: 0 },
          triggerValues: { lt: 0, rt: 0 }
        });

        viewerControllerRef.current?.sendGamepadInput?.(packed);
      }

      inputLoopRef.current = requestAnimationFrame(sendLoop);
    };

    inputLoopRef.current = requestAnimationFrame(sendLoop);

    return () => {
      isRunning = false;
      if (inputLoopRef.current) cancelAnimationFrame(inputLoopRef.current);
    };
  }, [connectedSession, assignedSlot, keyboardFallback, activePadName]);

  // Conectar na Sala
  const handleJoin = async (e) => {
    e?.preventDefault();
    if (!roomCode.trim()) return;

    setIsJoining(true);
    setErrorMessage(null);

    try {
      const res = await joinVaultPlaySession({
        roomCodeOrId: roomCode.trim(),
        guestUser: user,
        profile,
      });

      if (!res.success) {
        setErrorMessage(res.error || 'Não foi possível encontrar ou entrar nesta sala.');
        setIsJoining(false);
        return;
      }

      setConnectedSession(res.sessionData);
      setAssignedSlot(res.slotAssigned);

      const castId = res.sessionData.castId || res.sessionDocId;

      // Conexão WebRTC Real
      const controller = connectViewerWebRTC({
        castId,
        userId: user?.uid,
        onRemoteStream: (stream) => {
          if (viewerVideoRef.current) {
            viewerVideoRef.current.srcObject = stream;
            viewerVideoRef.current.play().catch(e => console.warn('Erro ao reproduzir stream remoto:', e));
          }
        },
        onConnectionStateChange: (state) => {
          setConnectionState(state);
        }
      });

      viewerControllerRef.current = controller;
    } catch (err) {
      setErrorMessage(err.message || 'Erro inesperado ao conectar.');
    } finally {
      setIsJoining(false);
    }
  };

  const handleDisconnect = () => {
    if (viewerControllerRef.current) {
      try { viewerControllerRef.current.disconnect(); } catch (_) {}
      viewerControllerRef.current = null;
    }

    if (viewerVideoRef.current) {
      try {
        viewerVideoRef.current.pause();
        viewerVideoRef.current.srcObject = null;
      } catch (_) {}
    }

    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }

    setConnectedSession(null);
    setAssignedSlot(null);
    setConnectionState('idle');
    setIsFullscreen(false);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().then(() => {
        setIsFullscreen(true);
      }).catch((err) => {
        console.warn('Erro ao entrar em tela cheia:', err);
      });
    } else {
      document.exitFullscreen?.().then(() => {
        setIsFullscreen(false);
      }).catch(() => {});
    }
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {!connectedSession ? (
        /* Tela de Entrada (Código da Sala) */
        <div className="max-w-xl mx-auto w-full p-6 sm:p-8 rounded-3xl bg-surface-default/90 border border-border shadow-[0_12px_40px_rgba(0,0,0,0.5)] space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 mx-auto flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.3)]">
              <LogIn className="w-6 h-6" />
            </div>
            <h3 className="font-gamer font-bold text-xl text-white">
              Entrar em uma Sessão VaultPlay Together
            </h3>
            <p className="text-xs text-zinc-400 font-sans max-w-sm mx-auto">
              Digite o código de convite gerado pelo seu amigo no GamerVault para jogar junto com ele via VaultPlay Together.
            </p>
          </div>

          {/* Status do Controle do Convidado */}
          <div className="p-3.5 rounded-2xl bg-surface-low border border-border flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl border ${
                connectedPads.length > 0
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              }`}>
                <Gamepad2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-gamer font-bold text-white block">
                  {connectedPads.length > 0 ? activePad?.id || 'Controle Conectado' : 'Nenhum controle físico detectado'}
                </span>
                <span className="text-[10px] font-mono text-zinc-400">
                  {connectedPads.length > 0 
                    ? 'Mapeamento Xbox 360 Pronto' 
                    : 'Plugue seu controle ou use emulação por teclado'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToTester}
              className="px-3 py-1.5 rounded-xl bg-surface-high hover:bg-surface-higher border border-border text-[11px] font-mono text-accent-bright transition-all active-press cursor-pointer"
            >
              Testar
            </button>
          </div>

          {/* Form de Conexão */}
          <form onSubmit={handleJoin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-widest text-zinc-400 block text-center">
                Código da Sala (Ex: VP-7842)
              </label>
              <input
                type="text"
                maxLength={7}
                placeholder="VP-XXXX"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                className="w-full text-center py-3 px-4 rounded-2xl bg-surface-high border-2 border-border focus:border-cyan-400 text-xl font-gamer font-extrabold tracking-widest text-white uppercase transition-all"
              />
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isJoining || !roomCode.trim()}
              className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-black font-gamer font-extrabold text-sm tracking-wider transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] active-press cursor-pointer disabled:opacity-50"
            >
              <Zap className="w-4 h-4" />
              <span>{isJoining ? 'Conectando ao Jogo...' : 'Conectar e Jogar'}</span>
            </button>
          </form>
        </div>
      ) : (
        /* Sessão Conectada (Stream Real do Host & Envio de Comandos) */
        <div 
          ref={containerRef} 
          className={`w-full flex flex-col gap-3 transition-all ${
            isFullscreen ? 'fixed inset-0 z-50 bg-black p-0 m-0' : 'bg-surface-low rounded-3xl p-4 border border-border'
          }`}
        >
          {/* Header da Transmissão (quando não estiver em fullscreen) */}
          {!isFullscreen && (
            <div className="p-3 rounded-2xl bg-surface-default border border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-accent-bright text-black font-gamer font-extrabold text-sm flex items-center justify-center shadow-[0_0_12px_var(--accent-glow)]">
                  P{assignedSlot || 2}
                </span>
                <div>
                  <h4 className="font-gamer font-bold text-base text-white">
                    Jogando: {connectedSession.gameTitle || 'Jogo Local Co-op'}
                  </h4>
                  <p className="text-xs text-zinc-400 font-mono">
                    Host: {connectedSession.hostName} • Status da Rede: <span className="text-emerald-400 font-bold">{connectionState}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 self-end sm:self-auto flex-wrap">
                {/* Botão em Destaque: Tela Cheia */}
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 hover:text-white border border-cyan-500/40 text-xs font-gamer font-bold transition-all shadow-[0_0_12px_rgba(6,182,212,0.25)] active-press cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Tela Cheia (F11)</span>
                </button>

                {/* Status do Controle / Teclado */}
                <button
                  type="button"
                  onClick={() => setKeyboardFallback(!keyboardFallback)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono transition-all cursor-pointer ${
                    activePadName
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : keyboardFallback
                      ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  }`}
                  title={activePadName ? `Controle: ${activePadName}` : 'Clique para alternar emulação por teclado'}
                >
                  {keyboardFallback ? <Keyboard className="w-3.5 h-3.5" /> : <Gamepad2 className="w-3.5 h-3.5" />}
                  <span>
                    {activePadName 
                      ? 'Controle OK (60Hz)' 
                      : keyboardFallback 
                      ? 'Modo Teclado Ativo' 
                      : 'Pressione um botão'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-mono transition-all cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Desconectar</span>
                </button>
              </div>
            </div>
          )}

          {/* Dica / Banner de Entrada em Tela Cheia no Início */}
          {!isFullscreen && showFullscreenBanner && (
            <div className="flex items-center justify-between gap-3 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-950/40 to-emerald-950/40 border border-cyan-500/30 text-xs font-mono text-cyan-200">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>
                  <strong>Dica Pro:</strong> Dê dois cliques no vídeo ou pressione <strong>F11</strong> para jogar em tela cheia com latência zero.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500 text-black font-gamer font-bold text-[11px] hover:bg-cyan-400 transition-all cursor-pointer"
                >
                  Maximizar Agora
                </button>
                <button
                  type="button"
                  onClick={() => setShowFullscreenBanner(false)}
                  className="text-zinc-400 hover:text-white text-xs px-1"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Área do Vídeo de Gameplay REAL */}
          <div 
            onDoubleClick={toggleFullscreen}
            className={`relative w-full bg-black flex items-center justify-center overflow-hidden group cursor-pointer ${
              isFullscreen ? 'h-screen w-screen' : 'aspect-video rounded-2xl border border-border shadow-2xl'
            }`}
          >
            <video
              ref={viewerVideoRef}
              autoPlay
              playsInline
              muted={isMuted}
              className="w-full h-full object-contain"
            />

            {/* Floating Top Bar quando em Fullscreen (Oculta por padrão; só desliza se o mouse encostar no topo da tela) */}
            {isFullscreen && (
              <div className="absolute top-0 left-0 right-0 h-12 group/topbar flex justify-center pt-2 z-30 pointer-events-auto">
                <div className="opacity-0 group-hover/topbar:opacity-100 -translate-y-4 group-hover/topbar:translate-y-0 transition-all duration-300 flex items-center gap-3 px-4 py-2 rounded-2xl bg-black/85 backdrop-blur-md border border-white/15 shadow-2xl">
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-accent-bright text-black font-gamer font-bold text-[11px] flex items-center justify-center">
                      P{assignedSlot || 2}
                    </span>
                    <span className="text-xs font-gamer font-bold text-white max-w-[200px] truncate">
                      {connectedSession.gameTitle}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30">
                      60 FPS
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 border-l border-white/10 pl-2.5">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-200 transition-all cursor-pointer"
                      title={isMuted ? 'Desmutar som' : 'Mutar som'}
                    >
                      {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-200 text-xs font-mono transition-all cursor-pointer"
                      title="Sair da tela cheia (F11 ou Esc)"
                    >
                      <Minimize2 className="w-3 h-3" />
                      <span>Sair</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleDisconnect(); }}
                      className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white transition-all cursor-pointer"
                      title="Desconectar"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Overlay Inferior de Atalhos & Tela Cheia em modo janela */}
            {!isFullscreen && (
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between p-3 rounded-2xl bg-black/75 backdrop-blur-md border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                <span className="text-xs font-mono text-zinc-300 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-surface-high border border-border text-[10px] font-bold">F11</span>
                  <span>ou 2 cliques no vídeo para alternar tela cheia</span>
                </span>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}
                    className="p-1.5 rounded-lg bg-surface-high hover:bg-surface-higher text-zinc-200 transition-all cursor-pointer"
                    title={isMuted ? 'Desmutar' : 'Mutar áudio do jogo'}
                  >
                    {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }}
                    className="p-1.5 rounded-lg bg-surface-high hover:bg-surface-higher text-zinc-200 transition-all cursor-pointer"
                    title="Tela cheia"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
