import type { BodyState } from '../simulation/physics';

export interface Solution {
  name: string;
  description: string;
  stars: BodyState[];
}

// Initial conditions that produce known periodic or hierarchical three-body orbits.
export const SPECIAL_SOLUTIONS: Solution[] = [
  {
    name: 'Figure-8 8字型',
    description: '三顆等重的星沿同一條 8 字軌道彼此追逐',
    stars: [
      { mass: 1, pos: [0.97000436, -0.24308753, 0], vel: [0.466203685, 0.43236573, 0] },
      { mass: 1, pos: [-0.97000436, 0.24308753, 0], vel: [0.466203685, 0.43236573, 0] },
      { mass: 1, pos: [0, 0, 0], vel: [-0.93240737, -0.86473146, 0] },
    ],
  },
  {
    name: '拉格朗日等邊三角形',
    description: '三星分立三角形頂點一起旋轉，平衡極易瓦解',
    stars: [
      { mass: 1, pos: [1, 0, 0], vel: [0, 0.759836, 0] },
      { mass: 1, pos: [-0.5, 0.866025, 0], vel: [-0.658037, -0.379918, 0] },
      { mass: 1, pos: [-0.5, -0.866025, 0], vel: [0.658037, -0.379918, 0] },
    ],
  },
  {
    name: '正交階層系統',
    description: '緊密雙星與遠方第三星，軌道面互相垂直',
    stars: [
      { mass: 1, pos: [2.666667, 0, 0.5], vel: [0, 0.911231, 0] },
      { mass: 1, pos: [2.666667, 0, -0.5], vel: [0, -0.502983, 0] },
      { mass: 1, pos: [-5.333333, 0, 0], vel: [0, -0.408248, 0] },
    ],
  },
  {
    name: '翻轉八字',
    description: '同樣的 8 字軌道，傾斜四十五度',
    stars: [
      {
        mass: 1,
        pos: [0.97000436, -0.1718888, -0.1718888],
        vel: [0.466203685, 0.3057287, 0.3057287],
      },
      {
        mass: 1,
        pos: [-0.97000436, 0.1718888, 0.1718888],
        vel: [0.466203685, 0.3057287, 0.3057287],
      },
      { mass: 1, pos: [0, 0, 0], vel: [-0.93240737, -0.6114574, -0.6114574] },
    ],
  },
  {
    name: '垂直牽引雙星',
    description: '雙星互繞，第三星從垂直方向牽引',
    stars: [
      { mass: 1, pos: [1.333333, 0.5, 0], vel: [-0.707107, 0, 0.288675] },
      { mass: 1, pos: [1.333333, -0.5, 0], vel: [0.707107, 0, 0.288675] },
      { mass: 1, pos: [-2.666667, 0, 0], vel: [0, 0, -0.57735] },
    ],
  },
  {
    name: 'O_26(1.1)',
    description: '兩顆等重星與一顆稍重星的週期軌道',
    stars: [
      { mass: 1.1, pos: [0, 0, 0.617173], vel: [-0.919344, -0.525889, 0] },
      { mass: 1.0, pos: [-1, 0, 0], vel: [0.505639, 0.289239, 0.00634784] },
      { mass: 1.0, pos: [1, 0, 0], vel: [0.505639, 0.289239, -0.00634784] },
    ],
  },
];
