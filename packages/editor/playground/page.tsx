import { DiscordProvider, Message, styles as messageStyles, type DrawnMessage } from 'discord-message-react';
import { createEditor, MessageEditor, styles } from 'discord-message-editor';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { examples } from './examples.js';

const params = new URLSearchParams(window.location.search);
const example = params.get('example') ?? 'components';
const theme = (params.get('theme') ?? 'dark') as 'dark' | 'light' | 'auto';

const editor = createEditor({ value: examples[example] });
// for the tests, which look at the message as well as at the screen
Object.assign(window, { editor });

const sheet = document.createElement('style');
sheet.textContent = messageStyles + styles;
document.head.append(sheet);

const author = { name: 'Harbor' };
const message = {
  ...(examples[example] as object),
  author: { id: '0', username: author.name, bot: true },
  timestamp: new Date().toISOString(),
} as unknown as DrawnMessage;

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {params.get('view') === 'message' ? (
      // the message by itself, as the editor has to show it
      <DiscordProvider data={{ users: { 0: author } }}>
        <div style={{ width: Number(params.get('width')), padding: '44px 0' }}>
          <Message message={message} />
        </div>
      </DiscordProvider>
    ) : (
      <MessageEditor editor={editor} theme={theme} author={author} />
    )}
  </React.StrictMode>
);
