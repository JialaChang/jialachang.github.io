export interface Epoch {
  name: string;
  // Progress at which a civilisation enters it.
  from: number;
}

export const EPOCHS: Epoch[] = [
  { name: '石器時代', from: 0 },
  { name: '農耕時代', from: 13 },
  { name: '蒸汽時代', from: 27 },
  { name: '電氣時代', from: 42 },
  { name: '資訊時代', from: 58 },
  { name: '太空時代', from: 76 },
];
