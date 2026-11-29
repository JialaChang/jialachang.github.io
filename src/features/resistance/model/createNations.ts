import { FACTIONS } from '../data/war/factions';
import { Nation } from './Nation';
import type { NationId, NationNarrative, WarlordId } from './types';

// Regional armies fight beside the government, so their reports read like its own.
function alliedNarrative(name: string): NationNarrative {
  return {
    move: ({ fromName, toName, attackers }) =>
      `${name} ${attackers} 萬自${fromName}移駐${toName}。`,
    battleWin: ({ toName, attackers, defenderLoss, attackerLoss }) =>
      `${name} ${attackers} 萬攻克${toName}！殲敵 ${defenderLoss} 萬，折損 ${attackerLoss} 萬。`,
    battleLose: ({ fromName, toName, attackers, defenderLoss, attackerLoss }) =>
      `${name} ${attackers} 萬進攻${toName}未克，折損 ${attackerLoss} 萬，退回${fromName}；敵軍損失 ${defenderLoss} 萬。`,
  };
}

// The enemy's reports are written from the defenders' side.
function japaneseNarrative(name: string): NationNarrative {
  return {
    move: ({ fromName, toName, attackers }) =>
      `${name} ${attackers} 萬自${fromName}移動至${toName}。`,
    battleWin: ({ toName, attackers, defenderLoss, attackerLoss }) =>
      `${name} ${attackers} 萬攻陷${toName}！我守軍損失 ${defenderLoss} 萬，敵軍折損 ${attackerLoss} 萬。`,
    battleLose: ({ toName, attackers, defenderLoss, attackerLoss }) =>
      `${name} ${attackers} 萬進犯${toName}未克，我守軍力戰卻敵；敵軍折損 ${attackerLoss} 萬，我軍損失 ${defenderLoss} 萬。`,
  };
}

const WARLORDS: WarlordId[] = ['jinsui', 'gui', 'chuan', 'dian', 'ma'];

// A factory because a Nation mutates as capitals fall; each game needs fresh instances.
export function createNations(): Record<NationId, Nation> {
  const warlords = Object.fromEntries(
    WARLORDS.map((id) => [id, new Nation(id, [], alliedNarrative(FACTIONS[id].name))]),
  ) as Record<WarlordId, Nation>;

  return {
    ...warlords,
    roc: new Nation(
      'roc',
      [
        { locId: 'nanjing', hostId: 'nanjing', text: '' },
        { locId: 'hankou', hostId: 'hankou', text: '國民政府西遷，以武漢為抗戰中樞。' },
        {
          locId: 'chongqing',
          hostId: 'chongqing',
          cedes: ['sichuan'],
          text: '國民政府西遷重慶，定為陪都，抗戰到底！',
        },
      ],
      alliedNarrative('我軍'),
    ),
    jap: new Nation('jap', [], japaneseNarrative('日軍'), '東京'),
    manchukuo: new Nation('manchukuo', [], japaneseNarrative('偽滿軍')),
    wang: new Nation('wang', [], japaneseNarrative('汪偽軍')),
    ccp: new Nation('ccp', [], alliedNarrative(FACTIONS.ccp.name)),
    neutral: new Nation('neutral', [], alliedNarrative('')),
  };
}
