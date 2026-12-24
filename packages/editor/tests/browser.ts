/// <reference types="node" />
import { AsyncLocalStorage } from 'node:async_hooks';
import { isDeepStrictEqual } from 'node:util';
import { freemem } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Editor, JsonObject } from 'discord-message-editor/core';
import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright-core';

declare const window: Window & { editor: Editor; changes: { json: JsonObject; mode: string }[] };

// The browser of whoever runs it, so that nothing has to be downloaded.
const CHANNELS = ['chrome', 'msedge'];

// eslint-disable-next-line @typescript-eslint/no-require-imports -- a script, and not a part of the package
const { buildPage } = require('../playground/build.cjs') as {
  buildPage(file: string, mode?: 'development' | 'production'): string;
};
const isProduction = process.argv.includes('--production');
// development mode warns more and runs each effect twice, and is where whoever installs the editor first sees it
const mode = isProduction ? 'production' : 'development';
const url = pathToFileURL(buildPage(join(__dirname, `../playground/out/${mode}.html`), mode)).href;

let failures = 0;
// several run at the same time, and each has to know about its own
const current = new AsyncLocalStorage<{ failures: number }>();
function check(name: string, isRight: boolean, detail?: unknown) {
  if (isRight) return;
  failures++;
  const running = current.getStore();
  if (running) running.failures++;
  console.error(`FAIL ${name}${detail === undefined ? '' : `\n     ${JSON.stringify(detail)}`}`);
}
const same = (name: string, actual: unknown, expected: unknown) =>
  check(name, isDeepStrictEqual(actual, expected), { actual, expected });

type Test = { name: string; options?: BrowserContextOptions; query?: string; run(page: Page): Promise<void> };
const tests: Test[] = [];
const test = (name: string, query: string, run: Test['run'], options?: BrowserContextOptions) =>
  tests.push({ name, query, run, options });

const json = (page: Page) => page.evaluate(() => window.editor.toJSON()) as Promise<JsonObject>;
const components = async (page: Page) => (await json(page)).components as JsonObject[];
const selection = (page: Page) =>
  page.evaluate(() => {
    const { selection, root } = window.editor.getState();
    if (!selection) return null;
    const find = (piece: typeof root): typeof root | undefined =>
      piece.key === selection.key
        ? piece
        : Object.values(piece.slots)
            .flat()
            .map(find)
            .find((found) => found);
    return { kind: find(root)?.kind, part: selection.part, isWriting: Boolean(selection.isWriting) };
  });
const at = (path: string) => `.dmed-stage [data-dmsg-path="${path}"]`;
const centerOf = async (page: Page, selector: string) => {
  const box = (await page.locator(selector).first().boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
};
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, isDropped = true) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 8, from.y + 8);
  await page.mouse.move(to.x, to.y, { steps: 6 });
  if (isDropped) await page.mouse.up();
}

/** Every element of the message, with where it is and how it looks. */
const looks = (page: Page) =>
  page.evaluate(() => {
    const message = document.querySelector('.dmsg-message')!;
    // the minute may change from one look to another
    message.querySelector('.dmsg-message-time')!.textContent = 'Today';
    const origin = message.getBoundingClientRect();
    return [message, ...message.querySelectorAll('*')]
      .filter((element) => !element.closest('[class*="dmed-"]:not(.dmed-stage, .dmed-main, .dmed-layout)'))
      .map((element) => {
        const box = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        const round = (value: number) => Math.round(value * 10) / 10;
        return {
          name: `${element.tagName}.${element.getAttribute('class') ?? ''}`,
          box: [box.left - origin.left, box.top - origin.top, box.width, box.height].map(round).join(' '),
          style: [
            ...['font', 'color', 'backgroundColor', 'display', 'padding', 'margin', 'border', 'borderRadius'],
            ...['opacity', 'boxSizing', 'textAlign', 'letterSpacing', 'whiteSpace', 'textDecoration'],
          ].map((name) => style[name as 'color']),
        };
      });
  });

for (const example of ['components', 'embeds', 'new']) {
  test(`the ${example} message looks the same in the editor`, `?example=${example}`, async (page) => {
    // without the image that is still to be chosen, which is only drawn while editing
    await page.evaluate(() => {
      const blank = [...document.querySelectorAll('.dmed-blank')];
      if (blank.length) window.editor.update(window.editor.getState().root.key, 'x', undefined);
    });
    const width = (await page.locator('.dmed-stage').boundingBox())!.width;
    await page.getByRole('button', { name: 'Preview' }).click();
    const preview = await looks(page);
    await page.goto(`${url}?example=${example}&view=message&width=${width}`);
    await page.waitForSelector('.dmsg-message');
    const alone = await looks(page);
    same(`${example}: as many elements`, preview.length, alone.length);
    const different = alone.flatMap((element, i) =>
      isDeepStrictEqual(element, preview[i]) ? [] : [{ alone: element, inEditor: preview[i] }]
    );
    check(`${example}: the same in the preview`, different.length === 0, different.slice(0, 3));
  });
}

test('the list of a menu is not cut by what the menu is in', '?example=empty', async (page) => {
  await page.evaluate(() => {
    const options = ['a', 'b', 'c', 'd'].map((value) => ({ label: value, value }));
    const container = (custom_id: string, spoiler: boolean) => ({
      type: 17,
      spoiler,
      accent_color: 0x5865f2,
      components: [{ type: 1, components: [{ type: 3, custom_id, options }] }],
    });
    window.editor.open(JSON.stringify({ flags: 32768, components: [container('1', false), container('2', true)] }));
  });
  await page.getByRole('button', { name: 'Preview' }).click();
  await page.locator('.dmsg-spoiler--block').click();
  for (const i of [0, 1]) {
    const menu = page.locator('details.dmsg-select').nth(i);
    await menu.locator('summary').click();
    // scrolling to the option would move what is inside of the container, and hide the mistake
    const isSeen = await menu.evaluate((element) => {
      const { left, width, bottom } = element.querySelector('.dmsg-select-options')!.getBoundingClientRect();
      return element.contains(document.elementFromPoint(left + width / 2, bottom - 10));
    });
    check(`the last option of menu ${i + 1}`, isSeen, isSeen);
    await menu.locator('summary').click();
  }
});

