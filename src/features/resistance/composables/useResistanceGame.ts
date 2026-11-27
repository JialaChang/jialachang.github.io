import { computed, reactive, ref } from 'vue';
import { OPENING_MESSAGE } from '../data/scenario';
import { Game } from '../model/Game';
import type { GameEvent, ProvinceId } from '../model/types';

export interface LogEntry extends GameEvent {
  id: number;
  turn: number;
}

export function useResistanceGame() {
  // The cast restores the class type: reactive() drops private members from it.
  const game = reactive(new Game()) as Game;
  const log = ref<LogEntry[]>([]);
  const inspectedId = ref<ProvinceId | null>(null);
  const pendingMove = ref<{ fromId: ProvinceId; toId: ProvinceId } | null>(null);
  let nextLogId = 0;

  const pendingProvinces = computed(() =>
    pendingMove.value
      ? { from: game.get(pendingMove.value.fromId), to: game.get(pendingMove.value.toId) }
      : null,
  );

  function addLog(event: GameEvent): void {
    log.value.unshift({ ...event, id: nextLogId++, turn: game.turnNumber });
  }

  function performAction(fromId: ProvinceId, toId: ProvinceId, troops: number): void {
    game.execAction(fromId, toId, troops).forEach(addLog);
    game.selectedId = null;
    inspectedId.value = toId;
  }

  function selectProvince(id: ProvinceId): void {
    if (game.ended) return;
    const { selectedId } = game;

    if (selectedId && selectedId !== id && game.neighborsOf(selectedId).includes(id)) {
      // A single unit leaves nothing to split, so skip the dialog.
      if (game.get(selectedId).army === 1) performAction(selectedId, id, 1);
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

  function endTurn(): void {
    addLog(game.endTurn());
  }

  addLog({ kind: 'move', text: OPENING_MESSAGE });

  return {
    game,
    log,
    inspectedId,
    pendingProvinces,
    selectProvince,
    confirmMove,
    cancelMove,
    endTurn,
  };
}
