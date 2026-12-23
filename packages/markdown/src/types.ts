/**
 * What the text is, which decides how much of the markdown Discord reads in it:
 * - `message`: the content of a message, a text display, or the description and the field values of an embed
 * - `reply`: the line above a reply, where lists and masked links stay as they were typed
 * - `title`: the title of an embed or the name of a field, which only take styles and emoji
 */
export type MarkdownMode = 'message' | 'reply' | 'title';

export type TextNode = { type: 'text'; content: string };

/** A style or a block that only wraps what is in it. */
export type WrapperNode = {
  type: 'strong' | 'em' | 'underline' | 'strikethrough' | 'spoiler' | 'blockQuote' | 'subtext';
  content: MarkdownNode[];
};

export type HeadingNode = { type: 'heading'; level: 1 | 2 | 3; content: MarkdownNode[] };

export type ListNode = {
  type: 'list';
  ordered: boolean;
  /** the number of the first item, or null when the list has bullets */
  start: number | null;
  items: MarkdownNode[][];
};

export type InlineCodeNode = { type: 'inlineCode'; content: string };

export type CodeBlockNode = {
  type: 'codeBlock';
  /** as it was typed, or empty */
  language: string;
  content: string;
};

export type LinkNode = {
  type: 'link';
  /** as it was typed: check it with `isSafeLinkTarget` before it becomes an `href` */
  target: string;
  title?: string;
  content: MarkdownNode[];
  /** `[text](address)`, the address alone, or `<address>` */
  form: 'masked' | 'bare' | 'angle';
};

export type MentionNode = { type: 'user' | 'role' | 'channel'; id: string };

export type SlashCommandNode = {
  type: 'slashCommand';
  id: string;
  /** the command with its group and subcommand, without the slash */
  fullName: string;
};

export type GuildNavigationNode = {
  type: 'guildNavigation';
  navigation: 'customize' | 'browse' | 'guide' | 'linked-roles';
  /** the role of a `linked-roles` that names one */
  roleId?: string;
};

export type CustomEmojiNode = { type: 'customEmoji'; id: string; name: string; animated: boolean };

export type UnicodeEmojiNode = {
  type: 'unicodeEmoji';
  /** the whole emoji, with its joiners and variation selectors */
  name: string;
};

export type TimestampStyle = 't' | 'T' | 'd' | 'D' | 'f' | 'F' | 's' | 'S' | 'R';

export type TimestampNode = {
  type: 'timestamp';
  /** in seconds */
  timestamp: number;
  /** Discord takes a date without a style as `f` */
  format?: TimestampStyle;
};

export type MarkdownNode =
  | TextNode
  | WrapperNode
  | HeadingNode
  | ListNode
  | InlineCodeNode
  | CodeBlockNode
  | LinkNode
  | MentionNode
  | { type: 'everyone' | 'here' }
  | { type: 'br' }
  | SlashCommandNode
  | GuildNavigationNode
  | CustomEmojiNode
  | UnicodeEmojiNode
  | TimestampNode;