test('a message that cannot be drawn', '?example=empty', async (page) => {
  await page.evaluate(() => {
    window.editor.open([{ type: 1, components: [{ type: 2, style: 1, label: 'ok', custom_id: 'a' }] }]);
    const button = window.editor.getState().root.slots.components[0].slots.components[0];
    // React writes there what the boundary catches
    console.error = () => undefined;
    // only the page can do this: what is opened has its types read first
    window.editor.update(button.key, 'label', { not: 'a text' });
  });
  const failed = page.getByText('This message could not be drawn');
  same('says so', await failed.count(), 1);
  same('with the editor around it', await page.locator('.dmed-palette-item').count().then(Boolean), true);
  await page.evaluate(() => window.editor.undo());
  same('and the next one is drawn', [await failed.count(), await page.locator('.dmsg-button').count()], [0, 1]);
  // the half of an emoji, which no address can have
  await page.evaluate(() => void window.editor.open({ embeds: [{ image: { url: 'attachment://\ud83d' } }] }));
  await page.waitForTimeout(100);
  same('nor does a file with a broken name', await page.locator('.dmed-stage').count(), 1);
});

test('editing takes no room in the message', '?example=embeds', async (page) => {
  const editing = await looks(page);
  await page.getByRole('button', { name: 'Preview' }).click();
  const preview = await looks(page);
  // in the editor a link is not a link, so only the boxes have to be the same
  const boxesOf = (elements: typeof editing) => [...new Set(elements.map(({ box }) => box))];
  const [edited, seen] = [boxesOf(editing), boxesOf(preview)];
  same(
    'the boxes of what is edited',
    edited.filter((box) => !seen.includes(box)),
    seen.filter((box) => !edited.includes(box))
  );
});

test('a message that was edited, with the preview of a page', '', async (page) => {
  await page.evaluate(() =>
    window.editor.open(
      JSON.stringify({
        content: 'hi',
        edited_timestamp: '2026-01-01T00:00:00Z',
        embeds: [{ type: 'article', title: 'A', thumbnail: { url: 'https://a.example/b.png' } }],
      })
    )
  );
  await page.waitForSelector(at('embeds.0'));
  const heights = () =>
    page.evaluate(() => {
      const content = document.querySelector('[data-dmsg-path="content"]')!;
      return [content, content.parentElement!].map((element) => element.getBoundingClientRect().height);
    });
  const before = await heights();
  same('the mark is in the line of the text', before, [22, 22]);
  await page.locator(at('content')).click();
  await page.keyboard.type('!');
  same('and leaves the message as high while it is written', await heights(), before);
  check('one place for the image', (await page.locator('.dmsg-embed-thumbnail').count()) === 0);
});

test('a click writes where it was made', '?example=components', async (page) => {
  const { box } = await centerOf(page, `${at('components.0')} strong`);
  await page.mouse.click(box.x + 1, box.y + box.height / 2);
  same('selection', await selection(page), { kind: 'text', part: 'content', isWriting: true });
  await page.keyboard.type('X');
  check(
    'typed at the start of the bold',
    /the \*\*Xrules|the X\*\*rules/.test(String((await components(page))[0].content)),
    (await components(page))[0]
  );
  await page.keyboard.press('Escape');
  same('Escape leaves it chosen', await selection(page), { kind: 'text', part: 'content', isWriting: false });
  await page.keyboard.press('Control+z');
  check('undone', String((await components(page))[0].content).includes('the **rules**'));
});

test('writing does not move the message', '?example=components', async (page) => {
  const height = async () => (await page.locator(at('components.0')).boundingBox())!.height;
  const before = await height();
  await page.locator(`${at('components.0')} strong`).click();
  const after = await height();
  // a title is written at the size of its source, without the room Discord leaves around it
  check('the height while writing', Math.abs(after - before) <= 30, { before, after });
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('another line');
  check('grows with a line', (await height()) > after, { after, now: await height() });
});

test('the format buttons keep the selection', '?example=components', async (page) => {
  await page.locator(at('components.1.components.0.components.0')).click();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+x');
  await page.keyboard.type('hello');
  await page.keyboard.press('Shift+Home');
  await page.getByRole('button', { name: 'Bold' }).click();
  await page.waitForTimeout(40);
  await page.keyboard.type('bye');
  const [, container] = await components(page);
  const [section] = container.components as JsonObject[];
  same('replaced inside the bold', (section.components as JsonObject[])[0].content, '**bye**');
});

test('what has a click in Discord is only chosen here', '?example=live', async (page) => {
  const start = page.url();
  await page.locator(`${at('components.0')} >> text=guide`).click();
  same('a link', (await selection(page))?.kind, 'text');
  await page.keyboard.press('Escape');
  await page.locator(at('components.2.components.1.components.0')).click();
  same('a button with an address', await selection(page), { kind: 'button', part: undefined, isWriting: false });
  await page.locator(at('components.1.items.0')).click();
  same('a media under a spoiler', (await selection(page))?.kind, 'media');
  same('the page is the same', page.url(), start);
  same('nothing opened', page.context().pages().length, 1);
  const { box } = await centerOf(page, at('components.1.items.0'));
  check('an image that does not load has a size', box.width >= 80 && box.height >= 80, box);
});

test('a button is chosen, and then written', '?example=components', async (page) => {
  const button = page.locator(at('components.1.components.3.components.1'));
  await button.click();
  same('first', await selection(page), { kind: 'button', part: undefined, isWriting: false });
  await button.click();
  same('second', await selection(page), { kind: 'button', part: 'label', isWriting: true });
  await page.keyboard.press('End');
  await page.keyboard.type(' now');
  await page.keyboard.press('Enter');
  same('Enter ends it', (await selection(page))?.isWriting, false);
  const [, container] = await components(page);
  const row = (container.components as JsonObject[])[3];
  same('label', (row.components as JsonObject[])[1].label, 'Rules now');
});

test('a text of one line stays in one line', '?example=embeds', async (page) => {
  await page.locator(at('embeds.0.title')).click();
  await page.keyboard.press('Control+a');
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData('text/plain', 'one\ntwo');
    document.execCommand('insertText', false, 'one\ntwo');
  });
  same('title', ((await json(page)).embeds as JsonObject[])[0].title, 'one two');
});

test('dragging from the palette', '?example=components', async (page) => {
  const item = await centerOf(page, '.dmed-palette-item:has-text("Separator")');
  const { box } = await centerOf(page, at('components.1'));
  await drag(page, item, { x: box.x + 200, y: box.y - 2 }, false);
  check('shows where it goes', await page.locator('.dmed-drop-line').isVisible());
  check('shows what it is', await page.locator('.dmed-ghost').isVisible());
  await page.mouse.up();
  same(
    'added between the two',
    (await components(page)).map(({ type }) => type),
    [10, 14, 17, 1]
  );
  same('and chosen', (await selection(page))?.kind, 'separator');
});

