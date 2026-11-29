<script setup lang="ts">
const GROUPS = [
  {
    name: '操作',
    rules: [
      '先點己方駐軍省份，再點目標下令調兵或進攻，可下多道命令。',
      '按住 Ctrl 點目標，直接下令調動全部兵力。',
      '命令在「結束回合」時一併執行；在右側省份情報可取消命令。',
      '按空白鍵或 Esc 關閉戰報；抉擇事件必須作答。',
    ],
  },
  {
    name: '作戰',
    rules: [
      '每月雙方同時部署，月底一併結算。',
      '一省部隊可分兵多路；數省部隊可合攻一省。',
      '出發的部隊不參與原省防守；調往友方省份的援軍先行抵達，與守軍共同防守。',
      '雙方互攻時先在野外遭遇，勝者再攻城。',
      '院轄市無兵駐守，而所在省份為敵所據，即為敵接收。',
      '地形越險要，守方越有利；隔河進攻也較吃虧。',
      '同省友軍共同防守；戰敗殘部退往相鄰的友好省份。',
      '中央軍進攻時，當地游擊隊一併參戰。',
    ],
  },
  {
    name: '徵兵與補給',
    rules: [
      '每月依省份人口徵兵。',
      '斷補給：戰力八折，每月減員一成，不能徵兵。',
      '日軍只要佔有港口，每月還會從本土增兵。',
    ],
  },
  {
    name: '統一戰線',
    rules: [
      '地方軍與中共信任達 50 即加入，加入後不退出。',
      '日方拉攏過頭，未加入的地方軍會叛降。',
      '「對日態度」可選抗戰或議和：議和削弱日軍攻勢，卻磨損我方決心與徵兵。',
      '加入後可互相進出轄區，部隊仍由各軍指揮。',
      '友軍收復失地，歸還原主。',
      '中共加入後在敵後展開游擊。',
    ],
  },
  {
    name: '勝負',
    rules: [
      '首都失守依序遷往漢口、重慶，全部失守即戰敗。',
      '守住首都到民國三十四年八月，或光復全境，即勝利。',
    ],
  },
];
</script>

<template>
  <div class="rules">
    <section v-for="group in GROUPS" :key="group.name" class="group">
      <h4 class="name">{{ group.name }}</h4>
      <ul>
        <li v-for="rule in group.rules" :key="rule">{{ rule }}</li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
/* Flows into as many columns as fit, without splitting a group between them. */
.rules {
  columns: 2 17em;
  column-gap: 24px;
}

.group {
  break-inside: avoid;
  margin-bottom: 12px;
}

.name {
  font-size: 0.82rem;
  letter-spacing: 0.25em;
}

.group ul {
  padding-left: 1.3em;
  font-size: 0.82rem;
  line-height: 1.8;
}
</style>
