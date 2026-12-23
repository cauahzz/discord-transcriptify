/// <reference types="node" />
import { isDeepStrictEqual } from 'node:util';
// by its own name, so what is tested is what the package exports once built
import {
  allPlaces,
  applyFormat,
  canPlace,
  countComponents,
  createEditor,
  createPiece,
  duplicatePiece,
  exportMessage,
  findPiece,
  findProblems,
  importMessage,
  insertPiece,
  linesOf,
  locate,
  movePiece,
  nearestLine,
  newPiece,
  pathOf,
  placeBeside,
  placesFor,
  removePiece,
  resolvePath,
  SLOTS,
  sourceOffset,
  swapPiece,
  updatePiece,
  walk,
  type Allow,
  type Format,
  type JsonObject,
  type Kind,
  type Mode,
  type NewKind,
  type Piece,
  type ProblemCode,
} from 'discord-message-editor/core';

let failures = 0;

function check(name: string, actual: unknown, expected: unknown) {
  const ok = isDeepStrictEqual(actual, expected);
  if (!ok) failures++;
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}`);
  if (!ok) console.log(`        expected ${JSON.stringify(expected)}\n        received ${JSON.stringify(actual)}`);
}

const ACTION_ROW = 1;
const V2 = 1 << 15;

function open(json: unknown, mode: Mode = 'components'): Piece {
  const imported = importMessage(json, mode);
  if (!imported.ok) throw new Error(imported.code);
  return imported.drafts[imported.mode]!;
}

/** Only the kinds, which is the shape: `container(text row(button))`. */
function shape(piece: Piece): string {
  const inner = Object.values(piece.slots).flat().map(shape).join(' ');
  return inner ? `${piece.kind}(${inner})` : piece.kind;
}

const first = (root: Piece, kind: Kind, skip = 0): Piece => [...walk(root)].filter((p) => p.kind === kind)[skip];
const last = (root: Piece, slot = 'components') => ({ parent: root.key, slot, index: root.slots[slot].length });

const text = (content: string) => ({ type: 10, content });
const button = (label: string, custom_id = label) => ({ type: 2, style: 1, label, custom_id });
const row = (...components: unknown[]) => ({ type: ACTION_ROW, components });
const menu = (custom_id: string) => ({ type: 3, custom_id, options: [{ label: 'A', value: 'a' }] });
const thumbnail = (url: string) => ({ type: 11, media: { url } });
const gallery = (...urls: string[]) => ({ type: 12, items: urls.map((url) => ({ media: { url } })) });
const section = (accessory: unknown, ...components: unknown[]) => ({ type: 9, components, accessory });
const container = (...components: unknown[]) => ({ type: 17, components });
const PICTURE = 'https://example.com/a.png';

console.log('what goes where');
{
  const accepted: Record<string, string> = {
    layout: 'row button select section text thumbnail gallery media file separator container',
    container: 'row button select section text thumbnail gallery media file separator',
    'section components': 'text',
    'section accessory': 'button thumbnail media',
    'row components': 'button',
    gallery: 'thumbnail media',
    message: 'embed',
    'message components': 'row button select',
    embed: 'field',
  };
  const kinds: NewKind[] = [
    'embed',
    'field',
    'row',
    'button',
    'select',
    'section',
    'text',
    'thumbnail',
    'gallery',
    'media',
    'file',
    'separator',
    'container',
  ];
  const layout = open([section(thumbnail(''), text('a')), row(button('a')), gallery(PICTURE), container()]);
  const message = open({ content: 'a', embeds: [{ title: 'a' }], components: [row(button('a'))] });
  for (const [where, expected] of Object.entries(accepted)) {
    const [kind, slot] = where.split(' ') as [Kind, string | undefined];
    const root = kind === 'message' || kind === 'embed' ? message : layout;
    const parent = first(root, kind);
    const place = { parent: parent.key, slot: slot ?? Object.keys(parent.slots)[0], index: 0 };
    const taken = kinds.filter((each) => canPlace(root, newPiece(each), place) === null);
    check(where, taken.join(' '), expected);
  }
}

console.log('how many');
{
  const refusal = (root: Piece, kind: NewKind, parent: Piece, slot: string) =>
    canPlace(root, newPiece(kind), { parent: parent.key, slot, index: 0 });
  const many = <T>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i));
  const fullRow = open([row(...many(5, (i) => button(`b${i}`)))]);
  check('five buttons', refusal(fullRow, 'button', first(fullRow, 'row'), 'components'), { code: 'full', limit: 5 });
  const menuRow = open([row(menu('m'))]);
  check('a menu has the row for itself', refusal(menuRow, 'button', first(menuRow, 'row'), 'components'), {
    code: 'mixedRow',
  });
  const fullSection = open([section(button('b'), text('1'), text('2'), text('3'))]);
  check('three texts', refusal(fullSection, 'text', first(fullSection, 'section'), 'components'), {
    code: 'full',
    limit: 3,
  });
  check('one accessory', refusal(fullSection, 'button', first(fullSection, 'section'), 'accessory'), {
    code: 'full',
    limit: 1,
  });
  const fullGallery = open([gallery(...many(10, () => PICTURE))]);
  check('ten images', refusal(fullGallery, 'media', first(fullGallery, 'gallery'), 'items'), {
    code: 'full',
    limit: 10,
  });
  const fullEmbeds = open({ embeds: many(10, () => ({ title: 'a' })) });
  check('ten embeds', refusal(fullEmbeds, 'embed', fullEmbeds, 'embeds'), { code: 'full', limit: 10 });
  const fullFields = open({ embeds: [{ fields: many(25, () => ({ name: 'a', value: 'b' })) }] });
  check('25 fields', refusal(fullFields, 'field', first(fullFields, 'embed'), 'fields'), { code: 'full', limit: 25 });
  const fullRows = open({ content: 'a', components: many(5, (i) => row(button(`b${i}`))) });
  check('five rows', refusal(fullRows, 'row', fullRows, 'components'), { code: 'full', limit: 5 });
  const nearly = open([container(...many(38, () => text('a')))]);
  check('39 pieces, with the ones inside', countComponents(nearly), 39);
  check('the 40th', refusal(nearly, 'text', nearly, 'components'), null);
  check('a button also needs its row', refusal(nearly, 'button', nearly, 'components'), {
    code: 'tooManyPieces',
    limit: 40,
  });
  const over = open(many(45, () => text('a')));
  const moved = movePiece(over, over.slots.components[0].key, last(over));
  check('a message that came with too many can still be put in order', moved.ok, true);
}

console.log('what the page takes');
{
  const allow: Allow = { content: true, embed: 1, button: 1 };
  const root = open({ content: 'a', embeds: [{ title: 'a' }] });
  const at = (slot: string) => ({ parent: root.key, slot, index: 0 });
  check('one embed', canPlace(root, newPiece('embed'), at('embeds'), allow), { code: 'tooManyOfKind', limit: 1 });
  check('a button, with its row', canPlace(root, newPiece('button'), at('components'), allow), null);
  check('no menu', canPlace(root, newPiece('select'), at('components'), allow), { code: 'notAllowed' });
  const more = findProblems(open({ embeds: [{ title: 'a' }, { title: 'b' }] }), allow);
  check(
    'what came with more is a problem',
    more.map(({ code, limit, count }) => [code, limit, count]),
    [['tooManyOfKind', 1, 2]]
  );
}

console.log('moving');
{
  const move = (root: Piece, piece: Piece, place: { parent: string; slot: string; index: number }) => {
    const result = movePiece(root, piece.key, place);
    return result.ok ? shape(result.root) : result.refusal.code;
  };
  const list = open([text('1'), text('2'), text('3')]);
  const texts = (root: Piece) => root.slots.components.map((piece) => piece.data.content).join('');
  const to = (from: number, index: number) => {
    const result = movePiece(list, list.slots.components[from].key, { parent: list.key, slot: 'components', index });
    return result.ok && texts(result.root);
  };
  check('down', to(0, 2), '213');
  check('to the end', to(0, 3), '231');
  check('up', to(2, 0), '312');
  const same = movePiece(list, list.slots.components[1].key, { parent: list.key, slot: 'components', index: 2 });
  check('where it is changes nothing', same.ok && same.root === list, true);

  const boxed = open([container(text('a')), text('b')]);
  const box = first(boxed, 'container');
  check('inside itself', move(boxed, box, { parent: box.key, slot: 'components', index: 0 }), 'insideItself');
  check(
    'the last text out of a container',
    move(boxed, first(boxed, 'text'), last(boxed)),
    'layout(container text text)'
  );

  const rows = open([row(button('a')), row(button('b'), button('c'))]);
  const second = first(rows, 'row', 1);
  check(
    'the last button takes its row along',
    move(rows, first(rows, 'button'), { parent: second.key, slot: 'components', index: 0 }),
    'layout(row(button button button))'
  );
  check(
    'a button alone gets a row',
    move(rows, first(rows, 'button', 1), last(rows)),
    'layout(row(button) row(button) row(button))'
  );
  const alone = movePiece(rows, first(rows, 'button').key, { parent: rows.key, slot: 'components', index: 1 });
  check('beside its own row, nothing changes', alone.ok && alone.root === rows, true);

  const withAccessory = open([text('0'), section(button('go'), text('1'), text('2')), text('3')]);
  check(
    'an accessory out of its section leaves the texts',
    move(withAccessory, first(withAccessory, 'button'), { parent: withAccessory.key, slot: 'components', index: 1 }),
    'layout(text row(button) text text text)'
  );
  const pictured = open([section(thumbnail(PICTURE), text('1')), gallery(PICTURE)]);
  check(
    'the image of a section into a gallery',
    move(pictured, first(pictured, 'thumbnail'), { parent: first(pictured, 'gallery').key, slot: 'items', index: 1 }),
    'layout(text gallery(media media))'
  );
  check(
    'the only text out of a section leaves the image',
    move(pictured, first(pictured, 'text'), last(pictured)),
    'layout(gallery(media) gallery(media) text)'
  );
  const blank = open([section(thumbnail(''), text('1')), row(button('a'))]);
  check(
    'a button into the blank of a section',
    move(blank, first(blank, 'button'), { parent: first(blank, 'section').key, slot: 'accessory', index: 0 }),
    'layout(section(text button))'
  );
  check('a piece that is gone', movePiece(blank, 'nope', last(blank)), { ok: false, refusal: { code: 'gone' } });
}

console.log('one place at a time');
{
  let root = open([text('a'), container(text('b')), row(button('c'))]);
  const { key } = first(root, 'text');
  const steps: string[] = [];
  for (let place = placeBeside(root, key, 1); place; place = placeBeside(root, key, 1)) {
    const result = movePiece(root, key, place);
    if (!result.ok || steps.length > 9) break;
    root = result.root;
    steps.push(pathOf(root, key)!);
  }
  check('down, through a container', steps, [
    'components.0.components.0',
    'components.0.components.1',
    'components.1',
    'components.2',
  ]);
  const up = placeBeside(root, key, -1)!;
  const back = movePiece(root, key, up);
  check('and back', back.ok && pathOf(back.root, key), 'components.1');
  const only = open([row(button('a'))]);
  check('nowhere to go', placeBeside(only, first(only, 'button').key, 1), null);
}

console.log('taking out and copying');
{
  const root = open([section(button('a'), text('1')), row(button('b')), gallery(PICTURE)]);
  check('an accessory', shape(removePiece(root, first(root, 'button').key)), 'layout(text row(button) gallery(media))');
  check(
    'the only button of a row',
    shape(removePiece(root, first(root, 'button', 1).key)),
    'layout(section(text button) gallery(media))'
  );
  check(
    'the only image',
    shape(removePiece(root, first(root, 'media').key)),
    'layout(section(text button) row(button))'
  );
  check(
    'the only text of a section',
    shape(removePiece(root, first(root, 'text').key)),
    'layout(row(button) row(button) gallery(media))'
  );
  const copied = duplicatePiece(root, first(root, 'section').key);
  const ids = copied.ok ? [...walk(copied.root)].flatMap((p) => (p.data.custom_id as string) ?? []) : [];
  check('a copy has an id of its own', ids, ['a', 'a_2', 'b']);
  const keys = copied.ok ? [...walk(copied.root)].map((p) => p.key) : [];
  check('and keys of its own', new Set(keys).size, keys.length);
}

console.log('any sequence of steps');
{
  // always the same numbers, so that a failure can be seen again
  let seed = 7;
  const random = (limit: number) => {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    return Math.floor((seed / 2 ** 31) * limit);
  };
  const STRUCTURE: ProblemCode[] = ['notHere', 'mixedRow', 'tooMany', 'tooFew', 'tooManyPieces', 'duplicateId'];
  const kinds = Object.keys(SLOTS).filter((kind) => !['message', 'layout', 'unknown'].includes(kind)) as NewKind[];
  const broken: string[] = [];
  let done = 0;
  let deepest = 0;
  for (let run = 0; run < 2000 && broken.length === 0; run++) {
    let root = run % 2 ? open({ content: 'a' }) : createPiece('layout');
    for (let step = 0; step < (run % 20 ? 25 : 200); step++) {
      const pieces = [...walk(root)];
      const places = [...allPlaces(root)];
      const place = places[random(places.length)];
      const piece = pieces[random(pieces.length)];
      const action = random(5);
      const before = shape(root);
      const result =
        action < 2
          ? insertPiece(root, newPiece(kinds[random(kinds.length)]), place)
          : action === 2
            ? movePiece(root, piece.key, place)
            : action === 3
              ? duplicatePiece(root, piece.key)
              : { ok: true as const, root: random(3) ? root : removePiece(root, piece.key), key: '' };
      if (!result.ok) continue;
      done++;
      root = result.root;
      deepest = Math.max(deepest, countComponents(root));
      const wrong = findProblems(root).filter(({ code }) => STRUCTURE.includes(code));
      const keys = [...walk(root)].map(({ key }) => key);
      const isLost = action === 2 && !findPiece(root, piece.key);
      if (wrong.length || new Set(keys).size !== keys.length || isLost)
        broken.push(`${before} -> ${shape(root)} ${JSON.stringify(wrong)}`);
    }
  }
  check('never leave a message Discord refuses for its structure', broken, []);
  check('and did something', [done > 10000, deepest], [true, 40]);
}

console.log('in and out');
{
  const full: JsonObject = {
    flags: V2,
    components: [
      { ...text('hi'), id: 4 },
      section(thumbnail(PICTURE), text('1'), text('2')),
      section({ type: 2, style: 5, label: 'Go', url: 'https://example.com' }, text('1')),
      { type: 12, items: [{ media: { url: PICTURE }, description: 'a', spoiler: true }] },
      { type: 13, file: { url: 'attachment://a.pdf' }, spoiler: false },
      { type: 14, divider: false, spacing: 2 },
      {
        ...container(row(button('a'), { ...button('b'), emoji: { id: '1', name: 'x' }, disabled: true })),
        accent_color: 0,
      },
      row({ ...menu('m'), placeholder: 'p', min_values: 0, max_values: 1 }),
      row({ type: 5, custom_id: 'u', default_values: [{ id: '1', type: 'user' }] }),
      { type: 24, items: [{ label: 'new', components: [text('x')] }] },
    ],
    allowed_mentions: { parse: [] },
  };
  check('Components V2 comes out as it went in', exportMessage(open(full)), full);
  const classic: JsonObject = {
    content: 'hi',
    tts: false,
    embeds: [
      {
        title: 't',
        color: 0,
        author: { name: 'a', icon_url: PICTURE },
        fields: [{ name: 'n', value: 'v', inline: true }],
        something_new: { deep: [1, 2] },
      },
    ],
    components: [row(button('a')), row({ type: 25, groups: [] })],
    flags: 4,
  };
  check('so does a message with embeds', exportMessage(open(classic)), classic);
  check('from its text', exportMessage(open(JSON.stringify(classic))), classic);
  check(
    'without the blanks',
    exportMessage(
      open({ content: '', embeds: [{ title: 'a', description: '', author: { name: '' }, fields: [] }, {}] })
    ),
    { embeds: [{ title: 'a' }] }
  );
  check(
    'a button only has the parts of its style',
    exportMessage(open([row({ type: 2, style: 5, label: 'a', url: 'https://a.b', custom_id: 'x' })])).components,
    [row({ type: 2, style: 5, label: 'a', url: 'https://a.b' })]
  );

  const mode = (json: unknown, openMode?: Mode) => {
    const imported = importMessage(json, openMode);
    return imported.ok ? imported.mode : imported.code;
  };
  check('an embed alone', mode({ title: 'a' }), 'embeds');
  check('an embed as the API gives it', mode({ type: 'rich', title: 'a' }), 'embeds');
  check('a list of embeds', mode([{ title: 'a' }, { description: 'b' }]), 'embeds');
  check('a component alone', mode(text('a')), 'components');
  check('a button alone gets its row', shape(open(button('a'))), 'layout(row(button))');
  check(
    'a row fits both, and goes to the open one',
    [mode([row(button('a'))], 'embeds'), mode([row(button('a'))])],
    ['embeds', 'components']
  );
  check('V2 without its flag', mode({ components: [text('a')] }, 'embeds'), 'components');
  const mixed = importMessage({ content: 'a', flags: V2, components: [text('b')] });
  check(
    'one with both is split in two',
    mixed.ok && [mixed.isMixed, exportMessage(mixed.drafts.embeds!), exportMessage(mixed.drafts.components!)],
    [true, { content: 'a' }, { components: [text('b')], flags: V2 }]
  );

  check('not JSON', mode('{'), 'notJson');
  for (const [name, json] of Object.entries({ null: null, number: 3, text: '"a"', list: [], object: {}, words: ['a'] }))
    check(`not a message: ${name}`, mode(json), 'notMessage');
  const strange = open(
    '{"flags":32768,"components":[null,3,{"type":17,"components":null},{"type":9,"components":{},"accessory":7},{"type":10},{"type":12,"items":[null]},{"type":3,"options":[null]},{"type":2,"style":"x"},{"type":"10"}]}'
  );
  check(
    'what is broken opens all the same',
    shape(strange),
    'layout(container section text gallery row(select) row(button) text)'
  );
  check('and says so', findProblems(strange).length > 5, true);
  const hostile = JSON.parse(
    '{"embeds":[{"title":"a","__proto__":{"polluted":true},"constructor":{"name":"x"}}]}'
  ) as unknown;
  const out = exportMessage(open(hostile));
  check(
    'a name like __proto__ is only a name',
    [JSON.stringify(out), ({} as JsonObject).polluted],
    ['{"embeds":[{"title":"a","__proto__":{"polluted":true},"constructor":{"name":"x"}}]}', undefined]
  );
  let deep: unknown = text('a');
  for (let i = 0; i < 3000; i++) deep = container(deep);
  check('one inside another without end', [...walk(open({ components: [deep] }))].length < 20, true);
}

console.log('problems');
{
  const codes = (json: unknown, mode?: Mode) =>
    findProblems(open(json, mode)).map(({ code, part }) => (part ? `${code} ${part}` : code));
  check('none', codes([container(text('a'), row(button('a')))]), []);
  check('nothing in it', codes({ content: '' }, 'embeds'), ['emptyMessage']);
  check('an empty container', codes([container()]), ['emptyContainer']);
  check('an embed with only a color', codes({ embeds: [{ color: 3 }] }), ['emptyEmbed']);
  check('an author without a name', codes({ embeds: [{ title: 'a', author: { icon_url: PICTURE } }] }), [
    'required author.name',
  ]);
  check('a field in half', codes({ embeds: [{ fields: [{ name: 'a', value: '' }] }] }), ['required value']);
  check('a text too long', codes({ embeds: [{ title: 'a'.repeat(257) }] }), ['tooLong title']);
  check(
    'embeds too long together',
    codes({ embeds: [{ description: 'a'.repeat(4000) }, { description: 'a'.repeat(2001) }] }),
    ['tooMuchText']
  );
  check('V2 too long together', codes([text('a'.repeat(2001)), text('a'.repeat(2000))]), ['tooMuchText']);
  check('a link without its address', codes([row({ type: 2, style: 5, label: 'a' })]), ['required url']);
  check('an address that is not one', codes([row({ type: 2, style: 5, label: 'a', url: 'example' })]), ['badUrl url']);
  check('a script as an address', codes({ embeds: [{ title: 'a', url: 'javascript:alert(1)' }] }), ['badUrl url']);
  check('a button that opens the app', codes([row({ type: 2, style: 5, label: 'a', url: 'discord://-/x' })]), []);
  check('a button without a face', codes([row({ type: 2, style: 1, custom_id: 'a' })]), ['labelOrEmoji label']);
  check(
    'a button that is only an emoji',
    codes([row({ type: 2, style: 1, custom_id: 'a', emoji: { name: '🎉' } })]),
    []
  );
  check('an emoji that is a word', codes([row({ ...button('a'), emoji: { name: 'party' } })]), ['badEmoji emoji']);
  check('the same id twice', codes([row(button('a'), button('b', 'a'))]), ['duplicateId custom_id']);
  check(
    'two links do not need one',
    codes([row(...[1, 2].map(() => ({ type: 2, style: 5, label: 'a', url: PICTURE })))]),
    []
  );
  check('a menu that asks for more than it has', codes([row({ ...menu('m'), max_values: 2 })]), [
    'badRange max_values',
  ]);
  check(
    'the same option twice',
    codes([row({ ...menu('m'), options: [1, 2].map(() => ({ label: 'a', value: 'a' })) })]),
    ['duplicateValue options.1.value']
  );
  check('a menu with nothing', codes([row({ ...menu('m'), options: [] })]), ['tooFew options']);
  check('a container in another', codes([container(container(text('a')))]), ['notHere']);
  check('a file is a note', findProblems(open([{ type: 13, file: { url: 'attachment://a.pdf' } }]))[0].level, 'note');
  check(
    'too many pieces',
    codes(Array.from({ length: 41 }, () => text('a'))),
    ['tooMany components', 'tooManyPieces'].sort().reverse()
  );
}

console.log('paths');
{
  const root = open([container(section(button('a'), text('1')), gallery(PICTURE, PICTURE))]);
  for (const piece of walk(root)) {
    const path = pathOf(root, piece.key)!;
    if (resolvePath(root, path).piece !== piece) check(path, false, true);
  }
  check('of an accessory', pathOf(root, first(root, 'button').key), 'components.0.components.0.accessory');
  const { piece, part } = resolvePath(root, 'components.0.components.1.items.1.media.url');
  check('with a part', [piece === first(root, 'media', 1), part], [true, 'media.url']);
  check('where there is nothing', resolvePath(root, 'components.9').piece, root);
}

console.log('the editor');
{
  const editor = createEditor({ value: { embeds: [{ title: 'a' }] } });
  check('starts with a message', [editor.getState().mode, editor.getState().canUndo], ['embeds', false]);
  const embed = first(editor.getState().root, 'embed');
  for (const title of ['ab', 'abc']) editor.update(embed.key, 'title', title);
  for (const name of ['x', 'xy']) editor.update(embed.key, 'author.name', name);
  check('writes', editor.toJSON(), { embeds: [{ title: 'abc', author: { name: 'xy' } }] });
  editor.undo();
  check('undoes one text', editor.toJSON(), { embeds: [{ title: 'abc' }] });
  editor.undo();
  check('and then the other', [editor.toJSON(), editor.getState().canUndo], [{ embeds: [{ title: 'a' }] }, false]);
  editor.redo();
  check('redoes', editor.toJSON(), { embeds: [{ title: 'abc' }] });

  editor.setMode('components');
  check('the other message is another', editor.toJSON(), { components: [], flags: V2 });
  editor.insert('button');
  editor.insert('button');
  check('two buttons share a row', shape(editor.getState().root), 'layout(row(button button))');
  editor.insert('text');
  check('a text goes after the row', shape(editor.getState().root), 'layout(row(button button) text)');
  editor.setMode('embeds');
  check('and the first is still there', editor.toJSON(), { embeds: [{ title: 'abc' }] });
  check('what does not go there', editor.insert('container'), { code: 'notHere' });
  check(
    'a field goes in the embed',
    [editor.insert('field'), shape(editor.getState().root)],
    [null, 'message(embed(field))']
  );

  const before = editor.toJSON();
  check('a bad paste changes nothing', [editor.open('{'), editor.toJSON()], [{ ok: false, code: 'notJson' }, before]);
  editor.open({ content: 'new' });
  editor.undo();
  check('opening can be undone', editor.toJSON(), before);

  let calls = 0;
  const stop = editor.subscribe(() => calls++);
  editor.select({ key: embed.key });
  editor.select({ key: embed.key });
  stop();
  editor.select(null);
  check('says when something changed, and only then', calls, 1);

  editor.setMode('components');
  const [, note] = editor.getState().root.slots.components;
  editor.select({ key: note.key });
  editor.remove(note.key);
  check(
    'what is beside a removed piece is selected',
    editor.getState().selection?.key,
    editor.getState().root.slots.components[0].key
  );
  for (let i = 0; i < 150; i++)
    editor.update(
      locate(editor.getState().root, first(editor.getState().root, 'button').key)!.piece.key,
      `part${i}`,
      i
    );
  let undone = 0;
  for (; editor.getState().canUndo && undone < 500; undone++) editor.undo();
  check('keeps a hundred steps', undone, 100);

  const narrow = createEditor({ modes: ['embeds'], allow: { content: true, embed: 1, button: 1 } });
  check('one kind of message', narrow.open([text('a')]), { ok: false, code: 'modeNotAllowed' });
  check(
    'says why it did not add',
    [narrow.insert('embed'), narrow.insert('embed')],
    [null, { code: 'tooManyOfKind', limit: 1 }]
  );
}

console.log('where something lands');
{
  const box = (left: number, top: number, width: number, height: number) => ({
    left,
    top,
    right: left + width,
    bottom: top + height,
  });
  const around = box(0, 0, 100, 100);
  const column = linesOf([box(0, 0, 100, 20), box(0, 30, 100, 20)], around, 'column');
  check(
    'between two in a column',
    column.map(({ top }) => top),
    [0, 25, 50]
  );
  const side = linesOf([box(0, 0, 20, 10), box(30, 0, 20, 10), box(0, 20, 20, 10)], around, 'row');
  check(
    'side by side, in two lines',
    side.map(({ left, top }) => [left, top]),
    [
      [0, 0],
      [25, 0],
      [0, 20],
      [20, 20],
    ]
  );
  check('an empty box is a place itself', linesOf([], around, 'column'), [around]);
  const lines = column.map((line, index) => ({ place: { parent: 'a', slot: 's', index }, box: line }));
  check('the nearest', nearestLine(lines, { x: 50, y: 28 })?.place.index, 1);
  check('none within reach', nearestLine(lines, { x: 50, y: 200 }, 60), null);
}

console.log('a click in a drawn text');
{
  const at = (source: string, before: string) => {
    const offset = sourceOffset(source, before);
    return `${source.slice(0, offset)}|${source.slice(offset)}`;
  };
  check('plain', at('hello there', 'hello'), 'hello| there');
  check('past the marks', at('a **bold** word', 'a bold w'), 'a **bold** w|ord');
  check('past an address', at('[site](https://a.b/c) now', 'site n'), '[site](https://a.b/c) n|ow');
  check('in a heading', at('# Title\ntext', 'Titlete'), '# Title\nte|xt');
  check('past a name that is not in it', at('<@123> hi', '@Zoë h'), '<@123> h|i');
  check('at the start', at('**a**', ''), '|**a**');
}

console.log('formats');
{
  // the selection is between the bars
  const format = (text: string, name: Format) => {
    const [before, selected, after] = text.split('|');
    const { value, start, end } = applyFormat(
      { value: before + selected + after, start: before.length, end: before.length + selected.length },
      name
    );
    return `${value.slice(0, start)}|${value.slice(start, end)}|${value.slice(end)}`;
  };
  check('bold', format('a |b| c', 'bold'), 'a **|b|** c');
  check('bold, taken out', format('a **|b|** c', 'bold'), 'a |b| c');
  check('taken out with the marks in the selection', format('a |**b**| c', 'bold'), 'a |b| c');
  check('nothing selected', format('a || c', 'bold'), 'a **||** c');
  check('the spaces stay outside', format('a| b |c', 'italic'), 'a *|b|* c');
  check('italic of a bold', format('**|b|**', 'italic'), '***|b|***');
  check('italic taken from a bold', format('***|b|***', 'italic'), '**|b|**');
  check('code of one line', format('|a|', 'code'), '`|a|`');
  check('code of some lines', format('|a\nb|', 'code'), '```\n|a\nb|\n```');
  check('the address is left to write', format('see |this|', 'link'), 'see [this](|https://|)');
  check('the text is left to write', format('|https://a.b|', 'link'), '[||](https://a.b)');
  check('heading', format('x\na|b|', 'heading'), 'x\n# a|b|');
  check('the last heading', format('### a|b|', 'heading'), 'a|b|');
  check('list', format('|a\nb|', 'list'), '- |a\n- b|');
  check('list, taken out', format('|- a\n- b|', 'list'), '|a\nb|');
  check('quote of the line it is in', format('a\nb||c\nd', 'quote'), 'a\n> b||c\nd');
}

console.log('one piece for another');
{
  const root = open([
    { type: 9, components: [text('a')], accessory: { type: 11, media: { url: 'https://a.b/c.png' } } },
  ]);
  const accessory = root.slots.components[0].slots.accessory[0];
  const swapped = swapPiece(root, accessory.key, newPiece('button'));
  check('swapped', swapped.ok && swapped.root.slots.components[0].slots.accessory[0].kind, 'button');
  check('only for what fits', swapPiece(root, accessory.key, newPiece('text')).ok, false);
}

check('places for a piece', placesFor(open([text('a')]), newPiece('text')).length, 2);
check(
  'a part that is taken out',
  updatePiece(open({ embeds: [{ title: 'a', url: 'b' }] }), 'none', 'url', undefined).kind,
  'message'
);

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
if (failures) process.exitCode = 1;
