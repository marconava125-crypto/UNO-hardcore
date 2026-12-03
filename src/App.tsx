import React, { useEffect, useState, useRef, useCallback } from 'react';
import { GameState, ClientAction, ServerMessage, CardColor } from './types/uno';
import { LobbyView } from './components/LobbyView';
import { PlayerHand } from './components/PlayerHand';
import { TableDropdownMenu } from './components/TableDropdownMenu';
import { CircularTableArena } from './components/CircularTableArena';
import { MatchScoreboard } from './components/MatchScoreboard';
import { RulesModal } from './components/RulesModal';
import { OfficeChat } from './components/OfficeChat';
import { toggleMute, getIsMuted, playDrawSound, unlockAudio } from './utils/audio';

export default function App() {
  const [roomState, setRoomState] = useState<GameState | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string>('');
  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleTouch = () => unlockAudio();
    window.addEventListener('touchstart', handleTouch, { passive: true });
    window.addEventListener('pointerdown', handleTouch, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleTouch);
      window.removeEventListener('pointerdown', handleTouch);
    };
  }, []);

  // Send message helper
  const sendAction = useCallback((action: ClientAction) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(action));
    }
  }, []);

  // Initialize WebSocket connection with seamless reconnect
  const connectWebSocket = useCallback(() => {
    if (typeof window === 'undefined') return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnectionStatus('connected');
      // Rejoin active room seamlessly without losing player identity or cards
      const targetRoom = sessionStorage.getItem('uno_current_room') || localStorage.getItem('uno_current_room');
      const targetPid = sessionStorage.getItem('uno_player_id');
      const storedName = localStorage.getItem('uno_player_name') || 'Jugador Pro';
      const storedAvatar = localStorage.getItem('uno_player_avatar') || '💼';

      if (targetRoom) {
        ws.send(JSON.stringify({
          type: 'join_room',
          roomCode: targetRoom,
          playerId: targetPid || undefined,
          playerName: storedName,
          avatar: storedAvatar,
        }));
      }
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as ServerMessage;
        if (data.type === 'sync_state') {
          setRoomState(data.state);
          if (data.state?.roomCode) {
            sessionStorage.setItem('uno_current_room', data.state.roomCode);
            localStorage.setItem('uno_current_room', data.state.roomCode);
          }
          if (data.yourPlayerId) {
            setMyPlayerId(data.yourPlayerId);
            sessionStorage.setItem('uno_player_id', data.yourPlayerId);
            localStorage.removeItem('uno_player_id');
          }
        }
      } catch (err) {
        console.error('Error parsing WS message:', err);
      }
    };

    ws.onclose = () => {
      setConnectionStatus('disconnected');
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = setTimeout(() => {
        connectWebSocket();
      }, 1500);
    };

    ws.onerror = (err) => {
      console.warn('WS error:', err);
      ws.close();
    };
  }, []);

  useEffect(() => {
    connectWebSocket();
    setMuted(getIsMuted());

    // When player returns from WhatsApp or lock screen, reconnect immediately without losing seat/cards
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const ws = wsRef.current;
        const activeRoom = sessionStorage.getItem('uno_current_room') || localStorage.getItem('uno_current_room');
        const pid = sessionStorage.getItem('uno_player_id');
        const name = localStorage.getItem('uno_player_name') || 'Jugador Pro';
        const avatar = localStorage.getItem('uno_player_avatar') || '💼';

        if (!ws || ws.readyState !== WebSocket.OPEN) {
          connectWebSocket();
        } else if (activeRoom) {
          ws.send(JSON.stringify({
            type: 'join_room',
            roomCode: activeRoom,
            playerId: pid || undefined,
            playerName: name,
            avatar: avatar,
          }));
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    // Check if URL has ?room=...
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      const storedName = localStorage.getItem('uno_player_name') || 'Jugador Pro';
      const storedAvatar = localStorage.getItem('uno_player_avatar') || '💼';
      const storedPid = sessionStorage.getItem('uno_player_id') || undefined;
      sessionStorage.setItem('uno_current_room', roomParam.toUpperCase());
      localStorage.setItem('uno_current_room', roomParam.toUpperCase());
      // Wait a tick for ws to open
      setTimeout(() => {
        sendAction({
          type: 'join_room',
          roomCode: roomParam.toUpperCase(),
          playerId: storedPid,
          playerName: storedName,
          avatar: storedAvatar,
        });
      }, 500);
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [connectWebSocket, sendAction]);

  // Handlers
  const handleJoinRoom = (roomCode: string, playerName: string, avatar: string, roomName?: string) => {
    const pid = sessionStorage.getItem('uno_player_id') || undefined;
    sessionStorage.setItem('uno_current_room', roomCode);
    localStorage.setItem('uno_current_room', roomCode);
    sendAction({
      type: 'join_room',
      roomCode,
      playerId: pid,
      playerName,
      avatar,
      roomName,
    });
  };

  const handleStartGame = () => sendAction({ type: 'start_game' });
  const handleAddBot = (botName?: string) => sendAction({ type: 'add_bot', botName });
  const handleRemovePlayer = (playerId: string) => sendAction({ type: 'remove_player', playerId });
  const handleShuffleOrder = () => sendAction({ type: 'shuffle_order' });
  const handleNextRound = () => sendAction({ type: 'next_round' });
  const handleResetMatch = () => sendAction({ type: 'reset_match' });

  const handlePlayCard = (cardId: string, chosenColor?: CardColor, targetPlayerId?: string) => {
    sendAction({ type: 'play_card', cardId, chosenColor, targetPlayerId });
  };

  const handleJumpIn = (cardId: string) => {
    sendAction({ type: 'jump_in', cardId });
  };

  const handleDrawCard = () => {
    playDrawSound();
    sendAction({ type: 'draw_card' });
  };

  const handleSayUno = () => {
    sendAction({ type: 'say_uno' });
  };

  const handleCallOutUno = (targetPlayerId: string) => {
    sendAction({ type: 'call_out_uno', targetPlayerId });
  };

  const handleSendChat = (text: string) => {
    sendAction({ type: 'send_chat', text });
  };

  const handleToggleSound = () => {
    const isNowMuted = toggleMute();
    setMuted(isNowMuted);
  };

  const handleLeaveRoom = () => {
    sendAction({ type: 'leave_room' });
    setRoomState(null);
    sessionStorage.removeItem('uno_current_room');
    sessionStorage.removeItem('uno_player_id');
    localStorage.removeItem('uno_current_room');
    localStorage.removeItem('uno_player_id');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('room');
      window.history.replaceState({}, document.title, url.pathname);
    }
  };

  // If in lobby mode or no room state:
  if (!roomState || roomState.status === 'lobby') {
    return (
      <>
        <LobbyView
          roomState={roomState}
          myPlayerId={myPlayerId}
          onJoinRoom={handleJoinRoom}
          onStartGame={handleStartGame}
          onAddBot={handleAddBot}
          onRemovePlayer={handleRemovePlayer}
          onShuffleOrder={handleShuffleOrder}
          onOpenRules={() => setIsRulesOpen(true)}
          onLeaveRoom={handleLeaveRoom}
        />
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
      </>
    );
  }

  // Active Game State
  const myPlayer = roomState.players.find((p) => p.id === myPlayerId) || {
    id: myPlayerId,
    name: 'Tú',
    avatar: '💼',
    hand: [],
    cardCount: 0,
    wins: 0,
    isBot: false,
    saidUno: false,
    isConnected: true,
    drawnThisTurn: 0,
  };

  const isMyTurn = roomState.currentTurnPlayerId === myPlayerId;
  const opponents = roomState.players.filter((p) => p.id !== myPlayerId && !p.isSpectator);
  const isHost = roomState.hostId === myPlayerId;
  const currentTurnPlayer = roomState.players.find((p) => p.id === roomState.currentTurnPlayerId);
  const turnTimeLeft = roomState.turnTimeLeft ?? 25;

  // Uncalled UNOs that can be punished (Rule 3)
  const unpunishedOpponents = opponents.filter(
    (o) => (o.cardCount || o.hand.length) === 1 && !o.saidUno
  );

  // Circular Seating Order relative to my seat in playerOrder
  // When player order is shuffled (Rule 5 & Winner starts), the visual table seats
  // follow the exact neighbor order around the table relative to the user!
  const myOrderIndex = roomState.playerOrder.indexOf(myPlayerId);
  const totalPlayersInOrder = roomState.playerOrder.length;

  const circularOpponents: { player: typeof myPlayer; seatLabel: string }[] = [];
  if (myOrderIndex !== -1 && totalPlayersInOrder > 1) {
    for (let offset = 1; offset < totalPlayersInOrder; offset++) {
      const seatIndex = (myOrderIndex + offset) % totalPlayersInOrder;
      const pid = roomState.playerOrder[seatIndex];
      const p = roomState.players.find((pl) => pl.id === pid && !pl.isSpectator);
      if (p) {
        circularOpponents.push({ player: p, seatLabel: '' });
      }
    }
  } else {
    opponents.forEach((p) => {
      circularOpponents.push({ player: p, seatLabel: '' });
    });
  }

  return (
    <div
      className="relative min-h-screen w-full bg-[#050806] bg-[radial-gradient(ellipse_at_top,_#0d2518_0%,_#06110a_48%,_#020403_100%)] text-slate-100 flex flex-col justify-between overflow-hidden select-none"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)',
      }}
    >
      {/* Dedicated Top Controls Row (Chat & Settings above player seats without covering any) */}
      <header className="relative w-full px-3 pt-1 pb-0.5 flex items-center justify-end gap-2 shrink-0 z-40 select-none">
        {/* Office Gossip Chat Button */}
        <button
          type="button"
          onClick={() => setIsChatOpen(!isChatOpen)}
          className="px-2.5 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-amber-300 font-bold text-xs flex items-center gap-1.5 shadow-lg backdrop-blur-md transition-all active:scale-95 cursor-pointer"
          title="Abrir chismes de la oficina"
        >
          <span>💬</span>
          <span className="hidden sm:inline">Chismes</span>
          {(roomState.chatMessages?.length || 0) > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 font-black text-[9px]">
              {roomState.chatMessages.length}
            </span>
          )}
        </button>

        {/* Dropdown Menu (Sound, Share, Rules, Shuffle, Finalizar) */}
        <TableDropdownMenu
          muted={muted}
          onToggleSound={handleToggleSound}
          onOpenRules={() => setIsRulesOpen(true)}
          onShareRoom={() => {
            const url = `${window.location.origin}${window.location.pathname}?room=${roomState.roomCode}`;
            navigator.clipboard.writeText(url).then(() => {
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 2000);
            });
          }}
          copiedLink={copiedLink}
          isHost={isHost}
          onShuffleOrder={handleShuffleOrder}
          onResetMatch={handleResetMatch}
        />
      </header>

      {/* Main Stadium Poker Table Felt Surface */}
      <main className="relative flex-1 flex flex-col items-center justify-between p-1 sm:p-2 overflow-hidden">
        {/* Stadium Circular Poker Table Arena */}
        <CircularTableArena
          opponents={circularOpponents}
          myPlayer={myPlayer}
          isMyTurn={isMyTurn}
          currentTurnPlayerId={roomState.currentTurnPlayerId}
          direction={roomState.direction}
          drawPileCount={roomState.drawPileCount}
          reshuffleCount={roomState.reshuffleCount}
          maxReshuffles={roomState.maxReshuffles}
          pendingDrawCount={roomState.pendingDrawCount}
          topCard={roomState.topCard}
          currentColor={roomState.currentColor}
          discardPileCount={roomState.discardPileCount}
          activeTaunt={roomState.activeTaunt}
          chatMessages={roomState.chatMessages || []}
          turnTimeLeft={turnTimeLeft}
          onDraw={handleDrawCard}
          onCallOutUno={handleCallOutUno}
          onDismissTaunt={() => {
            setRoomState((prev) => (prev ? { ...prev, activeTaunt: null } : null));
          }}
        />

        {/* Bottom Area: User Hand (Mi área de juego con botón de castigo por no decir uno) */}
        <PlayerHand
          player={myPlayer}
          topCard={roomState.topCard}
          currentColor={roomState.currentColor}
          pendingDrawCount={roomState.pendingDrawCount}
          isMyTurn={isMyTurn}
          opponents={opponents}
          onPlayCard={handlePlayCard}
          onJumpIn={handleJumpIn}
          onSayUno={handleSayUno}
          onDraw={handleDrawCard}
          drawnThisTurn={myPlayer.drawnThisTurn}
          unpunishedOpponents={unpunishedOpponents}
          onCallOutUno={handleCallOutUno}
        />
      </main>

      {/* Office Gossip Chat Drawer */}
      <OfficeChat
        messages={roomState.chatMessages || []}
        onSendMessage={handleSendChat}
        isOpen={isChatOpen}
        onToggle={() => setIsChatOpen(!isChatOpen)}
      />

      {/* Match / Round End Scoreboard (3 Wins Tournament) */}
      <MatchScoreboard
        players={roomState.players}
        status={roomState.status}
        roundNumber={roomState.roundNumber}
        matchWinnerId={roomState.matchWinnerId}
        roundWinnerId={roomState.roundWinnerId}
        onNextRound={handleNextRound}
        onResetMatch={handleResetMatch}
        isHost={isHost}
      />

      {/* Rules Modal */}
      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
    </div>
  );
}