test('dragging a piece of the message', '?example=components', async (page) => {
  const text = await centerOf(page, at('components.0'));
  const image = await centerOf(page, at('components.1.components.2'));
  await drag(page, { x: text.box.x + 30, y: text.y }, { x: image.x, y: image.box.y - 3 });
  same(
    'left the message',
    (await components(page)).map(({ type }) => type),
    [17, 1]
  );
  const [container] = await components(page);
  same(
    'into the container',
    (container.components as JsonObject[]).map(({ type }) => type),
    [9, 14, 10, 12, 1]
  );
  same('the drop is not a click', (await selection(page))?.isWriting, false);
  await page.keyboard.press('Control+z');
  same('one step back', (await components(page)).length, 3);
});

test('a drag that goes nowhere changes nothing', '?example=components', async (page) => {
  const before = await json(page);
  const text = await centerOf(page, at('components.0'));
  const from = { x: text.box.x + 30, y: text.y };
  await drag(page, from, { x: 5, y: 5 });
  same('dropped outside', await json(page), before);
  const image = await centerOf(page, at('components.1.components.2'));
  await drag(page, from, { x: image.x, y: image.box.y - 3 }, false);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  same('Escape', await json(page), before);
  check('nothing left behind', (await page.locator('.dmed-ghost, .dmed-drop-line, [data-dmed-dragged]').count()) === 0);
});

test('why something does not fit', '?example=components', async (page) => {
  await page.evaluate(() => {
    const { root } = window.editor.getState();
    window.editor.remove(root.slots.components[2].key);
    window.editor.remove(root.slots.components[0].key);
  });
  const container = await centerOf(page, at('components.0'));
  const item = await centerOf(page, '.dmed-palette-item:has-text("Container")');
  await drag(page, item, { x: container.x, y: container.y }, false);
  const reason = await page.locator('.dmed-ghost').textContent();
  check(
    'says it, or shows a place near',
    (reason ?? '').length > 'Container'.length || (await page.locator('.dmed-drop-line').count()) > 0,
    reason
  );
  await page.mouse.up();
});

test('the + between two pieces', '?example=components', async (page) => {
  const { box } = await centerOf(page, at('components.1'));
  await page.mouse.move(box.x + 200, box.y - 3);
  await page.getByRole('button', { name: 'Add here' }).click();
  await page.locator('.dmed-popover').getByRole('button', { name: 'Text' }).click();
  same(
    'added there',
    (await components(page)).map(({ type }) => type),
    [10, 10, 17, 1]
  );
  same('and ready to write', await selection(page), { kind: 'text', part: 'content', isWriting: true });
});

test('the keyboard does everything', '?example=components', async (page) => {
  await page.locator('.dmed-stage').focus();
  await page.keyboard.press('ArrowDown');
  same('chooses the first', (await selection(page))?.kind, 'text');
  await page.keyboard.press('Alt+ArrowDown');
  same('moves it', ((await components(page))[0].components as JsonObject[])?.[0].type, 10);
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+d');
  same('duplicates', (await components(page)).length, 4);
  await page.keyboard.press('Delete');
  same('removes', (await components(page)).length, 3);
  check(
    'and stays there',
    await page.evaluate(() => document.activeElement?.className.includes('dmed-stage') ?? false)
  );
  await page.keyboard.press('Control+Shift+z');
  await page.locator('.dmed-stage').focus();
  await page.evaluate(() => window.editor.select(null));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  same('Enter writes', (await selection(page))?.isWriting, true);
  check('said out loud', ((await page.locator('.dmed-announcer').textContent()) ?? '').length > 0);
});

test('the panel', '?example=components', async (page) => {
  // the + shows up over the middle of a line as soon as the mouse is there
  await page.locator(at('components.1.components.1')).click({ position: { x: 60, y: 0 } });
  await page.getByRole('switch', { name: 'Line' }).click();
  await page.locator('.dmed-inspector').getByText('Large', { exact: true }).click();
  const separator = ((await components(page))[1].components as JsonObject[])[1];
  same('separator', [separator.divider, separator.spacing], [false, 2]);
  await page.locator(at('components.1.components.2.items.2')).click();
  check(
    'an image without an address asks for it',
    await page.evaluate(() => document.activeElement?.closest('[data-part="media.url"]') !== null)
  );
  await page.locator('.dmed-trail-step', { hasText: 'Container' }).click();
  await page.locator('.dmed-inspector input.dmed-input').first().fill('#ff0000');
  same('color', (await components(page))[1].accent_color, 0xff0000);
  await page.locator(at('components.1.components.0.accessory')).click();
  await page.locator('.dmed-trail-step', { hasText: 'Section' }).click();
  await page.locator('.dmed-choice', { hasText: 'Button' }).first().click();
  const section = ((await components(page))[1].components as JsonObject[])[0];
  same('accessory', (section.accessory as JsonObject).type, 2);
});

test('JSON in and out', '?example=components', async (page) => {
  await page.getByRole('button', { name: 'JSON', exact: true }).click();
  const field = page.locator('.dmed-code');
  same('has the message', JSON.parse(await field.inputValue()), await json(page));
  await field.fill('{ nope');
  await page.getByRole('button', { name: /^Open/ }).click();
  check('says what is wrong', ((await page.locator('.dmed-dialog [role=alert]').textContent()) ?? '') !== '');
  await field.fill(JSON.stringify({ content: 'hi', embeds: [{ title: 'A' }] }));
  await page.getByRole('button', { name: /^Open/ }).click();
  check('closes', (await page.locator('.dmed-dialog').count()) === 0);
  same('opened', await json(page), { content: 'hi', embeds: [{ title: 'A' }] });
});

test('the problems lead to where they are', '?example=components', async (page) => {
  await page.locator('.dmed-problem-count').click();
  await page.locator('.dmed-problem', { hasText: 'Image' }).last().click();
  const chosen = await selection(page);
  check('chosen', chosen?.kind === 'media' && chosen.part === 'media.url', chosen);
});

test('an empty message', '?example=empty', async (page) => {
  check('says what to do', await page.locator('.dmed-empty').isVisible());
  const item = await centerOf(page, '.dmed-palette-item:has-text("Text")');
  await drag(page, item, await centerOf(page, '.dmed-empty'));
  same(
    'takes the first piece',
    (await components(page)).map(({ type }) => type),
    [10]
  );
  await page.locator('.dmed-stage').focus();
  await page.evaluate(() => {
    const { root } = window.editor.getState();
    window.editor.select({ key: root.slots.components[0].key, part: 'content', isWriting: true });
  });
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await page.keyboard.press('Backspace');
  same('Backspace takes an empty text out', (await json(page)).components, []);
});

