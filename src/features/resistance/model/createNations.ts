import { Nation } from './Nation';
import type { NationId } from './types';

// A factory because a Nation mutates as capitals fall; each game needs fresh instances.
export function createNations(): Record<NationId, Nation> {
  return {
    roc: new Nation(
      'roc',
      [
        { locId: 'nanjing', hostId: 'nanjing', text: '' },
        { locId: 'chongqing', hostId: 'chongqing', text: '國民政府西遷重慶，定為陪都，抗戰到底！' },
      ],
      {
        move: ({ fromName, toName, attackers }) =>
          `我軍 ${attackers} 萬自${fromName}移駐${toName}。`,
        battleWin: ({ toName, attackers, defenders, remaining }) =>
          `我軍 ${attackers} 萬進攻${toName}，攻克${toName}！殲敵 ${defenders} 萬，我軍餘 ${remaining} 萬。`,
        battleLose: ({ toName, attackers, remaining }) =>
          `我軍 ${attackers} 萬強攻${toName}未克，全軍壯烈犧牲；敵守軍餘 ${remaining} 萬。`,
      },
    ),
    jap: new Nation(
      'jap',
      [],
      {
        move: ({ fromName, toName, attackers }) =>
          `日軍 ${attackers} 萬自${fromName}移動至${toName}。`,
        battleWin: ({ toName, attackers, defenders, remaining }) =>
          `日軍 ${attackers} 萬攻陷${toName}！我守軍 ${defenders} 萬悉數犧牲，敵軍餘 ${remaining} 萬。`,
        battleLose: ({ toName, attackers, remaining }) =>
          `日軍 ${attackers} 萬進犯${toName}未克，我守軍力戰卻敵，敵方全軍覆沒；守軍餘 ${remaining} 萬。`,
      },
      '東京',
    ),
  };
}
