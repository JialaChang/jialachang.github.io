import { computed, reactive, ref } from 'vue';
import { useTimers } from '@/composables/useTimers';
import { OPENING_MESSAGE } from '../data/war/scenario';
import { computerOrders } from '../model/ai';
import { Game } from '../model/Game';
import type { Posture } from '../data/war/diplomacy';
import { FACTIONS } from '../data/war/factions';
import type { BoardState, ChoiceId, GameEvent, Order, ProvinceId } from '../model/types';

export interface LogEntry extends GameEvent {
  id: number;
  turn: number;
}

// Pauses while the month's events are told: battles get time to be read, marches do not.
const BATTLE_PAUSE_MS = 650;
const MARCH_PAUSE_MS = 220;
const PHASE_PAUSE_MS = 500;
// Each of the other sides' orders is drawn in turn; then all of them stay a moment.
const DEPLOY_STEP_MS = 350;
const DEPLOY_HOLD_MS = 900;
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

  // The month's events are told one at a time; `replayRun` cancels a skipped replay's timer.
  const replaying = ref(false);
  const lastMove = ref<{ fromIds: ProvinceId[]; toId: ProvinceId } | null>(null);
  // Orders are given, then the other sides' are drawn, then the month is told.
  const stage = ref<'orders' | 'deploy' | 'resolve'>('orders');
  // The computer sides' orders for the month, and those already drawn on the map.
  let planned: Order[] = [];
  const deployments = ref<Order[]>([]);
  let finalBoard: BoardState | null = null;
  // News from the month waits until the telling reaches it: these are the last ones not yet due.
  const newsHeld = ref(0);
  // The month being told, which lags the game's own until the telling reaches the new month.
  const tellingTurn = ref<number | null>(null);
  let turnover: GameEvent | undefined;
  const turn = computed(() => tellingTurn.value ?? game.turnNumber);
  // The provinces the camera should show; null for the whole map.
  const focus = ref<ProvinceId[] | null>(null);
  let replayRun = 0;
  let told: GameEvent[] = [];

  const pendingProvinces = computed(() =>
    pendingMove.value
      ? { from: game.get(pendingMove.value.fromId), to: game.get(pendingMove.value.toId) }
      : null,
  );

  function addLog(event: GameEvent): void {
    // News has its own window, so the battle log leaves it out.
    if (event.kind === 'bulletin') return;
    log.value.unshift({ ...event, id: nextLogId++, turn: turn.value });
  }

  function performOrder(fromId: ProvinceId, toId: ProvinceId, troops: number): void {
    // Only the government is played by hand.
    game.order(fromId, toId, troops, 'roc');
    game.selectedId = null;
    inspectedId.value = toId;
  }

  function selectProvince(id: ProvinceId, all = false): void {
    if (game.ended || replaying.value) return;
    const { selectedId } = game;

    if (selectedId && selectedId !== id && game.targetsOf(selectedId, 'roc').includes(id)) {
      // A single unit moving to friendly land leaves nothing to decide; an attack still shows
      // its odds.
      const army = game.available(selectedId, 'roc');
      if (all || (army === 1 && !game.isAttack('roc', id))) performOrder(selectedId, id, army);
      else pendingMove.value = { fromId: selectedId, toId: id };
      return;
    }

    game.selectedId = game.isSelectable(game.get(id)) && selectedId !== id ? id : null;
    inspectedId.value = id;
  }

  function confirmMove(troops: number): void {
    const move = pendingMove.value;
    pendingMove.value = null;
    if (move) performOrder(move.fromId, move.toId, troops);
  }

  function cancelMove(): void {
    pendingMove.value = null;
  }

  function cancelOrder(fromId: ProvinceId, toId: ProvinceId): void {
    game.cancelOrder(fromId, toId, 'roc');
  }

  // Tells the next event of the month, or ends the telling. Returns the pause before the next
  // one, or null once the government's turn is back.
  function advance(): number | null {
    // News is let out when its turn comes, and the telling waits while it is read.
    if (told[0]?.kind === 'bulletin') {
      show(told.shift()!);
      newsHeld.value = Math.max(newsHeld.value - 1, 0);
      return NEWS_WAIT_MS;
    }
    const event = told.shift();
    if (event && event === turnover) tellingTurn.value = null;
    if (!event) {
      if (finalBoard) game.showBoard(finalBoard);
      finalBoard = null;
      newsHeld.value = 0;
      tellingTurn.value = null;
      stage.value = 'orders';
      replaying.value = false;
      lastMove.value = null;
      focus.value = null;
      return null;
    }
    show(event);
    addLog(event);
    if (event.toId) {
      const fromIds = event.fromIds ?? [];
      lastMove.value = { fromIds, toId: event.toId };
      focus.value = [...fromIds, event.toId];
      if (event.kind !== 'move') inspectedId.value = event.toId;
    }
    if (event.kind === 'turnChange') return PHASE_PAUSE_MS;
    return event.kind === 'move' ? MARCH_PAUSE_MS : BATTLE_PAUSE_MS;
  }

  // The map changes with each step of the month as it is told.
  function show(event: GameEvent): void {
    if (event.board) game.showBoard(event.board);
  }

  function scheduleReplay(run: number, delay: number): void {
    setTimeout(() => {
      if (run !== replayRun) return;
      if (bulletin.value) {
        scheduleReplay(run, NEWS_WAIT_MS);
        return;
      }
      const next = advance();
      if (next !== null) scheduleReplay(run, next);
    }, delay);
  }

  function skipReplay(): void {
    replayRun++;
    if (stage.value === 'deploy') carryOutMonth();
    while (advance() !== null);
  }

  // Everyone's orders are drawn first, one at a time, and the month is carried out afterwards,
  // so that what happens reads as a consequence of them.
  function deployStep(run: number): void {
    if (run !== replayRun) return;
    const order = planned[deployments.value.length];
    if (!order) {
      setTimeout(
        () => {
          if (run !== replayRun) return;
          carryOutMonth();
          scheduleReplay(run, PHASE_PAUSE_MS);
        },
        deployments.value.length > 0 ? DEPLOY_HOLD_MS : 0,
      );
      return;
    }
    deployments.value = [...deployments.value, order];
    addLog(announce(order));
    focus.value = [order.fromId, order.toId];
    setTimeout(() => deployStep(run), DEPLOY_STEP_MS);
  }

  // The month is worked out at once, then the map is put back as it stood at the start so that
  // the telling can step through it; `finalBoard` is where it must end, even if skipped.
  function carryOutMonth(): void {
    const opening = game.boardState();
    tellingTurn.value = game.turnNumber;
    told = game.resolveMonth(planned);
    // The second marker in the month's events is the start of the next month.
    turnover = told.filter(({ kind }) => kind === 'turnChange')[1];
    finalBoard = game.boardState();
    game.showBoard(opening);
    newsHeld.value = told.filter(({ kind }) => kind === 'bulletin').length;
    planned = [];
    deployments.value = [];
    stage.value = 'resolve';
  }

  function announce(order: Order): GameEvent {
    const { fromId, toId, troops, faction } = order;
    const verb = game.isAttack(faction, toId) ? '進攻' : '調往';
    const text = `${FACTIONS[faction].name} ${troops} 萬自${game.get(fromId).name}${verb}${game.get(toId).name}。`;
    return { kind: 'move', text, fromIds: [fromId], toId };
  }

  function endTurn(): void {
    if (bulletin.value) return;
    // A month that ended the war is still told to the end, and can be skipped like any other.
    if (replaying.value) {
      skipReplay();
      return;
    }
    if (game.ended) return;
    pendingMove.value = null;
    planned = computerOrders(game);
    stage.value = 'deploy';
    replaying.value = true;
    addLog({ kind: 'turnChange', text: '—— 各軍部署 ——' });
    deployStep(++replayRun);
  }

  function chance(troops: number): number {
    const move = pendingMove.value;
    return move ? game.odds(move.fromId, move.toId, troops, 'roc') : 0;
  }

  addLog({ kind: 'move', text: OPENING_MESSAGE });
  game.openingEvents.forEach(addLog);

  const bulletin = computed(() =>
    game.bulletins.length > newsHeld.value ? (game.bulletins[0] ?? null) : null,
  );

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
    cancelOrder,
    endTurn,
    chance,
    replaying,
    turn,
    stage,
    deployments,
    focus,
    lastMove,
    bulletin,
    dismissBulletin,
    choose,
    setPosture,
  };
}