const embed = async (page: Page) => ((await json(page)).embeds as JsonObject[])[0];

const focused = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement!;
    return element.id || element.className.split(' ')[0] || element.tagName;
  });
/** Something of the page the editor is in. */
const addHost = (page: Page) =>
  page.evaluate(() => {
    const input = document.createElement('input');
    input.id = 'host';
    document.body.append(input);
  });

for (const [example, path] of [
  ['components', 'components.0'],
  ['embeds', 'embeds.0.title'],
  ['embeds', 'embeds.0.fields.0.value'],
])
  test(`going from ${path} to the page`, `?example=${example}`, async (page) => {
    await addHost(page);
    await page.locator(at(path)).click();
    await page.keyboard.type('a');
    const before = await json(page);
    await page.locator('#host').click();
    await page.keyboard.type('ZZ');
    same('the focus is where it was put', await focused(page), 'host');
    same('and so is what is typed', [await page.locator('#host').inputValue(), await json(page)], ['ZZ', before]);
    // it ends after the click, which a busy computer may take a moment to get to
    await page.waitForFunction(() => !window.editor.getState().selection?.isWriting, undefined, { timeout: 3000 });
  });

test('going from a text to another', '?example=components', async (page) => {
  await page.evaluate(() =>
    window.editor.open({
      flags: 32768,
      components: [
        // its source has more lines than what is drawn of it
        { type: 10, content: '# one\n\n\n\ntwo' },
        { type: 10, content: 'second' },
        { type: 10, content: 'third' },
      ],
    })
  );
  await page.locator(at('components.0')).click();
  const { box } = await centerOf(page, at('components.1'));
  await page.mouse.move(box.x + 2, box.y + 10);
  await page.mouse.down();
  await page.waitForTimeout(60);
  same('nothing moves under the mouse', (await centerOf(page, at('components.1'))).box.y, box.y);
  await page.mouse.up();
  await page.keyboard.type('X');
  same(
    'writes in the one that was pressed',
    (await components(page)).map(({ content }) => content),
    ['# one\n\n\n\ntwo', 'Xsecond', 'third']
  );
});

test('the buttons of a text by the keyboard', '?example=components', async (page) => {
  await page.locator(at('components.0')).click();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Tab');
  same('are next to it', [await focused(page), (await selection(page))?.isWriting], ['dmed-icon-button', true]);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(50);
  const content = String((await components(page))[0].content);
  same('format it', [content.startsWith('**'), await focused(page)], [true, 'dmed-write-input']);
});

const menuOf = async (page: Page) => ((await components(page))[2].components as JsonObject[])[0];

test('a new collapsible', '?example=empty', async (page) => {
  await page.locator('.dmed-palette-item:has-text("Collapsible")').click();
  same('starts by its title', await selection(page), { kind: 'collapsibleItem', part: 'label', isWriting: true });
  await page.keyboard.type('Question');
  await page.keyboard.press('Enter');
  await page.locator(at('components.0.items.0.components.0')).click();
  await page.keyboard.type('Answer');
  await page.keyboard.press('Escape');
  const answer = { type: 10, content: 'Answer' };
  same('as it was written', await components(page), [
    { type: 24, items: [{ label: 'Question', components: [answer] }] },
  ]);

  // the + between two items only has another one to give
  const { box } = await centerOf(page, at('components.0'));
  await page.mouse.move(box.x + 20, box.y + box.height - 7);
  await page.getByRole('button', { name: 'Add here' }).click();
  await page.keyboard.type('Second');
  await page.keyboard.press('Enter');
  const items = async () => (await components(page))[0].items as JsonObject[];
  same(
    'another item',
    (await items()).map(({ label }) => label),
    ['Question', 'Second']
  );

  await page.locator(`${at('components.0.items.1')} .dmsg-collapsible-chevron`).click();
  same('the chevron says how it starts', (await items())[1].expanded, true);
  same('as the panel does', await page.getByRole('switch', { name: 'Open from the start' }).isChecked(), true);

  await page.getByLabel('Description').fill('More');
  await page.locator(at('components.0.items.1.description')).click();
  await page.keyboard.press('End');
  await page.keyboard.type('!');
  same('a description is written in it too', (await items())[1].description, 'More!');
});

test('dragging into an item, and items around', '?example=new', async (page) => {
  const text = await centerOf(page, at('components.1.items.1.components.0'));
  const item = await centerOf(page, '.dmed-palette-item:has-text("Separator")');
  await drag(page, item, { x: text.x, y: text.box.y + text.box.height + 2 });
  const inside = async () =>
    ((await components(page))[1].items as JsonObject[]).map(({ components }) =>
      (components as JsonObject[]).map(({ type }) => type)
    );
  same('into it', await inside(), [
    [9, 1],
    [10, 14],
  ]);
  await page.evaluate(() => {
    const { root } = window.editor.getState();
    window.editor.select({ key: root.slots.components[1].slots.items[1].key });
  });
  await page.getByRole('button', { name: 'Move up' }).click();
  same('an item over another', await inside(), [
    [10, 14],
    [9, 1],
  ]);
  await page.evaluate(() => {
    const { root } = window.editor.getState();
    const [first] = root.slots.components[1].slots.items;
    for (const { key } of first.slots.components) window.editor.remove(key);
  });
  same('an item with nothing in it', await inside(), [[], [9, 1]]);
  const blank = await centerOf(page, `${at('components.1.items.0')} .dmed-blank`);
  await drag(page, await centerOf(page, '.dmed-palette-item:has-text("Gallery")'), blank);
  same('takes a piece in its blank', await inside(), [[12], [9, 1]]);
});

