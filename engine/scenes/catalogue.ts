// The catalogue of scenes as markdown, written from the scenes themselves, so that it cannot drift from the code.
import { z } from 'zod';
import { GROUPS, type Meta } from './meta.ts';
import { ID, ID_WORDS } from './parts/rules.ts';
import { KINDS } from './schemas.ts';

type Json = {
    type?: string;
    const?: unknown;
    enum?: unknown[];
    description?: string;
    properties?: Record<string, Json>;
    required?: string[];
    items?: Json | false;
    prefixItems?: Json[];
    minItems?: number;
    maxItems?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    minimum?: number;
    maximum?: number;
    default?: unknown;
};

const GALLERY_COLUMNS = 4;

function range(least?: number, most?: number): string {
    if (least === most) return `${most}`;
    return least ? `${least} to ${most}` : `up to ${most}`;
}

/** The least and the most of a number. A whole number without a limit of its own has the limits of what a number can hold. */
function limits({ minimum = Number.NEGATIVE_INFINITY, maximum = Number.POSITIVE_INFINITY }: Json): string {
    return `${minimum > Number.MIN_SAFE_INTEGER ? ` from ${minimum}` : ''}${maximum < Number.MAX_SAFE_INTEGER ? ` to ${maximum}` : ''}`;
}

function kind(field: Json): string {
    if (field.enum) return field.enum.map((value) => `\`${value}\``).join(' or ');
    if (field.type === 'string')
        return [
            field.pattern === ID.source ? 'an id' : 'text',
            field.minLength && field.minLength > 1 && `at least ${field.minLength}`,
            field.maxLength && `up to ${field.maxLength}`,
        ]
            .filter(Boolean)
            .join(', ');
    if (field.type === 'integer') return `a whole number${limits(field)}`;
    if (field.type === 'number') return `a number${limits(field)}`;
    if (field.type === 'boolean') return field.const === undefined ? 'true or false' : `\`${field.const}\``;
    if (field.prefixItems)
        return `${field.prefixItems.length} ${field.prefixItems.every((each) => each.type === 'integer') ? 'whole numbers' : 'numbers'}`;
    if (field.type === 'array' && field.items) {
        const list = field.maxItems === undefined ? 'a list' : `a list of ${range(field.minItems, field.maxItems)}`;
        return `${list}, each${field.items.type === 'object' ? '' : ` ${kind(field.items)}`}`;
    }
    return '';
}

function innerOf(field: Json): Json | undefined {
    const held = field.type === 'array' ? field.items : field;
    return held && held.type === 'object' ? held : undefined;
}

/** The fields of an object, one a line, the fields of what they hold indented under them. */
function fields(object: Json, indent = ''): string[] {
    return Object.entries(object.properties ?? {}).flatMap(([name, field]) => {
        if (name === 'type' && field.const) return [];
        const inner = innerOf(field);
        const optional = object.required?.includes(name) && field.default === undefined ? '' : ' (optional)';
        // Without the full stop a description ends in: the line ends in one, or in a colon before the fields of a list.
        const said = [kind(field), field.description].filter(Boolean).join('. ').replace(/\.$/, '');
        const line = `${indent}- \`${name}\`${optional}:${said ? ` ${said}${inner && field.type === 'array' ? ':' : '.'}` : ''}`;
        return [line, ...(inner ? fields(inner, `${indent}    `) : [])];
    });
}

const headingOf = (name: string) => `\`${name}\`: ${KINDS[name as keyof typeof KINDS].meta.question}`;

function described(name: string, shown: boolean): string[] {
    const { schema, meta } = KINDS[name as keyof typeof KINDS];
    const out = [
        '',
        `### ${headingOf(name)}`,
        '',
        `**When to use:** ${meta.use}`,
        '',
        `**When not to use:** ${meta.avoid}`,
        '',
    ];
    out.push(...fields(z.toJSONSchema(schema, { io: 'input' }) as Json));
    if (shown) out.push('', '```json', JSON.stringify(meta.example, null, 2), '```');
    return out;
}

