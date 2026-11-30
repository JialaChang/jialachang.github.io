import { describe, expect, it } from 'vitest';
import { bleed, shrink } from './losses';
import { Province } from '../Province';
import type { Order } from '../types';

const order = (troops: number, fromId: Order['fromId'] = 'hebei'): Order => ({
  fromId,
  toId: 'henan',
  troops,
  faction: 'roc',
});

const total = (orders: Order[]) => orders.reduce((sum, { troops }) => sum + troops, 0);

describe('shrink', () => {
  it('cuts the orders down to the troops left', () => {
    const orders = [order(10), order(6, 'shanxi'), order(4, 'shandong')];
    shrink(orders, 12);
    expect(total(orders)).toBe(12);
  });

  it('gives what rounding leaves to the largest first', () => {
    const orders = [order(5), order(3, 'shanxi')];
    shrink(orders, 5);
    expect(orders.map(({ troops }) => troops)).toEqual([4, 1]);
  });

  it('wipes the orders out when nothing is left', () => {
    const orders = [order(5), order(3, 'shanxi')];
    shrink(orders, 0);
    expect(total(orders)).toBe(0);
  });

  it('leaves orders that carry no troops alone', () => {
    const orders = [order(0)];
    shrink(orders, 4);
    expect(total(orders)).toBe(0);
  });
});

describe('bleed', () => {
  const province = () => {
    const held = new Province('henan', 0, 0, 'roc', 10);
    held.force('gui').army = 5;
    return held;
  };

  it('shares losses among the defenders by their size', () => {
    const held = province();
    bleed(held, 6);
    expect(held.total).toBe(9);
    expect(held.force('roc').army).toBe(6);
    expect(held.force('gui').army).toBe(3);
  });

  it('can take the whole garrison', () => {
    const held = province();
    bleed(held, 15);
    expect(held.total).toBe(0);
    expect(held.force('roc').army).toBe(0);
    expect(held.force('gui').army).toBe(0);
  });

  it('makes no change for no loss', () => {
    const held = province();
    bleed(held, 0);
    expect(held.total).toBe(15);
  });
});