test('a menu of actions', '?example=empty', async (page) => {
  await page.locator('.dmed-palette-item:has-text("Actions menu")').click();
  const focused = () => page.evaluate(() => document.activeElement?.closest('[data-part]')?.getAttribute('data-part'));
  same('starts by its first action', await focused(), 'groups.0.components.0.label');
  await page.keyboard.type('Edit');
  const groups = async () => ((await components(page))[0].components as JsonObject[])[0].groups as JsonObject[];
  const action = (label: string, custom_id: string) => ({ type: 26, style: 1, label, custom_id });
  same('as it was written', await groups(), [{ components: [action('Edit', 'action')] }]);

  await page.getByRole('button', { name: 'Add an action' }).click();
  const second = page.locator('.dmed-option').nth(1);
  await second.getByLabel('Text').fill('Site');
  await second.getByText('Link', { exact: true }).click();
  await second.getByLabel('Link').last().fill('https://example.com');
  const site = { type: 26, style: 3, label: 'Site', url: 'https://example.com' };
  same('a link', await groups(), [{ components: [action('Edit', 'action'), site] }]);

  await page.getByRole('button', { name: 'Add a group' }).click();
  await page.getByLabel('Title of the group').last().fill('More');
  await page.locator('.dmed-option').last().getByLabel('Text').fill('Leave');
  await page.locator('.dmed-option').last().getByText('Danger', { exact: true }).click();
  const leave = { ...action('Leave', 'action_2'), style: 2 };
  same('another group', await groups(), [
    { components: [action('Edit', 'action'), site] },
    { label: 'More', components: [leave] },
  ]);
  await page.locator('.dmed-option').last().getByRole('button', { name: 'Move up' }).click();
  same('past the start of a group', (await groups())[0], { components: [action('Edit', 'action'), site, leave] });
  same('it stays open', await page.locator('.dmed-option').last().getAttribute('open'), '');
  await page.keyboard.press('Control+z');
  same('one step back', ((await groups())[1].components as JsonObject[]).length, 1);

  await page.locator('.dmed-option summary').last().click();
  await page.locator('.dmed-option').last().getByLabel('Text').fill('');
  await page.locator('.dmed-problem-count').click();
  check('the problem says where', await page.getByText('Group 2, Action 1, Text').isVisible());
  await page.locator('.dmed-stage').click({ position: { x: 5, y: 5 } });
  await page.locator('.dmed-problem-count').click();
  await page.locator('.dmed-problem').first().click();
  same('and leads there', await focused(), 'groups.1.components.0.label');

  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Add an action' }).last().click();
  same('no more than eight', await page.getByRole('button', { name: 'Add an action' }).last().isDisabled(), true);
  same('nor another group', await page.getByRole('button', { name: 'Add a group' }).isDisabled(), true);
});

test('what is beside a section', '?example=components', async (page) => {
  await page.evaluate(() => {
    const { root } = window.editor.getState();
    window.editor.select({ key: root.slots.components[1].slots.components[0].key });
  });
  const accessory = async () => ((await components(page))[1].components as JsonObject[])[0].accessory as JsonObject;
  const image = at('components.1.components.0.accessory');
  const width = async () => (await page.locator(image).boundingBox())!.width;
  const large = await width();
  await page.getByText('Small', { exact: true }).click();
  same('a small image', (await accessory()).size, 4);
  check('is drawn small', (await width()) < large, await width());
  same('and has only one way to be', await page.getByRole('switch', { name: /little room/ }).count(), 0);
  await page.getByText('Medium', { exact: true }).click();
  same('a medium one that shrinks', (await accessory()).size, 2);
  await page.getByRole('switch', { name: /little room/ }).click();
  same('or not', (await accessory()).size, 3);
  await page.getByText('Large', { exact: true }).click();
  same('and a large one', (await accessory()).size, 1);
  await page.getByRole('switch', { name: /little room/ }).click();
  same('which is the usual', (await accessory()).size, undefined);

  await page.locator('.dmed-inspector').getByText('Actions menu', { exact: true }).click();
  same('a menu in its place', (await accessory()).type, 25);
  await page.locator('.dmed-option').getByLabel('Text').fill('Edit');
  const [group] = (await accessory()).groups as { components: JsonObject[] }[];
  same('changed from the section', group.components[0].label, 'Edit');
  same('which stays chosen', (await selection(page))?.kind, 'section');
});

test('the options of a menu', '?example=components', async (page) => {
  await page.locator(at('components.2.components.0')).click();
  const before = (await menuOf(page)).options as JsonObject[];
  await page.getByRole('button', { name: 'Add an option' }).click();
  await page.locator('.dmed-option[open] input').first().click();
  await page.keyboard.type('Hello');
  same('one that is new takes a whole word', ((await menuOf(page)).options as JsonObject[]).at(-1)?.label, 'Hello');
  await page.locator('.dmed-option').last().getByRole('button', { name: 'Move up' }).click();
  same('moves', ((await menuOf(page)).options as JsonObject[]).at(-2)?.label, 'Hello');
  same(
    'and is still the open one',
    await page.locator('.dmed-option').evaluateAll((all) => all.map((option) => option.hasAttribute('open'))),
    [...before.map((_, i) => i === before.length), true, false].slice(1)
  );
  await page
    .locator('.dmed-option[open]')
    .getByRole('button', { name: /^Remove/ })
    .click();
  same('is removed', (await menuOf(page)).options, before);
  await page.keyboard.press('Control+z');
  same('and only that is undone', ((await menuOf(page)).options as JsonObject[]).length, before.length + 1);
});

test('the kind of a menu is one change', '?example=components', async (page) => {
  await page.locator(at('components.2.components.0')).click();
  const before = await menuOf(page);
  await page.locator('.dmed-choice', { hasText: 'Users and roles' }).click();
  same('changed', [(await menuOf(page)).type, (await menuOf(page)).options], [7, undefined]);
  await page.getByRole('button', { name: 'Undo' }).click();
  same('undone', await menuOf(page), before);
});

test('fields that are half written', '?example=components', async (page) => {
  await page.locator(at('components.2.components.0')).click();
  const most = page.locator('[data-part=max_values] input');
  await most.click();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  same('a number can be cleared', await most.inputValue(), '');
  await page.keyboard.type('2');
  same('for another', [await most.inputValue(), (await menuOf(page)).max_values], ['2', 2]);

  await page.locator(at('components.1')).click({ position: { x: 5, y: 5 } });
  const color = page.locator('[data-part=accent_color] input[type=text]');
  const before = await color.inputValue();
  await color.fill('#ff0000');
  await page.keyboard.press('Control+z');
  same('an undo is seen in the field', await color.inputValue(), before);
  await color.fill('#ff');
  same('half a color stays', await color.inputValue(), '#ff');
});

test('a year that is half written', '?example=embeds', async (page) => {
  await page.locator('.dmed-outline-item', { hasText: 'Embed' }).click();
  const date = page.locator('[data-part=timestamp] input');
  const heard = () => page.evaluate(() => window.changes.length);
  const before = await heard();
  await date.fill('0002-05-05T10:00');
  same('is not a date yet', [await heard(), await date.inputValue()], [before, '0002-05-05T10:00']);
  await date.fill('2002-05-05T10:00');
  check('and then it is', String((await embed(page)).timestamp).startsWith('2002-05-05'), await embed(page));
});

test('the focus after an undo', '?example=components', async (page) => {
  const count = async () => (await components(page)).length;
  const before = await count();
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  await page.keyboard.type('abc');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  same('the text is gone', [await count(), await focused(page)], [before, 'dmed-stage']);
  await page.keyboard.press('Control+Shift+z');
  same('and comes back', await count(), before + 1);
});

