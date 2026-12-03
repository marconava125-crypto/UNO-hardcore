import React from 'react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border-2 border-amber-500/80 p-6 text-left shadow-2xl overflow-y-auto max-h-[90vh]">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📜</span>
            <h3 className="text-xl font-black text-amber-400 uppercase tracking-tight font-['Outfit']">
              Reglamento Oficial · CAOS +16
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg text-lg cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 text-xs sm:text-sm text-slate-300">
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
            <h4 className="font-bold text-amber-300 mb-1 flex items-center gap-1.5">
              <span>1️⃣</span> Reglas Estándar UNO & ¡PROHIBIDO PASAR!
            </h4>
            <p className="text-slate-400">
              Coincide color o número/símbolo. <strong>¡No se puede pasar!</strong> Si no tienes carta válida en tu turno, debes comer del mazo hasta que obtengas una jugable. Si te queda 1 carta debes pulsar el botón <strong>¡CANTAR UNO!</strong> antes de que te descubran o recibirás 2 cartas de castigo.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
            <h4 className="font-bold text-red-400 mb-1 flex items-center gap-1.5">
              <span>2️⃣</span> Cadenas Cruzadas +2 ➔ +4 ➔ +2 ➔ +16 (¡Ahí va la cacota! 💩)
            </h4>
            <p className="text-slate-400">
              ¡El stacking cruzado es total! Puedes encadenar <strong>+2 ➔ +4 ➔ +2 ➔ +16</strong> en cualquier orden para inflar el castigo. Cada vez que se acumula salta: <strong className="text-amber-400">“¡Ahí va la cacota! 💩🔥”</strong>. Si te tiran un +16 ya no se puede aumentar más y el castigo cae con furia (a menos que lo desvíes con un Salto).
            </p>
          </div>

          <div className="p-3 rounded-xl bg-gradient-to-r from-yellow-950/50 to-slate-800 border border-yellow-400/80">
            <h4 className="font-bold text-yellow-300 mb-1 flex items-center gap-1.5">
              <span>⚡</span> Robo de Turno con Carta Idéntica (Jump-In)
            </h4>
            <p className="text-slate-400">
              ¡Para los más veloces! Si en la mesa hay un <strong>2 Azul</strong> y tienes en tu mano otro <strong>2 Azul idéntico</strong>, puedes lanzarlo <strong>fuera de tu turno</strong> para robarle la jugada al compañero. El juego continuará a partir de ti.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
            <h4 className="font-bold text-amber-400 mb-1 flex items-center gap-1.5">
              <span>3️⃣</span> Comer de una en una con Ladridos Caninos 🐶
            </h4>
            <p className="text-slate-400">
              Las cartas se comen una por una con sonidos de ladridos. Los comunicados oficiales son:
            </p>
            <ul className="list-disc list-inside mt-1 space-y-0.5 text-slate-200">
              <li>De 1 a 3 cartas: <strong className="text-red-400">“¡Come perro [Nombre]!”</strong> 🦴</li>
              <li>De 4 a 6 cartas: <strong className="text-amber-400">“¡No llenas perrita!”</strong> 🐶</li>
              <li>Más de 6 cartas: <strong className="text-fuchsia-400">“¡QUE GOLOSA!”</strong> 🤤💥</li>
            </ul>
          </div>

          <div className="p-3 rounded-xl bg-gradient-to-r from-purple-950/60 to-slate-800 border border-amber-400">
            <h4 className="font-bold text-amber-300 mb-1 flex items-center gap-1.5">
              <span>4️⃣</span> Carta Especial Mítica +16 & Bloqueo de Cadena 👑⚡
            </h4>
            <p className="text-slate-400">
              Existen <strong>máximo 2 cartas de +16</strong> en todo el juego para mantener el balance. Si se avienta un +16, <strong>¡ya no se puede aumentar más la cadena!</strong> La víctima debe comérsela completa (o desviar el castigo con un Salto o Reversa del mismo color).
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-cyan-500/50">
            <h4 className="font-bold text-cyan-400 mb-1 flex items-center gap-1.5">
              <span>🛡️</span> Desvío de Cadena con Carta Salto (Skip)
            </h4>
            <p className="text-slate-400">
              Si te avientan una cadena de comida (+2, +4 o +16) y tienes un <strong>Salto (Skip) del color activo</strong>, ¡puedes jugarlo para esquivar y transferir todo el castigo acumulado directamente al siguiente colega!
            </p>
          </div>

          <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-950/60 to-slate-800 border border-emerald-400/80">
            <h4 className="font-bold text-emerald-300 mb-1 flex items-center gap-1.5">
              <span>🔄💩</span> ¡Regreso de Cacota con Reversa!
            </h4>
            <p className="text-slate-400">
              ¿Te tiraron la cacota (+2, +4 o +16)? Si tienes una <strong>carta de Reversa del mismo color activo del castigo</strong>, ¡puedes tirarla y regresarle toda la cadena acumulada al jugador que te la aventó!
            </p>
          </div>

          <div className="p-3 rounded-xl bg-gradient-to-r from-purple-950/60 to-slate-800 border border-purple-400/80">
            <h4 className="font-bold text-purple-300 mb-1 flex items-center gap-1.5">
              <span>🤝</span> Carta de Trueque (Intercambio de Mazo)
            </h4>
            <p className="text-slate-400">
              ¡Cambio de fortuna! Al jugar la carta <strong>Trueque 🤝</strong>, puedes seleccionar a cualquier rival para <strong>intercambiar todo tu mazo con el suyo</strong>. Y lo mejor de todo: <strong>¡el color de la mesa se queda exactamente igual!</strong>
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-red-500/50">
            <h4 className="font-bold text-rose-400 mb-1 flex items-center gap-1.5">
              <span>🚨</span> Castigar en tu Área de Juego si no cantan ¡UNO!
            </h4>
            <p className="text-slate-400">
              Si a un colega le queda 1 sola carta y olvida cantar su ¡UNO!, aparecerá directamente en <strong>tu propia área de juego</strong> un botón y alerta destacados de <strong>¡DAR CASTIGO!</strong> para que lo castigues con 2 cartas de penalización al instante.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-yellow-500/50">
            <h4 className="font-bold text-yellow-300 mb-1 flex items-center gap-1.5">
              <span>⚠️</span> Penalización por Falso UNO (+1 Carta)
            </h4>
            <p className="text-slate-400">
              ¡Cuidado con cantar victoria antes de tiempo! Si pulsas el botón de <strong>¡UNO!</strong> teniendo <strong>2 cartas</strong> en tu mano por error, el sistema te penalizará haciéndote <strong>comer 1 carta de castigo</strong> de inmediato.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-amber-500/50">
            <h4 className="font-bold text-amber-400 mb-1 flex items-center gap-1.5">
              <span>⏰</span> Turno de 25 Segundos & Castigo de 3 Cartas
            </h4>
            <p className="text-slate-400">
              El tiempo es oro en la oficina. Cada turno cuenta con <strong>25 segundos</strong>. Si el tiempo expira, el jugador comerá <strong>3 cartas de castigo</strong> automáticamente y perderá el turno.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
            <h4 className="font-bold text-emerald-400 mb-1 flex items-center gap-1.5">
              <span>5️⃣</span> Torneo a 3 Victorias 🏆
            </h4>
            <p className="text-slate-400">
              La gloria del cubículo se define al mejor de rondas: el primer compañero que consiga <strong>3 victorias</strong> se corona Campeón Supremo.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
            <h4 className="font-bold text-sky-400 mb-1 flex items-center gap-1.5">
              <span>6️⃣</span> Orden Aleatorio por Ronda 🔀
            </h4>
            <p className="text-slate-400">
              Para que nadie tenga ventaja fija, al iniciar cada ronda se baraja aleatoriamente el orden de los turnos (ejemplo: si en la ronda 1 era 1-2-3-4, en la siguiente será 2-1-3-4).
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700">
            <h4 className="font-bold text-rose-400 mb-1 flex items-center gap-1.5">
              <span>7️⃣</span> Máximo de 2 Revueltas de Mazo ⏳
            </h4>
            <p className="text-slate-400">
              El mazo de descarte solo puede volver a barajarse <strong>máximo 2 veces</strong>. Si tras la segunda revuelta se terminan las cartas del mazo, se declara <em>Muerte Súbita</em> y gana la ronda quien tenga menos cartas en la mano.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
        >
          ¡Entendido, a jugar!
        </button>
      </div>
    </div>
  );
};
