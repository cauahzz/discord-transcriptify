# discord-message-markdown

Reads the markdown of Discord messages into a typed tree. It has no dependencies, runs in Node and in the
browser, and leaves the drawing to you.

It is the parser of [discord-transcriptify](https://github.com/cauahzz/discord-transcriptify).

```shell
npm install discord-message-markdown
```

## Usage

```ts
import { parseMarkdown } from 'discord-message-markdown';

parseMarkdown('**Hi** <@123456789012345678>');
// [
//   { type: 'strong', content: [{ type: 'text', content: 'Hi' }] },
//   { type: 'text', content: ' ' },
//   { type: 'user', id: '123456789012345678' },
// ]
```

It never throws. What is no markdown comes back as text.

### Modes

Discord does not read the same markdown everywhere, so the second argument says what the text is:

| Mode                  | For                                                                                    |
| --------------------- | -------------------------------------------------------------------------------------- |
| `message` _(default)_ | the content of a message, a text display, the description and field values of an embed |
| `reply`               | the line above a reply, where lists and masked links stay as typed                     |
| `title`               | the title of an embed and the name of a field, which only take styles and emoji        |

### Nodes

| `type`                                                                           | Fields                                                                        |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `text`                                                                           | `content: string`                                                             |
| `strong`, `em`, `underline`, `strikethrough`, `spoiler`, `blockQuote`, `subtext` | `content: MarkdownNode[]`                                                     |
| `heading`                                                                        | `level: 1 \| 2 \| 3`, `content: MarkdownNode[]`                               |
| `list`                                                                           | `ordered`, `start: number \| null`, `items: MarkdownNode[][]`                 |
| `inlineCode`                                                                     | `content: string`                                                             |
| `codeBlock`                                                                      | `language: string`, `content: string`                                         |
| `link`                                                                           | `target`, `title?`, `content`, `form: 'masked' \| 'bare' \| 'angle'`          |
| `user`, `role`, `channel`                                                        | `id`                                                                          |
| `everyone`, `here`, `br`                                                         |                                                                               |
| `slashCommand`                                                                   | `id`, `fullName`                                                              |
| `guildNavigation`                                                                | `navigation: 'customize' \| 'browse' \| 'guide' \| 'linked-roles'`, `roleId?` |
| `customEmoji`                                                                    | `id`, `name`, `animated`                                                      |
| `unicodeEmoji`                                                                   | `name`, the whole emoji                                                       |
| `timestamp`                                                                      | `timestamp` in seconds, `format?`                                             |

Mentions carry only the id: the names are yours to look up.

## Check every link

The `target` of a link is what the person typed, and that can be `javascript:`. Test it before it becomes an
`href`:

```tsx
import { isSafeLinkTarget, type LinkNode } from 'discord-message-markdown';

function Link({ node, children }: { node: LinkNode; children: React.ReactNode }) {
  if (!isSafeLinkTarget(node.target)) return <>{children}</>;
  return (
    <a href={node.target} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
```

`isSafeLinkTarget` accepts `http:`, `https:`, `mailto:` and `discord:`.

Text is given as it was typed too. React escapes it; if you build HTML yourself, escape it.

## Versions

Until 1.0, a minor version can change the tree. The changes are in the
[changelog](https://github.com/cauahzz/discord-transcriptify/blob/main/packages/markdown/CHANGELOG.md).

## License

Apache-2.0. The rules started from discord-markdown-parser and simple-markdown; see
[NOTICE](https://github.com/cauahzz/discord-transcriptify/blob/main/packages/markdown/NOTICE).