test('the cursor after an undo', '?example=embeds', async (page) => {
  await page.locator(at('embeds.0.title')).click();
  await page.keyboard.press('Home');
  await page.keyboard.type('Z');
  await page.keyboard.press('Control+z');
  await page.keyboard.type('Y');
  check('is where the change was', String((await embed(page)).title).startsWith('Y'), await embed(page));
});

test('Enter always has where to write', '?example=empty', async (page) => {
  const openAndEnter = async (message: object, downs: number) => {
    await page.evaluate((next) => window.editor.open(next), message);
    await page.locator('.dmed-stage').focus();
    for (let i = 0; i < downs; i++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
  };
  await openAndEnter({ embeds: [{ image: { url: 'attachment://a.png' } }] }, 1);
  await page.keyboard.type('hi');
  same('an embed with only an image', (await embed(page)).title, 'hi');
  const premium = { type: 1, components: [{ type: 2, style: 6, sku_id: '1' }] };
  await openAndEnter({ flags: 32768, components: [premium] }, 2);
  same('a button that has no text', await selection(page), { kind: 'button', part: undefined, isWriting: false });
});

test('the text of the message by the keyboard', '?example=embeds', async (page) => {
  await page.locator('.dmed-stage').focus();
  await page.keyboard.press('ArrowDown');
  same('is the first', await selection(page), { kind: 'message', part: 'content', isWriting: false });
  await page.keyboard.press('Delete');
  same('is taken out', (await json(page)).content, undefined);
  await page.keyboard.press('Control+z');
  check('and comes back', Boolean((await json(page)).content));
});

test('a message of only text', '?example=empty', async (page) => {
  await page.getByText('Text and embeds').click();
  const text = page.locator('.dmed-palette-item').first();
  await text.click();
  await page.keyboard.type('Hello');
  same('is what is typed', await json(page), { content: 'Hello' });
  await page.keyboard.press('Escape');
  await text.click();
  await page.keyboard.type('!');
  same('and the same text the next time', await json(page), { content: 'Hello!' });
});

test('a message without a text', '?example=empty', async (page) => {
  await page.getByText('Text and embeds').click();
  const text = page.locator(at('content'));
  const open = (message: object) => page.evaluate((next) => window.editor.open(next), message);
  same('has no place for one', await text.count(), 0);
  check('and says what to do', await page.locator('.dmed-empty').isVisible());

  await open({ content: '', embeds: [{ title: 'A' }] });
  same('nor beside an embed', [await text.count(), await page.locator('.dmed-empty').count()], [0, 0]);
  await page.locator('.dmed-palette-item').first().click();
  same('until someone writes it', await text.count(), 1);
  await page.keyboard.press('Escape');
  same('and it goes if left blank', [await text.count(), await selection(page)], [0, null]);
  same('with nothing in the JSON', await json(page), { embeds: [{ title: 'A' }] });

  await page.locator('.dmed-palette-item').first().click();
  await page.keyboard.type('Hello');
  await page.locator('.dmed-bar').getByRole('button', { name: 'Delete' }).click();
  same('taken out by its bar', [await text.count(), await json(page)], [0, { embeds: [{ title: 'A' }] }]);
  await page.keyboard.press('Control+z');
  same('and brought back', (await json(page)).content, 'Hello');
});

test('letting a drag go', '?example=components', async (page) => {
  const before = await json(page);
  const item = await centerOf(page, '.dmed-palette-item');
  await page.mouse.move(item.x, item.y);
  await page.mouse.down();
  await page.mouse.move(item.x + 8, item.y, { steps: 3 });
  same('it began', await page.locator('.dmed-ghost').count(), 1);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);
  await page.mouse.up();
  same('Escape is not a click', await json(page), before);
  await page.locator('.dmed-palette-item').first().click();
  check('and the next click is one', !isDeepStrictEqual(await json(page), before));

  const text = await centerOf(page, at('components.0'));
  await page.evaluate(() => window.editor.select(null));
  await page.mouse.move(text.x, text.y);
  await page.mouse.down();
  await page.mouse.move(text.x + 20, text.y, { steps: 3 });
  await page.evaluate(() =>
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, buttons: 0, clientX: 300, clientY: 300 }))
  );
  same('a button that is no longer down ends it', await page.locator('.dmed-ghost').count(), 0);
  await page.mouse.up();
});

test('why something was refused', '?view=arrangement', async (page) => {
  const own = page.locator('.own');
  await own.locator(`[data-dmsg-path="embeds.0"]`).click({ position: { x: 3, y: 3 } });
  await own.getByRole('button', { name: 'Duplicate' }).click();
  check('is seen', await own.locator('.dmed-notice').getByText('at most').isVisible());
});

test('in a page of any kind', '?example=components', async (page) => {
  for (const style of [
    'display: flex',
    'display: grid; justify-items: center',
    'display: flex; justify-content: center',
  ]) {
    await page.locator('#root').evaluate((root, css) => root.setAttribute('style', css), style);
    const { width } = (await page.locator('.dmed').boundingBox())!;
    check(`has a width in ${style}`, width > 900, width);
  }
  await page.addStyleTag({ content: '@layer base { *, ::backdrop { margin: 0; padding: 0; border: 0 solid } }' });
  await page.getByRole('button', { name: 'JSON', exact: true }).click();
  const box = (await page.locator('.dmed-dialog').boundingBox())!;
  check('the dialog is in the middle', Math.abs(box.x + box.width / 2 - 620) < 10 && box.y > 20, box);
});

test(
  'the numbers do not depend on the browser',
  '?view=arrangement',
  async (page) => {
    const status = (await page.locator('.other .dmed-status').textContent()) ?? '';
    check('as on any server', status.includes('4,000'), status);
  },
  { locale: 'de-DE' }
);

test('the parts of an embed', '?example=embeds', async (page) => {
  await page.locator('.dmed-outline-item', { hasText: 'Embed' }).click();
  await page.getByRole('button', { name: 'Remove Image' }).click();
  await page.getByRole('button', { name: 'Remove Author' }).click();
  await page.getByRole('button', { name: 'Remove Date' }).click();
  const without = await embed(page);
  same('taken out', [without.image, without.author, without.timestamp], [undefined, undefined, undefined]);
  await page.locator('.dmed-chip', { hasText: 'Author' }).click();
  same('writes the author', await selection(page), { kind: 'embed', part: 'author.name', isWriting: true });
  await page.keyboard.type('Someone');
  await page.keyboard.press('Enter');
  same('author', (await embed(page)).author, { name: 'Someone' });
  await page.locator('.dmed-chip', { hasText: 'Image' }).click();
  await page.keyboard.type('https://a.example/b.png');
  same('the address is what is typed', (await embed(page)).image, { url: 'https://a.example/b.png' });
  await page.locator('.dmed-chip', { hasText: 'Date' }).click();
  check('a date', !Number.isNaN(Date.parse(String((await embed(page)).timestamp))));
  await page.locator('.dmed-chip', { hasText: 'Field' }).click();
  same('a field is written at once', await selection(page), { kind: 'field', part: 'name', isWriting: true });
});

