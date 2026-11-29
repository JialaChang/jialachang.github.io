import { computed, reactive, ref } from 'vue';
import { useTimers } from '@/composables/useTimers';
import { OPENING_MESSAGE } from '../data/war/scenario';
import { MAX_MOVES_PER_PHASE, nextAiMove, type Move } from '../model/ai';
import { Game } from '../model/Game';
import type { Posture } from '../data/war/diplomacy';
import type { ChoiceId, GameEvent, ProvinceId } from '../model/types';

export interface LogEntry extends GameEvent {
  id: number;
  turn: number;
}

// Pauses while the computer's moves play out: battles get time to be read, marches do not.
const BATTLE_PAUSE_MS = 650;
const MARCH_PAUSE_MS = 220;
const PHASE_PAUSE_MS = 500;
// How often a replay held back by unread news looks again.
const NEWS_WAIT_MS = 200;

export function useResistanceGame() {
  const { setTimeout } = useTimers();
  // The cast restores the class type: reactive() drops private members from it.
  const game = reactive(new Game()) as Game;
  const log = ref<LogEntry[]>([]);
  const inspectedId = ref<ProvinceId | null>(null);
  const pendingMove = ref<{ fromId: ProvinceId; toId: ProvinceId } | null>(null);
  let nextLogId = 0;

  // The computer's phases replay one move at a time; `replayRun` cancels a skipped replay's timer.
  const replaying = ref(false);
  const lastMove = ref<Move | null>(null);
  let replayRun = 0;
  let movesThisPhase = 0;

  const pendingProvinces = computed(() =>
    pendingMove.value
      ? { from: game.get(pendingMove.value.fromId), to: game.get(pendingMove.value.toId) }
      : null,
  );

  function addLog(event: GameEvent): void {
    // News has its own window, so the battle log leaves it out.
    if (event.kind === 'bulletin') return;
    log.value.unshift({ ...event, id: nextLogId++, turn: game.turnNumber });
  }

  function performAction(fromId: ProvinceId, toId: ProvinceId, troops: number): void {
    // Only the government is played by hand.
    game.execAction(fromId, toId, troops, 'roc').forEach(addLog);
    game.selectedId = null;
    inspectedId.value = toId;
  }

  function selectProvince(id: ProvinceId, all = false): void {
    if (game.ended) return;
    const { selectedId } = game;

    if (selectedId && selectedId !== id && game.targetsOf(selectedId, 'roc').includes(id)) {
      // A single unit moving to friendly land leaves nothing to decide; an attack still shows
      // its odds.
      const army = game.get(selectedId).strengthOf('roc');
      if (all || (army === 1 && !game.isAttack('roc', id))) performAction(selectedId, id, army);
      else pendingMove.value = { fromId: selectedId, toId: id };
      return;
    }

    game.selectedId = game.isSelectable(game.get(id)) && selectedId !== id ? id : null;
    inspectedId.value = id;
  }

  function confirmMove(troops: number): void {
    const move = pendingMove.value;
    pendingMove.value = null;
    if (move) performAction(move.fromId, move.toId, troops);
  }

  function cancelMove(): void {
    pendingMove.value = null;
  }

  // Plays one step of the computer's turn: a move, or the hand-over to the next phase.
  // Returns the pause before the next step, or null once the government's turn is back.
  function advance(): number | null {
    const move = movesThisPhase < MAX_MOVES_PER_PHASE ? nextAiMove(game) : null;
    if (move) {
      movesThisPhase++;
      const events = game.execAction(move.fromId, move.toId, move.troops, move.faction);
      events.forEach(addLog);
      lastMove.value = move;
      const fought = events.some(({ kind }) => kind !== 'move');
      if (fought) inspectedId.value = move.toId;
      return fought ? BATTLE_PAUSE_MS : MARCH_PAUSE_MS;
    }

    movesThisPhase = 0;
    game.endPhase().forEach(addLog);
    if (game.phase === 'roc' || game.ended) {
      replaying.value = false;
      lastMove.value = null;
      return null;
    }
    return PHASE_PAUSE_MS;
  }

  function scheduleReplay(run: number, delay: number): void {
    setTimeout(() => {
      if (run !== replayRun) return;
      if (game.bulletins.length > 0) {
        scheduleReplay(run, NEWS_WAIT_MS);
        return;
      }
      const next = advance();
      if (next !== null) scheduleReplay(run, next);
    }, delay);
  }

  function skipReplay(): void {
    replayRun++;
    while (advance() !== null);
  }

  function endTurn(): void {
    if (game.ended || game.bulletins.length > 0) return;
    if (replaying.value) {
      skipReplay();
      return;
    }
    pendingMove.value = null;
    game.endPhase().forEach(addLog);
    replaying.value = true;
    movesThisPhase = 0;
    scheduleReplay(++replayRun, PHASE_PAUSE_MS);
  }

  function chance(troops: number): number {
    const move = pendingMove.value;
    return move ? game.odds(move.fromId, move.toId, troops, 'roc') : 0;
  }

  addLog({ kind: 'move', text: OPENING_MESSAGE });
  game.openingEvents.forEach(addLog);

  const bulletin = computed(() => game.bulletins[0] ?? null);

  function dismissBulletin(): void {
    game.dismiss();
  }

  function choose(choice: ChoiceId): void {
    game.choose(choice).forEach(addLog);
  }

  function setPosture(posture: Posture): void {
    game.setPosture(posture).forEach(addLog);
  }

  return {
    game,
    log,
    inspectedId,
    pendingProvinces,
    selectProvince,
    confirmMove,
    cancelMove,
    endTurn,
    chance,
    replaying,
    lastMove,
    bulletin,
    dismissBulletin,
    choose,
    setPosture,
  };
}
