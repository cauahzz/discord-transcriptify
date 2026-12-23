import { DiscordProvider, Message, styles as messageStyles, type DrawnMessage } from 'discord-message-react';
import { createEditor, en, MessageEditor, ptBR, styles } from 'discord-message-editor';
import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { Arrangement } from './Arrangement.js';
import { attachments as files, examples } from './examples.js';

const params = new URLSearchParams(window.location.search);
const example = params.get('example') ?? 'components';
const theme = (params.get('theme') ?? 'dark') as 'dark' | 'light' | 'auto';

const editor = createEditor({ value: examples[example] });
const changes: object[] = [];
// for the tests, which look at the message as well as at the screen
Object.assign(window, { editor, changes });

const sheet = document.createElement('style');
sheet.textContent = messageStyles + styles;
document.head.append(sheet);

// any other file would be shown on its own, as Discord does
const attachments = files.filter(({ filename }) => JSON.stringify(examples[example]).includes(filename));
const author = { name: 'Harbor' };
const message = {
  ...(examples[example] as object),
  author: { id: '0', username: author.name, bot: true },
  timestamp: new Date().toISOString(),
  attachments,
} as unknown as DrawnMessage;

const root = document.getElementById('root')!;
const isPortuguese = params.get('language') === 'pt-BR';
const page = (
  <React.StrictMode>
    {params.get('view') === 'message' ? (
      // the message by itself, as the editor has to show it
      <DiscordProvider data={{ users: { 0: author } }}>
        <div style={{ width: Number(params.get('width')), padding: '44px 0' }}>
          <Message message={message} />
        </div>
      </DiscordProvider>
    ) : params.get('view') === 'arrangement' ? (
      <Arrangement />
    ) : (
      <MessageEditor
        editor={editor}
        theme={theme}
        author={author}
        attachments={attachments}
        labels={isPortuguese ? ptBR : en}
        locale={isPortuguese ? 'pt-BR' : 'en-US'}
        onChange={(json, change) => changes.push({ json, ...change })}
      />
    )}
  </React.StrictMode>
);

if (params.get('view') === 'hydrate') {
  // as a server sends it, and then the page takes it over
  root.innerHTML = renderToString(page);
  hydrateRoot(root, page, { onRecoverableError: (error) => console.error(error) });
} else createRoot(root).render(page);
