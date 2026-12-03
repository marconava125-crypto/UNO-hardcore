import React, { useState } from 'react';
import { Player, GameState } from '../types/uno';

interface LobbyViewProps {
  roomState: GameState | null;
  myPlayerId: string;
  onJoinRoom: (roomCode: string, playerName: string, avatar: string, roomName?: string) => void;
  onStartGame: () => void;
  onAddBot: (botName?: string) => void;
  onRemovePlayer: (playerId: string) => void;
  onShuffleOrder: () => void;
  onOpenRules: () => void;
  onLeaveRoom: () => void;
}

const AVATARS = ['💼', '☕', '💻', '🥑', '🍩', '👔', '🍺', '🍕', '🎯', '🦜', '🎧', '🕶️'];

export const LobbyView: React.FC<LobbyViewProps> = ({
  roomState,
  myPlayerId,
  onJoinRoom,
  onStartGame,
  onAddBot,
  onRemovePlayer,
  onShuffleOrder,
  onOpenRules,
  onLeaveRoom,
}) => {
  const [playerName, setPlayerName] = useState(() => {
    return localStorage.getItem('uno_player_name') || 'Jugador Pro';
  });
  const [selectedAvatar, setSelectedAvatar] = useState(() => {
    return localStorage.getItem('uno_player_avatar') || '☕';
  });
  const [roomCodeInput, setRoomCodeInput] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('room') || '';
    }
    return '';
  });
  const [copiedLink, setCopiedLink] = useState(false);

  const isHost = roomState?.hostId === myPlayerId;
  const canStart = (roomState?.players.length || 0) >= 2;

  const handleCreateRoom = () => {
    const randomCode = `CAOS-${Math.floor(100 + Math.random() * 900)}`;
    const effectiveName = playerName.trim() || `Colega #${Math.floor(10 + Math.random() * 90)}`;
    localStorage.setItem('uno_player_name', effectiveName);
    localStorage.setItem('uno_player_avatar', selectedAvatar);
    onJoinRoom(randomCode, effectiveName, selectedAvatar, `Sala ${randomCode}`);
  };

  const handleJoinExisting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCodeInput.trim()) return;
    const effectiveName = playerName.trim() || `Colega #${Math.floor(10 + Math.random() * 90)}`;
    localStorage.setItem('uno_player_name', effectiveName);
    localStorage.setItem('uno_player_avatar', selectedAvatar);
    onJoinRoom(roomCodeInput.trim().toUpperCase(), effectiveName, selectedAvatar);
  };

  const handleQuickSoloGame = () => {
    const quickCode = `BOTS-${Math.floor(100 + Math.random() * 900)}`;
    localStorage.setItem('uno_player_name', playerName);
    localStorage.setItem('uno_player_avatar', selectedAvatar);
    onJoinRoom(quickCode, playerName, selectedAvatar, 'Partida Rápida (6 Jugadores)');
    // Automatically add 5 bots to fill the 6 player game
    setTimeout(() => {
      onAddBot('Lic. González (Jefe)');
      onAddBot('Claudia (La de RH)');
      onAddBot('Becario Brian');
      onAddBot('Ing. Chema (Sistemas)');
      onAddBot('Paty (Finanzas)');
    }, 400);
  };

  const handleCopyLink = () => {
    if (!roomState) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${roomState.roomCode}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    });
  };

  // If not currently in a room: Show Join / Create Screen
  if (!roomState) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 select-none relative overflow-hidden bg-slate-950">
        {/* Ambient Decorative Lighting */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-red-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 w-full max-w-md flex flex-col items-center text-center">
          {/* Logo Lockup */}
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full bg-red-600 text-white font-black text-xs uppercase tracking-widest border border-amber-300 shadow">
              SIN PIEDAD
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-widest shadow">
              +16 MÍTICA
            </span>
          </div>

          <h1 className="text-5xl sm:text-6xl font-black font-['Outfit'] italic tracking-tighter text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]">
            <span className="text-amber-400">CAOS</span>{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-amber-400 to-yellow-300">
              +16
            </span>
          </h1>

          <p className="text-sm text-slate-400 mt-1 mb-6">
            Duelo de cartas sin piedad: cadenas acumulables, trueques y burlas picosas.
          </p>

          {/* User Profile Card */}
          <div className="w-full bg-slate-900/90 border-2 border-slate-700/80 rounded-3xl p-5 shadow-2xl backdrop-blur-md mb-5 text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Tu Apodo en la Mesa
            </label>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={20}
              placeholder="Ej. El Patrón, La Jefa, Chema"
              className="w-full px-4 py-2.5 rounded-2xl bg-slate-950 border border-slate-700 text-slate-100 font-semibold text-sm focus:outline-none focus:border-amber-400"
            />

            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mt-4 mb-2">
              Elige tu Avatar
            </label>
            <div className="grid grid-cols-6 gap-2">
              {AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setSelectedAvatar(av)}
                  className={`h-11 rounded-xl text-xl flex items-center justify-center border-2 transition-all cursor-pointer ${
                    selectedAvatar === av
                      ? 'border-amber-400 bg-amber-500/20 scale-110 shadow-lg'
                      : 'border-slate-800 bg-slate-950 hover:border-slate-600'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="w-full space-y-3">
            {/* Create Room */}
            <button
              type="button"
              onClick={handleCreateRoom}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 text-slate-950 font-black text-sm uppercase tracking-wider shadow-xl hover:scale-102 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>🃏</span>
              <span>Crear Sala Privada</span>
            </button>

            {/* Quick Solo Game with Bots */}
            <button
              type="button"
              onClick={handleQuickSoloGame}
              className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-xs uppercase tracking-wider shadow-md hover:scale-102 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>🤖</span>
              <span>Partida Rápida para 6 Jugadores (Bots)</span>
            </button>

            {/* Join Room Form */}
            <form onSubmit={handleJoinExisting} className="flex gap-2 pt-2">
              <input
                type="text"
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                placeholder="CÓDIGO DE SALA"
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs uppercase font-bold focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Unirse
              </button>
            </form>

            <button
              type="button"
              onClick={onOpenRules}
              className="text-xs text-amber-400/90 hover:text-amber-300 underline pt-2 cursor-pointer"
            >
              Ver Reglamento Oficial (Stacking, +16, Burlas & 3 Wins)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Inside Room Lobby
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 select-none relative bg-slate-950">
      <div className="relative z-10 w-full max-w-lg bg-slate-900/95 border-2 border-amber-500/80 rounded-3xl p-6 shadow-2xl backdrop-blur-xl text-center">
        {/* Room Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
          <div className="text-left">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              SALA DE REUNIÓN
            </span>
            <h2 className="text-2xl font-black text-amber-400 font-mono">
              {roomState.roomCode}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                copiedLink
                  ? 'bg-emerald-600/30 border-emerald-400 text-emerald-300'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200'
              }`}
            >
              <span>{copiedLink ? '✓' : '🔗'}</span>
              <span className="hidden sm:inline">{copiedLink ? '¡Enlace Copiado!' : 'Copiar Invitación'}</span>
            </button>

            <button
              type="button"
              onClick={onLeaveRoom}
              className="px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-700/80 text-rose-300 hover:text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm"
              title="Salir de la sala"
            >
              <span>🚪</span>
              <span>Salir</span>
            </button>
          </div>
        </div>

        {/* Colleagues list */}
        <div className="text-left mb-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
            <span>Colegas en la Sala ({roomState.players.length}/6)</span>
            <span className="text-[11px] text-amber-400">Meta: 3 Victorias 🏆</span>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto scrollbar-thin pr-1">
            {roomState.players.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-950/70 border border-slate-800"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-mono font-bold text-slate-500 w-4">
                    #{idx + 1}
                  </span>
                  <span className="text-2xl">{p.avatar}</span>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs sm:text-sm text-slate-200">
                        {p.name}
                      </span>
                      {p.id === roomState.hostId && (
                        <span className="px-1.5 py-0.2 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-bold">
                          ANFITRIÓN
                        </span>
                      )}
                      {p.isBot && (
                        <span className="px-1.5 py-0.2 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/40 text-[9px] font-bold">
                          BOT
                        </span>
                      )}
                      {p.id === myPlayerId && (
                        <span className="text-[10px] text-slate-400">(Tú)</span>
                      )}
                    </div>
                  </div>
                </div>

                {isHost && p.id !== myPlayerId && (
                  <button
                    type="button"
                    onClick={() => onRemovePlayer(p.id)}
                    className="text-xs text-rose-400 hover:text-rose-300 px-2 py-1 rounded bg-rose-950/40 border border-rose-900/60"
                  >
                    Expulsar
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Host Controls */}
        <div className="space-y-3">
          {isHost && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onAddBot()}
                disabled={roomState.players.length >= 6}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>➕</span>
                <span>Agregar Bot de Oficina</span>
              </button>

              <button
                type="button"
                onClick={onShuffleOrder}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="Barajar asientos para tener gente diferente al lado"
              >
                <span>🔀</span>
                <span>Cambiar Asientos</span>
              </button>
            </div>
          )}

          {isHost ? (
            <button
              type="button"
              disabled={!canStart}
              onClick={onStartGame}
              className={`w-full py-3.5 rounded-2xl font-black text-sm uppercase tracking-wider shadow-xl transition-all flex items-center justify-center gap-2 ${
                canStart
                  ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 text-slate-950 hover:scale-102 active:scale-98 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-60'
              }`}
            >
              <span>🎮</span>
              <span>{canStart ? 'Iniciar Partida' : 'Se necesitan mínimo 2 jugadores'}</span>
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-400 animate-pulse">
              Esperando a que el anfitrión inicie la partida...
            </div>
          )}

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-800/80">
            <button
              type="button"
              onClick={onOpenRules}
              className="text-xs text-amber-400/90 hover:text-amber-300 underline cursor-pointer"
            >
              Ver Reglamento
            </button>

            <button
              type="button"
              onClick={onLeaveRoom}
              className="px-3.5 py-1.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/70 text-rose-300 hover:text-rose-100 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
            >
              <span>🚪</span>
              <span>Salir de la Sala</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
