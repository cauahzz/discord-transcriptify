/// <reference types="node" />
import { AsyncLocalStorage } from 'node:async_hooks';
import { isDeepStrictEqual } from 'node:util';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Editor, JsonObject } from 'discord-message-editor/core';
import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright-core';

declare const window: Window & { editor: Editor };

// The browser of whoever runs it, so that nothing has to be downloaded.
const CHANNELS = ['chrome', 'msedge'];

// eslint-disable-next-line @typescript-eslint/no-require-imports -- a script, and not a part of the package
const { buildPage } = require('../playground/build.cjs') as { buildPage(file: string): string };
const url = pathToFileURL(buildPage(join(__dirname, '../playground/out/index.html'))).href;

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

for (const example of ['components', 'embeds']) {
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

test('editing takes no room in the message', '?example=embeds', async (page) => {
  const editing = await looks(page);
  await page.getByRole('button', { name: 'Preview' }).click();
  const preview = await looks(page);
  // in the editor a link is not a link, so only the boxes have to be the same
  const boxesOf = (elements: typeof editing) => [...new Set(elements.map(({ box }) => box))];
  same('the boxes of what is edited', boxesOf(editing), boxesOf(preview));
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
  await page.locator(at('components.1.components.1')).click();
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

async function open(): Promise<Browser> {
  for (const channel of CHANNELS) {
    try {
      return await chromium.launch({ channel });
    } catch {
      // the next one may be installed
    }
  }
  throw new Error(`None of these browsers is installed: ${CHANNELS.join(', ')}`);
}

const only = process.argv[2];
const AT_ONCE = 6;

async function main() {
  const browser = await open();
  const queue = tests.filter(({ name }) => !only || name.includes(only));
  const total = queue.length;
  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { name, query = '', run, options } = next;
      const context = await browser.newContext({ viewport: { width: 1240, height: 900 }, locale: 'en-US', ...options });
      context.setDefaultTimeout(4000);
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
  await browser.close();
  console.log(failures === 0 ? `\nALL PASSED (${total})` : `\n${failures} FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}

void main();
