// Plays the 抗戰到底 game one command at a time, for a person or an AI agent to play by hand.
//
// The game is seeded, so each run replays the whole game from the log of commands and prints the
// position. See tools/play/README.md. play.sh bundles this file and runs it with node, so it needs
// no test runner (a sandboxed agent cannot always start one).
import fs from 'node:fs';
import type { Posture } from '../../src/features/resistance/data/war/diplomacy';
import { sideOf } from '../../src/features/resistance/data/war/factions';
import { computerOrders } from '../../src/features/resistance/model/ai';
import { enemyNeighbours, readyUnits } from '../../src/features/resistance/model/ai/planning';
import { Game } from '../../src/features/resistance/model/Game';
import { japaneseTrunk } from '../../src/features/resistance/model/economy/supply';
import type {
  ChoiceId,
  GameEvent,
  NationId,
  ProvinceId,
} from '../../src/features/resistance/model/types';

const DIR = process.env.PLAY_DIR;
const SEED = Number(process.env.PLAY_SEED ?? 1);

function play(dir: string): void {
  const logFile = `${dir}/log.txt`;
  const lines = fs.existsSync(logFile)
    ? fs
        .readFileSync(logFile, 'utf8')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
    : [];
  const game = new Game({ seed: SEED });
  let events: GameEvent[] = [...game.openingEvents];
  const notes: string[] = [];

  lines.forEach((line, index) => {
    const [cmd, ...args] = line.split(/\s+/);
    const fail = (why: string) => notes.push(`line ${index + 1} "${line}" rejected: ${why}`);
    if (game.ended) return fail('the game is over');
    if (cmd === 'A') {
      const [from, to, troops, faction = 'roc'] = args as [
        ProvinceId,
        ProvinceId,
        string,
        NationId?,
      ];
      if (!game.provinces.has(from) || !game.provinces.has(to)) return fail('unknown province');
      if (!game.targetsOf(from, faction).includes(to)) return fail('not a legal target');
      if (!game.order(from, to, Number(troops), faction)) return fail('no troops left to order');
    } else if (cmd === 'X') {
      const [from, to, faction = 'roc'] = args as [ProvinceId, ProvinceId, NationId?];
      game.cancelOrder(from, to, faction);
    } else if (cmd === 'Q') {
      // A query, not a move: the win chance of an attack. Only the last line's answer is shown.
      const [from, to, troops, faction = 'roc'] = args as [
        ProvinceId,
        ProvinceId,
        string,
        NationId?,
      ];
      if (lines.slice(index + 1).every((later) => later.startsWith('Q'))) {
        const chance = game.odds(from, to, Number(troops), faction).toFixed(2);
        notes.push(`odds ${from}->${to} with ${troops}: ${chance}`);
      }
    } else if (cmd === 'E') {
      if (game.awaitingChoice) return fail('a decision is waiting; use C <choice>');
      while (game.bulletins.length > 0) game.dismiss();
      events = game.resolveMonth(computerOrders(game));
    } else if (cmd === 'C') {
      // News ahead of the decision is read first, as the player would close it.
      while (game.bulletins[0] && !game.bulletins[0].choices && game.awaitingChoice) game.dismiss();
      const out = game.choose(args[0] as ChoiceId);
      if (out.length === 0) return fail('no such choice now');
      events.push(...out);
    } else if (cmd === 'P') {
      const out = game.setPosture(args[0] as Posture);
      if (out.length === 0) return fail('posture cannot change now');
      events.push(...out);
    } else fail('unknown command');
  });

  const out: string[] = [];
  const ended = game.ended ? ` — ENDED: ${JSON.stringify(game.result)}` : '';
  out.push(`== ${game.date} (turn ${game.turnNumber}) ${ended}`);
  const last = game.history.at(-1)!;
  out.push(
    `capital ${game.nations.roc.capital?.locId ?? 'lost'}; held ${last.held}; troops ours ${last.resistance} / Japan side ${last.japan}; resolve ours ${game.war.rocResolve} Japan ${game.war.japanResolve}; posture ${game.war.posture}`,
  );
  for (const note of notes) out.push(`NOTE ${note}`);
  out.push('-- your orders this month (carried out when you end it):');
  for (const order of game.orders) {
    out.push(`  ${order.fromId} -> ${order.toId} ${order.troops}`);
  }
  out.push('-- what happened last month:');
  for (const event of events.slice(-40)) out.push(`  [${event.kind}] ${event.text}`);
  if (game.bulletins.length > 0) {
    out.push('-- news waiting:');
    for (const bulletin of game.bulletins) {
      const decision = bulletin.choices
        ? ` | DECISION: ${bulletin.choices.map((choice) => choice.id).join(' / ')}`
        : '';
      out.push(`  ${bulletin.headline}${decision}`);
      if (bulletin.body) out.push(`    ${bulletin.body.slice(0, 160)}`);
    }
  }
  out.push(`-- Japan's supply line (trunk): ${[...japaneseTrunk(game)].join(' ')}`);
  const supplied = game.supplied();
  out.push('-- provinces (owner: armies by faction; * = cut off from supply):');
  for (const p of game.provinces.values()) {
    const armies = p
      .garrisons()
      .map(([faction, { army }]) => `${faction}${army}`)
      .join(' ');
    if (!armies && sideOf(p.owner) === 'neutral') continue;
    out.push(`  ${p.id} ${p.owner}${supplied.has(p.id) ? '' : ' *'}: ${armies || '-'}`);
  }
  // What the player cannot see on the real screen, for judging the game rather than playing it.
  if (process.env.PLAY_INSIDER) {
    out.push(
      '-- Japanese attacks that could come (their win chance if the whole adjacent army attacks):',
    );
    for (const p of game.provinces.values()) {
      if (sideOf(p.owner) !== 'resistance') continue;
      const threats = game.neighborsOf(p.id).flatMap((id) =>
        game
          .get(id)
          .garrisons()
          .filter(([faction, { army }]) => sideOf(faction) === 'japan' && army > 0)
          .map(([faction, { army }]) => {
            const chance = game.odds(id, p.id, army, faction).toFixed(2);
            return `${id} ${army} (${chance})`;
          }),
      );
      if (threats.length) out.push(`  ${p.id} (ours ${p.total}) <- ${threats.join(', ')}`);
    }
  }
  out.push(
    '-- your units with troops still to order (odds count the orders already given on the same target):',
  );
  for (const unit of readyUnits(game, (faction) => faction === 'roc', game.orders)) {
    if (unit.army <= 0) continue;
    const attacks = enemyNeighbours(game, unit.province, 'roc')
      .filter((enemy) => game.targetsOf(unit.province.id, 'roc').includes(enemy.id))
      .map(
        (enemy) =>
          `${enemy.id} ${game.odds(unit.province.id, enemy.id, unit.army, 'roc').toFixed(2)}`,
      );
    const friendly = game
      .targetsOf(unit.province.id, 'roc')
      .filter((id) => !game.isAttack('roc', id));
    out.push(
      `  ${unit.province.id} army ${unit.army} | attack: ${attacks.join(', ') || '-'} | move to: ${friendly.join(', ')}`,
    );
  }
  fs.writeFileSync(`${dir}/report.txt`, `${out.join('\n')}\n`);
}

if (!DIR) throw new Error('set PLAY_DIR to the game directory');
play(DIR);