test('only the files the message names', '?example=components', async (page) => {
  const loose = () => page.locator('.dmed-stage .dmsg-message-accessories img:not(.dmsg-embed img)').count();
  await page.getByText('Text and embeds').click();
  await page.waitForSelector('.dmed-stage:not(:has(.dmsg-container))');
  same('none in the other format', await loose(), 0);
  const open = (message: object) => page.evaluate((json) => void window.editor.open(json), message);
  await open({ embeds: [{ title: 'a', image: { url: 'attachment://picture-2.png' } }] });
  await page.waitForSelector('.dmsg-embed img');
  same('one that is in an embed is only there', await loose(), 0);
  await page.locator('.dmed-outline-item', { hasText: 'Embed' }).click();
  await page.getByRole('button', { name: 'Remove Image' }).click();
  await page.waitForSelector('.dmed-stage:not(:has(.dmsg-embed img))');
  same('nor is it left behind', await loose(), 0);
  await open({ content: 'sent', attachments: [{ id: '2' }, { id: 'x', filename: 'picture-3.png' }] });
  await page.waitForSelector('.dmed-stage:not(:has(.dmsg-embed))');
  same('the ones of a message that was sent', await loose(), 2);
});

test('dragging a field beside another', '?example=embeds', async (page) => {
  const names = async () => ((await embed(page)).fields as JsonObject[]).map(({ name }) => name);
  const last = await centerOf(page, at('embeds.0.fields.2'));
  const first = await centerOf(page, at('embeds.0.fields.0'));
  await drag(page, { x: last.box.x + 10, y: last.box.y + 8 }, { x: first.box.x + 2, y: first.y }, false);
  await page.mouse.up();
  same('order', await names(), ['Prize', 'Starts', 'Where']);
});

test('what the page hears', '?example=embeds', async (page) => {
  const count = () => page.evaluate(() => window.changes.length);
  await page.locator(at('embeds.0')).click({ position: { x: 3, y: 3 } });
  same('nothing for a selection', await count(), 0);
  await page.locator(at('embeds.0.title')).click();
  await page.keyboard.press('End');
  await page.keyboard.type('!');
  same('once for a letter', await count(), 1);
  same('with what there is to send', await page.evaluate(() => window.changes[0].json), await json(page));
});

test('another arrangement, beside another editor', '?view=arrangement', async (page) => {
  const own = page.locator('.own');
  const other = page.locator('.other');
  same('only what is allowed', await own.locator('.dmed-palette-item').allTextContents(), [
    'Text',
    'Embed',
    'Field',
    'Button',
  ]);
  same(
    'and there is no room for another',
    await own.locator('.dmed-palette-item').evaluateAll((items) => items.map((item) => item.hasAttribute('disabled'))),
    [false, true, false, true]
  );
  await own.locator('.dmsg-button').click();
  await own.locator('select').selectOption('roles');
  same('its own panel', await own.locator('[data-part=custom_id] input').inputValue(), 'roles');
  check('its own word', await own.getByRole('button', { name: 'Trash' }).isVisible());
  same('the other editor has nothing chosen', await other.locator('.dmed-bar').count(), 0);
  const item = await centerOf(page, '.own .dmed-palette-item:has-text("Field")');
  await drag(page, item, await centerOf(page, '.other .dmsg-container'));
  same('nothing goes from one to the other', await other.locator('.dmsg-embed-field').count(), 0);
  same('and it stays as it was', await own.locator('.dmsg-embed-field').count(), 3);
});

test('a page made on a server', '?example=components&view=hydrate', async (page) => {
  await page.locator(at('components.0')).click();
  await page.keyboard.type('a');
  check('works after it', (await page.evaluate(() => window.changes.length)) > 0);
});

test('in Portuguese', '?example=embeds&language=pt-BR', async (page) => {
  check('buttons', await page.getByRole('button', { name: 'Copiar JSON' }).isVisible());
  check('numbers', ((await page.locator('.dmed-status').textContent()) ?? '').includes('2.000'));
});

for (const example of ['components', 'embeds', 'new'])
  test(`everything of the ${example} has a name`, `?example=${example}`, async (page) => {
    const nameless = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.dmed :is(button, input, textarea, select, [role=group])')]
          .filter((element) => !element.closest('.dmsg-message') || element.className.includes('dmed-'))
          .filter((element) => {
            const labels = 'labels' in element ? [...((element.labels as NodeList | null) ?? [])] : [];
            const text = [element.getAttribute('aria-label'), element.textContent, ...labels.map((l) => l.textContent)];
            return !text.some((name) => name?.trim());
          })
          .map((element) => element.outerHTML.slice(0, 120))
      );
    const keys = await page.evaluate(() => {
      const list = (piece: ReturnType<Editor['getState']>['root']): string[] => [
        piece.key,
        ...Object.values(piece.slots).flat().flatMap(list),
      ];
      return list(window.editor.getState().root);
    });
    for (const key of keys) {
      await page.evaluate((chosen) => window.editor.select({ key: chosen }), key);
      same('no name', await nameless(), []);
    }
  });

test('where a piece went is said', '?example=components', async (page) => {
  await page.locator(at('components.1.components.3.components.0')).click();
  await page.getByRole('button', { name: 'Move right' }).click();
  same('announcement', (await page.locator('.dmed-announcer').textContent())?.trim(), 'Button moved: Row, 2 of 3');
});

const PHONE: BrowserContextOptions = { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true };

