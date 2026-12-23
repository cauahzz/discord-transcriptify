# discord-message-editor

A React editor for Discord messages where the message is the form: click on a text to write in it, drag a piece to where
it goes, and copy the JSON to send. It makes plain messages, with or without embeds, and messages with Components V2.

```shell
npm install discord-message-editor
```

React 18 or 19. The message is drawn by
[discord-message-react](https://github.com/cauahzz/discord-transcriptify/tree/main/packages/react), which comes with it.

## Usage

```tsx
import { MessageEditor } from 'discord-message-editor';
import 'discord-message-react/styles.css';
import 'discord-message-editor/styles.css';

export function Page() {
  return (
    <MessageEditor
      defaultValue={{ content: 'Hello!' }}
      author={{ name: 'My bot', avatarUrl: '/avatar.png' }}
      onChange={(message, { problems }) => save(message, problems)}
    />
  );
}
```

`onChange` gets the JSON that goes in the body of
[Create Message](https://discord.com/developers/docs/resources/message#create-message), or in `channel.send()` of
discord.js, and what Discord would refuse in it. The editor sends nothing.

| Prop            | What it is                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------ |
| `defaultValue`  | the message to start with, as an object or as text; a message, an embed or a component     |
| `onChange`      | called with `(message, { mode, problems })` when the message changes                       |
| `author`        | `name` and `avatarUrl` of who sends it                                                     |
| `modes`         | `embeds` _(text, embeds and buttons)_ and `components`; with only one, nothing to switch   |
| `allow`         | what can be added, below                                                                   |
| `attachments`   | the files that go with the message, to show what points at them as `attachment://name.png` |
| `data`          | the names of users, roles and channels, as `DiscordProvider` takes them                    |
| `theme`         | `dark` _(default)_, `light` or `auto`, of the editor around the message                    |
| `labels`        | the words of the editor, below                                                             |
| `messageLabels` | the words of the message, as `DiscordProvider` takes them                                  |
| `locale`        | for the numbers and the dates, `en-US` if not given                                        |
| `inspectors`    | the panel of a kind of piece, below                                                        |
| `editor`        | an editor made with `useMessageEditor()`, in place of `defaultValue`, `modes` and `allow`  |

Of `attachments`, a message with embeds draws only the files an embed points at and the ones in its own `attachments`.

An image is loaded from the address someone writes, so whoever hosts it sees who opened the page.

## Only some pieces

`allow` says which pieces can be added, and how many of each. This one takes a text, an embed and a button:

```tsx
<MessageEditor modes={['embeds']} allow={{ content: true, embed: 1, field: true, button: 1 }} />
```

The rows come along with their buttons. A JSON that has more still opens, with the rest listed as a problem.

## Changing the message from the page

```tsx
import { MessageEditor, useMessageEditor } from 'discord-message-editor';

function Page() {
  const editor = useMessageEditor({ value: template });
  return (
    <>
      <button onClick={() => editor.open(anotherTemplate)}>Use another template</button>
      <button onClick={() => send(editor.toJSON())}>Send</button>
      <MessageEditor editor={editor} />
    </>
  );
}
```

The editor also has `insert`, `move`, `update`, `remove`, `undo` and the rest of what the screen does. All of it works
without React, from `discord-message-editor/core`:

```ts
import { createEditor } from 'discord-message-editor/core';

const editor = createEditor({ value: json });
const { problems } = editor.getState();
```

That is also a way to check a message before sending it, in a bot.

Each change is a step to undo. Those of a text that is being typed are one, when they say what they are about, and
`batch` makes one of all that is done inside it:

```ts
editor.update(key, 'label', text, 'label');
editor.batch(() => {
  editor.update(key, 'style', 5);
  editor.update(key, 'url', 'https://example.com');
});
```

## Another arrangement

`MessageEditor` is these parts in one arrangement, and a page can have its own:

```tsx
<EditorProvider editor={editor}>
  <DragLayer>
    <EditorPalette />
    <EditorCanvas />
    <EditorInspector />
    <EditorStatus />
    <EditorToolbar />
  </DragLayer>
</EditorProvider>
```

A part of your own reads the message with `useEditorState()` and changes it with `useEditorView().editor`.

`inspectors` changes the panel of one kind of piece. This one lets someone choose what a button does from a list:

```tsx
import { defaultInspectors, Field, getText, MessageEditor, type InspectorProps } from 'discord-message-editor';

function ButtonPanel({ piece, editor }: InspectorProps) {
  const Default = defaultInspectors.button!;
  return (
    <>
      <Field piece={piece} part="custom_id" label="What it does">
        {(ids) => (
          <select
            {...ids}
            value={getText(piece, 'custom_id')}
            onChange={(event) => editor.update(piece.key, 'custom_id', event.target.value)}
          >
            <option value="">Choose one</option>
            <option value="ticket">Opens a ticket</option>
            <option value="roles">Gives a role</option>
          </select>
        )}
      </Field>
      <Default piece={piece} editor={editor} />
    </>
  );
}

<MessageEditor inspectors={{ button: ButtonPanel }} />;
```

## Words and colors

The editor is in English, and `ptBR` is Brazilian Portuguese. Any label can be given alone:

```tsx
import { MessageEditor, ptBR } from 'discord-message-editor';

<MessageEditor labels={{ ...ptBR, copyJson: 'Copiar mensagem' }} locale="pt-BR" />;
```

The colors, the corners and the font are variables:

```css
.dmed {
  --dmed-accent: #f2a65a;
  --dmed-on-accent: #2b1600;
  --dmed-radius: 4px;
  --dmed-font: 'Inter', sans-serif;
}
```

The others are `--dmed-background`, `--dmed-surface`, `--dmed-raised`, `--dmed-hover`, `--dmed-border`,
`--dmed-border-strong`, `--dmed-text`, `--dmed-text-muted`, `--dmed-danger`, `--dmed-shadow` and
`--dmed-message-background`. None of them changes the message.

## Keyboard

With the focus on the message:

| Key                              | What it does                                          |
| -------------------------------- | ----------------------------------------------------- |
| `↑` `↓`                          | choose the piece before or after                      |
| `Enter`                          | write in it                                           |
| `Tab`                            | while writing, go to the buttons that format the text |
| `Esc`                            | stop writing, then go to the piece around             |
| `Alt` + `↑` `↓`                  | move it, in and out of the containers                 |
| `Ctrl` + `D`                     | duplicate it                                          |
| `Delete`                         | delete it                                             |
| `Ctrl` + `Z`, `Ctrl` `Shift` `Z` | undo and redo                                         |

On a touch screen, a tap chooses, another writes, and the handle over the piece drags it.

## What it does not do

- It sends nothing, and keeps no files: a file is a name in the JSON, to be sent along with it.
- `Collapsible` and `OverflowMenu`, which Discord still has in preview, are kept as they came and cannot be edited.
- Polls and modals are not messages of this kind.

## Versions

Until 1.0, a minor version can change the props and the classes. The changes are in the
[changelog](https://github.com/cauahzz/discord-transcriptify/blob/main/packages/editor/CHANGELOG.md).

## License

Apache-2.0
