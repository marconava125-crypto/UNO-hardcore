import React, { useState, useRef, useEffect } from 'react';

interface TableDropdownMenuProps {
  muted: boolean;
  onToggleSound: () => void;
  onOpenRules: () => void;
  onShareRoom: () => void;
  copiedLink: boolean;
  isHost: boolean;
  onShuffleOrder?: () => void;
  onResetMatch: () => void;
}

export const TableDropdownMenu: React.FC<TableDropdownMenuProps> = ({
  muted,
  onToggleSound,
  onOpenRules,
  onShareRoom,
  copiedLink,
  isHost,
  onShuffleOrder,
  onResetMatch,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [confirmEndGame, setConfirmEndGame] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setConfirmEndGame(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleEndGameClick = () => {
    if (!confirmEndGame) {
      setConfirmEndGame(true);
      return;
    }
    setConfirmEndGame(false);
    setIsOpen(false);
    onResetMatch();
  };

  return (
    <div className="relative z-30" ref={menuRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          setConfirmEndGame(false);
        }}
        className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md ${
          isOpen
            ? 'bg-amber-400 text-slate-950 border-amber-300 ring-2 ring-amber-400/50'
            : 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 border-slate-700'
        }`}
        title="Opciones de la partida"
      >
        <span>⚙️</span>
        <span className="hidden sm:inline font-semibold">Opciones</span>
        <span className={`text-[10px] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
          ▼
        </span>
      </button>

      {/* Dropdown Menu Popup */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-slate-900/98 border border-slate-700/80 shadow-2xl backdrop-blur-xl p-1.5 text-xs select-none animate-scale-in">
          {/* Sound Toggle */}
          <button
            type="button"
            onClick={() => {
              onToggleSound();
            }}
            className="w-full px-3 py-2 rounded-xl text-left font-medium text-slate-200 hover:bg-slate-800 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <span>{muted ? '🔇' : '🔊'}</span>
              <span>Sonido</span>
            </span>
            <span className={`text-[11px] font-bold ${muted ? 'text-red-400' : 'text-emerald-400'}`}>
              {muted ? 'Silenciado' : 'Activado'}
            </span>
          </button>

          {/* Share Room Link */}
          <button
            type="button"
            onClick={onShareRoom}
            className="w-full px-3 py-2 rounded-xl text-left font-medium text-slate-200 hover:bg-slate-800 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <span>🔗</span>
              <span>Compartir Sala</span>
            </span>
            {copiedLink && (
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-500/50 animate-pulse">
                ¡Copiado!
              </span>
            )}
          </button>

          {/* View Rules */}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onOpenRules();
            }}
            className="w-full px-3 py-2 rounded-xl text-left font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>📜</span>
            <span>Reglas de la Oficina</span>
          </button>

          {/* Host option: Shuffle Order */}
          {isHost && onShuffleOrder && (
            <button
              type="button"
              onClick={() => {
                onShuffleOrder();
                setIsOpen(false);
              }}
              className="w-full px-3 py-2 rounded-xl text-left font-medium text-amber-300 hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer"
              title="Barajar orden aleatorio de jugadores"
            >
              <span>🔀</span>
              <span>Cambiar Asientos y Turnos</span>
            </button>
          )}

          {/* Divider */}
          <div className="h-px bg-slate-800 my-1" />

          {/* Finalizar Partida (with confirmation to avoid accidental clicks) */}
          {confirmEndGame ? (
            <div className="p-2 rounded-xl bg-red-950/80 border border-red-500/60 text-center flex flex-col gap-1.5 animate-scale-in">
              <span className="text-[11px] font-bold text-red-200">
                ¿Seguro que deseas finalizar y salir al lobby?
              </span>
              <div className="flex items-center justify-center gap-2 mt-1">
                <button
                  type="button"
                  onClick={handleEndGameClick}
                  className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-black text-xs cursor-pointer shadow"
                >
                  Sí, Finalizar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEndGame(false)}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleEndGameClick}
              className="w-full px-3 py-2 rounded-xl text-left font-bold text-red-400 hover:bg-red-950/40 hover:text-red-300 flex items-center gap-2 transition-colors cursor-pointer"
              title="Finalizar partida actual y volver a la sala de espera"
            >
              <span>🛑</span>
              <span>Finalizar Partida</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