test(
  'on a phone',
  '?example=components',
  async (page) => {
    const isWider = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    check('nothing is wider than the page', !isWider);
    const text = page.locator(at('components.0'));
    await text.tap();
    same('a tap chooses', [(await selection(page))?.kind, (await selection(page))?.isWriting], ['text', false]);
    await text.tap();
    same('another writes', (await selection(page))?.isWriting, true);
    check('with the keyboard in the place of the panel', !(await page.locator('.dmed-inspector').isVisible()));
    await page.evaluate(() => {
      const { root } = window.editor.getState();
      window.editor.select({ key: root.slots.components[0].key });
    });
    // a finger moves the piece by its handle
    const grip = await centerOf(page, '.dmed-bar-name--grip');
    const { box } = await centerOf(page, at('components.1.components.1'));
    const session = await page.context().newCDPSession(page);
    const touch = (type: string, points: { x: number; y: number; id: number }[]) =>
      session.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: points });
    const goal = { x: box.x + 100, y: box.y - 2 };
    await touch('touchStart', [{ x: grip.x, y: grip.y, id: 1 }]);
    await touch('touchMove', [{ x: grip.x, y: grip.y + 12, id: 1 }]);
    await touch('touchMove', [{ ...goal, id: 1 }]);
    await touch('touchStart', [
      { ...goal, id: 1 },
      { x: 20, y: 700, id: 2 },
    ]);
    await touch('touchMove', [
      { ...goal, id: 1 },
      { x: 60, y: 600, id: 2 },
    ]);
    check('the line is where the first finger is', await page.locator('.dmed-drop-line').isVisible());
    await touch('touchEnd', []);
    same(
      'moved',
      (await components(page)).map(({ type }) => type),
      [17, 1]
    );
  },
  PHONE
);

test(
  'the panel of a phone does not hide what it is about',
  '?example=components',
  async (page) => {
    await page.locator(at('components.1.components.3.components.0')).tap();
    await page.waitForTimeout(100);
    const piece = (await centerOf(page, at('components.1.components.3.components.0'))).box;
    const panel = (await page.locator('.dmed-inspector').boundingBox())!;
    check('over the panel', piece.y > 0 && piece.y + piece.height <= panel.y, { piece, panel });
    await page.locator('.dmed-sheet-close').tap();
    same('closed', await selection(page), null);
  },
  PHONE
);

test(
  'in a narrow page the panel is under the message',
  '?example=embeds',
  async (page) => {
    await page.locator(at('embeds.0.title')).tap();
    const panel = (await page.locator('.dmed-inspector').boundingBox())!;
    check('at the bottom of the screen', Math.abs(panel.y + panel.height - 800) < 2, panel);
    check('with less than half of it', panel.height <= 800 * 0.46, panel);
  },
  PHONE
);

test(
  'a finger hits what it aims at',
  '?example=components',
  async (page) => {
    // what is on the message has the size that Discord gives it
    const small = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.dmed :is(button, input, textarea, .dmed-switch)')]
          .filter((element) => !element.closest('.dmsg-message, .dmed-hidden') && element.offsetParent)
          .map((element) => ({
            name: element.getAttribute('aria-label') || element.textContent || element.className,
            size: [element.offsetWidth, element.offsetHeight],
            font: parseFloat(getComputedStyle(element).fontSize),
            isWritten: element.matches('textarea, input:not([type=checkbox], [type=radio], [type=color])'),
          }))
          // a phone zooms into a field whose letters are under 16 px
          .filter(({ size, font, isWritten }) => (isWritten ? font < 16 : Math.min(...size) < 38))
      );
    same('with nothing chosen', await small(), []);
    for (const path of [
      'components.0',
      'components.1',
      'components.1.components.3.components.0',
      'components.2.components.0',
    ]) {
      await page.locator(at(path)).tap();
      same(`with the panel of ${path}`, await small(), []);
      await page.locator('.dmed-sheet-close').tap();
    }
    const isWider = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    check('nothing is wider than the page', !isWider);
  },
  { ...PHONE, viewport: { width: 440, height: 956 } }
);

test(
  'the blank images of a gallery on a phone',
  '?example=empty',
  async (page) => {
    for (const count of [3, 5, 10]) {
      await page.evaluate(
        (length) =>
          void window.editor.open([{ type: 12, items: Array.from({ length }, () => ({ media: { url: '' } })) }]),
        count
      );
      await page.waitForFunction((length) => document.querySelectorAll('.dmed-blank--media').length === length, count);
      const cut = await page.locator('.dmed-blank--media').evaluateAll(
        (blanks) =>
          blanks.filter((blank) => {
            const { height } = blank.getBoundingClientRect();
            return height > blank.parentElement!.getBoundingClientRect().height + 1 || blank.scrollHeight > height;
          }).length
      );
      same(`${count} images, none of them cut`, cut, 0);
    }
  },
  { ...PHONE, viewport: { width: 440, height: 956 } }
);

async function open(): Promise<Browser> {
  for (const channel of CHANNELS) {
    try {
      return await chromium.launch({ channel, args: ['--disable-gpu'] });
    } catch {
      // the next one may be installed
    }
  }
  throw new Error(`None of these browsers is installed: ${CHANNELS.join(', ')}`);
}

const only = process.argv.slice(2).find((argument) => !argument.startsWith('--'));
// each page takes its part of the memory, and one that has to wait for it fails for being slow
const GB = 2 ** 30;
const AT_ONCE = Math.max(2, Math.min(4, Math.floor(freemem() / GB)));

/** The processes of a page that was closed stay for some seconds, and pages opened meanwhile would add up. */
async function waitForMemory() {
  for (let i = 0; i < 40 && freemem() < 2 * GB; i++) await new Promise((resolve) => setTimeout(resolve, 250));
}

async function main() {
  const browser = await open();
  const queue = tests.filter(({ name }) => !only || name.includes(only));
  const total = queue.length;
  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { name, query = '', run, options } = next;
      await waitForMemory();
      const context = await browser.newContext({ viewport: { width: 1240, height: 900 }, locale: 'en-US', ...options });
      // a computer that is busy with something else is slow, and not wrong
      context.setDefaultTimeout(15000);
      const page = await context.newPage();
      page.on('console', (message) => {
        const text = message.text();
        // the broken image is there on purpose
        if (message.type() === 'error' && !text.includes('ERR_')) check(`${name}: the console`, false, text);
      });
      const result = { failures: 0 };
      const started = Date.now();
      await current.run(result, async () => {
        page.on('pageerror', (error) => check(`${name}: an error in the page`, false, error.message));
        try {
          await page.goto(url + query);
          await page.waitForSelector('.dmsg-message');
          await run(page);
        } catch (error) {
          check(name, false, String(error).split('\n').slice(0, 4).join(' '));
        }
      });
      console.log(`${result.failures === 0 ? 'ok  ' : 'FAIL'} ${name} (${Date.now() - started} ms)`);
      await context.close();
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  console.log(failures === 0 ? `\nALL PASSED (${total})` : `\n${failures} FAILED`);
  // one whose graphics process has crashed may never close
  await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 5000))]);
  process.exit(failures === 0 ? 0 : 1);
}

void main();
