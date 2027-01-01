// What the scenes that compare texts and count names work out from them.
import { expect, test } from 'vitest';
import { findCommonPieces, markDifferences } from '../engine/scenes/parts/differences.ts';
import { ticksOf } from '../engine/scenes/plot/ticks.ts';
import { linesWith } from '../engine/scenes/uses/schema.ts';

/** The letters of a text that are marked, the others as dots. */
const marked = (text: string, marks: boolean[]) =>
    [...text].map((letter, index) => (marks[index] ? letter : '.')).join('');

test('what differs between copies is marked in each, and what is the same in all is not', () => {
    const copies = ['load("city1");', 'load("city2");', 'load("city1");'];
    for (const [index, marks] of markDifferences(copies).entries()) {
        expect(marked(copies[index], marks)).toContain(copies[index][10]);
        expect(marked(copies[index], marks)).toMatch(/^\.{6}/);
        expect(marked(copies[index], marks)).toMatch(/\.{3}$/);
    }
    expect(markDifferences(['a = 1;', 'a = 1;']).flat()).not.toContain(true);
    // One has more words than the others: a word that differs is still marked in all of them.
    const uneven = ['f(a, b)', 'f(a, b, c)', 'f(x, b)'];
    expect(markDifferences(uneven).map((marks, index) => marked(uneven[index], marks))).toEqual([
        '..a....',
        '..a..., c.',
        '..x....',
    ]);
});

test('of a text that went through a filter, the letters that came out are the ones that stayed', () => {
    expect(marked('Łódź', findCommonPieces([...'Łódź'], [...'ódź']))).toBe('.ódź');
    expect(marked('a-b-c', findCommonPieces([...'a-b-c'], [...'abc']))).toBe('a.b.c');
});

test('a name is found as a whole word only', () => {
    expect(linesWith('cart', ['cart = 1', 'carts = 2', 'x = my_cart', 'pay(cart)'])).toEqual([1, 4]);
});

test('an axis goes in round steps past its values, and from zero when they come near it', () => {
    expect(ticksOf([3, 112.2], 6)).toEqual([0, 20, 40, 60, 80, 100, 120]);
    expect(ticksOf([0.1, 0.3], 4)).toEqual([0, 0.1, 0.2, 0.3]);
    expect(ticksOf([5, 5], 4)).toHaveLength(5);
});