const kindsOf = (group: Meta<unknown>['group'], without: string[]) =>
    Object.keys(KINDS).filter(
        (name) => KINDS[name as keyof typeof KINDS].meta.group === group && !without.includes(name),
    );

export function catalogueIndex(without: string[] = []): string {
    const groups = GROUPS.map((group) => ({ group, kinds: kindsOf(group, without) })).filter(
        ({ kinds }) => kinds.length,
    );
    return groups
        .map(
            ({ group, kinds }) =>
                `${[group, ...kinds.map((name) => `${name}: ${KINDS[name as keyof typeof KINDS].meta.question}`)].join('\n')}\n`,
        )
        .join('\n');
}

/** Some kinds of scene, each whole and with an example. One of those in `without` says first that the viewer turned it off. */
export function catalogueOf(chosen: string[], without: string[] = []): string {
    const unknown = chosen.find((name) => !Object.hasOwn(KINDS, name));
    if (unknown !== undefined)
        throw new Error(`there is no scene ${unknown}: there are ${Object.keys(KINDS).join(', ')}`);
    const kinds = chosen.map((name) => {
        const off = without.includes(name) ? 'Turned off by the viewer for this course: do not use it.\n\n' : '';
        return `${off}${described(name, true).join('\n').trim()}\n`;
    });
    // What an id is, the whole catalogue says once; kinds read alone say it when one of them has one.
    return kinds.join('\n') + (kinds.some((kind) => kind.includes(': an id.')) ? `\nAn id is ${ID_WORDS}.\n` : '');
}

export function catalogue(without: string[] = []): string {
    const out = [
        '# Scenes',
        '',
        'All scenes a lesson can use, grouped by what they show. This file is generated from `engine/scenes` by',
        '`lecture catalogue --all`. Do not edit it by hand.',
        '',
        'A segment selects its scene with `type` and sets the fields listed below. A segment without a scene keeps the',
        `previous one. \`lecture catalogue <type>\` prints one scene with an example. An id is ${ID_WORDS}.`,
        '`text, up to 40` means at most 40 characters.',
    ];
    for (const group of GROUPS) {
        const kinds = kindsOf(group, without);
        if (!kinds.length) continue;
        out.push('', `## ${group}`);
        for (const name of kinds) out.push(...described(name, false));
    }
    if (without.length) out.push('', `Turned off by the viewer for this course: ${without.join(', ')}.`);
    return `${out.join('\n')}\n`;
}

const pictureOf = (name: string, width: number) =>
    `<img src="pictures/scenes/${name}.webp" width="${width}" alt="The scene ${name}">`;

/** The address GitHub gives a heading. */
const anchorOf = (heading: string) =>
    heading
        .toLowerCase()
        .replace(/[^\p{L}\p{N} -]/gu, '')
        .replaceAll(' ', '-');

function galleryOf(names: string[]): string[] {
    const cells = names.map(
        (name) =>
            `<td align="center"><a href="#${anchorOf(headingOf(name))}">${pictureOf(name, 190)}<br>${name}</a></td>`,
    );
    const rows = Array.from({ length: Math.ceil(cells.length / GALLERY_COLUMNS) }, (_, row) =>
        cells.slice(row * GALLERY_COLUMNS, (row + 1) * GALLERY_COLUMNS),
    );
    return ['<table>', ...rows.flatMap((row) => ['<tr>', ...row, '</tr>']), '</table>'];
}

/** docs/scenes.md: the catalogue for people, with a picture of every kind. An agent reads it without them. */
export function illustratedCatalogue(): string {
    const [first, ...groups] = catalogue().split(/^(?=## )/m);
    const gallery = GROUPS.flatMap((group) => ['', `**${group}**`, '', ...galleryOf(kindsOf(group, []))]);
    const illustrated = groups.map((group) =>
        group.replace(/^### `(.+?)`.*$/gm, (heading, name: string) => `${heading}\n\n${pictureOf(name, 480)}`),
    );
    return [first, `## At a glance\n${gallery.join('\n')}\n\n`, ...illustrated].join('');
}
