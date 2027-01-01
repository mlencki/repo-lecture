import { expect, test } from 'vitest';
import { splitCaptions } from '../engine/server/lesson/film/captions.ts';

const textsOf = (text: string) => splitCaptions(text).map((caption) => caption.text);

test('a caption ends with a sentence where one fits', () => {
    expect(
        textsOf(
            'Now forget one line, the one where the server drops its own sender. One sender is always left. The channel never closes, and the server waits for a goodbye from itself.',
        ),
    ).toEqual([
        'Now forget one line, the one where the server drops its own sender. One sender is always left.',
        'The channel never closes, and the server waits for a goodbye from itself.',
    ]);
});

test('a caption also ends before a sentence that begins with a small letter, but not after an abbreviation', () => {
    expect(
        textsOf(
            'You stand in a project, and your agent has to explain all of it to you. repo-lecture makes a course for that.',
        ),
    ).toEqual([
        'You stand in a project, and your agent has to explain all of it to you.',
        'repo-lecture makes a course for that.',
    ]);
    const captions = textsOf(
        'The survey lists every folder with settings, documents, containers, tests, etc. and the agent reads that list first.',
    );
    for (const caption of captions) expect(caption).not.toMatch(/etc\.$/);
});

test('a sentence too long for one caption is parted at a comma, though more words would fit', () => {
    expect(
        textsOf(
            'Two pages say more than this lesson does: how the router finds a route, and what exactly the answer to an empty cart means.',
        ),
    ).toEqual([
        'Two pages say more than this lesson does: how the router finds a route,',
        'and what exactly the answer to an empty cart means.',
    ]);
});

test('a sentence without a comma is parted between words, and neither one nor two of them are left alone', () => {
    const captions = textsOf(
        'The handler that makes the order from the cart of a customer also charges the card of the customer now.',
    );
    expect(captions).toHaveLength(2);
    for (const caption of captions) expect(caption.split(' ').length).toBeGreaterThan(2);
});

test('no word is lost, no caption is longer than two lines hold, and one follows another', () => {
    const word = 'x'.repeat(130);
    const text = `Yes. ${word} is one  word.\nThe cart, the order and the charge: ${'all of it is there and '.repeat(12)}done.`;
    const captions = splitCaptions(text);
    expect(captions.map((caption) => caption.text).join(' ')).toBe(text.split(/\s+/).join(' '));
    for (const caption of captions)
        expect(caption.text === word || caption.text.length <= 100, caption.text).toBe(true);
    expect(captions[0].from).toBe(0);
    expect(captions.at(-1)?.to).toBe(1);
    for (const [index, { from }] of captions.entries()) if (index) expect(from).toBe(captions[index - 1].to);
});
