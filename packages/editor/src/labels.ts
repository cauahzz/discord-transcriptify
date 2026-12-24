import type { Format, Kind, Mode, ProblemCode, RefusalCode } from './core/index.js';

/**
 * Every word on the screen. A `{limit}`, `{count}` or `{name}` is filled in where it is written, so that a language can
 * put it wherever it goes.
 */
export type EditorLabels = {
  /** of the editor as a whole, for who does not see it */
  editor: string;
  message: string;
  kinds: Record<Kind, string>;
  modes: Record<Mode, string>;
  modeSwitch: string;
  formats: Record<Format, string>;
  /** the parts of a piece, by their path in it; with the kind before it, as in `button.label`, only those of the kind */
  parts: Record<string, string>;
  /** what is in a text that is still empty, by the part it is */
  blanks: Record<string, string>;
  refusals: Record<RefusalCode, string>;
  problems: Record<ProblemCode, string>;

  add: string;
  addHere: string;
  addPiece: string;
  undo: string;
  redo: string;
  preview: string;
  backToEditing: string;
  json: string;
  copyJson: string;
  copied: string;
  copiedWithProblems: string;
  copyFailed: string;
  clear: string;
  close: string;
  jsonHelp: string;
  openJson: string;
  notJson: string;
  notMessage: string;
  modeNotAllowed: string;
  isMixed: string;
  isCut: string;

  drag: string;
  moveUp: string;
  moveDown: string;
  moveLeft: string;
  moveRight: string;
  duplicate: string;
  remove: string;
  removePart: string;
  addPart: string;
  outline: string;
  nothingSelected: string;
  emptyMessage: string;
  emptyContainer: string;
  unknownPiece: string;
  brokenImage: string;
  drawingFailed: string;
  writeInMessage: string;

  pieces: string;
  characters: string;
  noProblems: string;
  problemCount: string;
  notes: string;

  style: string;
  styles: Record<'primary' | 'secondary' | 'success' | 'danger' | 'link' | 'premium', string>;
  menuType: string;
  menuTypes: Record<'string' | 'user' | 'role' | 'mentionable' | 'channel', string>;
  accessory: string;
  options: string;
  option: string;
  addOption: string;
  isDefault: string;
  action: string;
  addAction: string;
  actionStyles: Record<'default' | 'danger' | 'link', string>;
  group: string;
  groupLabel: string;
  addGroup: string;
  addItem: string;
  isResponsive: string;
  small: string;
  medium: string;
  large: string;
  noColor: string;
  emojiHelp: string;
  fileHelp: string;

  /** where a piece is, as in "Row, 1 of 3" */
  position: string;
  announceSelected: string;
  announceMoved: string;
  announceAdded: string;
  announceRemoved: string;
  announceCannot: string;
};

export const en: EditorLabels = {
  editor: 'Message editor',
  message: 'Message',
  kinds: {
    message: 'Message',
    layout: 'Message',
    embed: 'Embed',
    field: 'Field',
    row: 'Row',
    button: 'Button',
    select: 'Menu',
    overflowMenu: 'Actions menu',
    section: 'Section',
    text: 'Text',
    thumbnail: 'Thumbnail',
    gallery: 'Gallery',
    media: 'Image',
    file: 'File',
    separator: 'Separator',
    container: 'Container',
    collapsible: 'Collapsible',
    collapsibleItem: 'Item',
    unknown: 'Unknown piece',
  },
  modes: { embeds: 'Text and embeds', components: 'Components V2' },
  modeSwitch: 'Kind of message',
  formats: {
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    strikethrough: 'Strikethrough',
    spoiler: 'Spoiler',
    code: 'Code',
    link: 'Link',
    heading: 'Heading',
    list: 'List',
    quote: 'Quote',
  },
  parts: {
    content: 'Text',
    title: 'Title',
    description: 'Description',
    url: 'Link',
    color: 'Color',
    timestamp: 'Date',
    author: 'Author',
    'author.name': 'Author',
    'author.url': 'Author link',
    'author.icon_url': 'Author picture',
    footer: 'Footer',
    'footer.text': 'Footer',
    'footer.icon_url': 'Footer picture',
    image: 'Image',
    'image.url': 'Image address',
    thumbnail: 'Thumbnail',
    'thumbnail.url': 'Thumbnail address',
    name: 'Name',
    value: 'Value',
    inline: 'Side by side',
    label: 'Text',
    emoji: 'Emoji',
    custom_id: 'Identifier (custom_id)',
    sku_id: 'Product (SKU)',
    disabled: 'Disabled',
    placeholder: 'Text when empty',
    min_values: 'At least',
    max_values: 'At most',
    options: 'Options',
    'media.url': 'Address',
    alt: 'Description',
    spoiler: 'Spoiler',
    'file.url': 'File name',
    accent_color: 'Accent color',
    divider: 'Visible line',
    spacing: 'Space',
    components: 'Pieces',
    items: 'Images',
    'collapsible.items': 'Items',
    'collapsibleItem.label': 'Title',
    expanded: 'Open from the start',
    groups: 'Actions',
    size: 'Size',
    style: 'Style',
    fields: 'Fields',
    embeds: 'Embeds',
    accessory: 'Accessory',
  },
  blanks: {
    content: 'Write something…',
    title: 'Title',
    description: 'Description',
    'author.name': 'Author',
    'footer.text': 'Footer',
    name: 'Name',
    value: 'Value',
    label: 'Button',
    'collapsibleItem.label': 'Title',
    image: 'Add an image',
  },
  refusals: {
    notHere: 'This does not go here',
    full: 'Full: {limit} at most',
    mixedRow: 'A row has buttons or one menu, not both',
    insideItself: 'A piece does not go inside itself',
    tooManyPieces: 'Discord takes {limit} pieces at most',
    notAllowed: 'This page does not take it',
    tooManyOfKind: 'This page takes {limit} at most',
    gone: 'It is no longer there',
  },
  problems: {
    required: 'Needs to be filled in',
    labelOrEmoji: 'Needs a text or an emoji',
    tooLong: '{count} of {limit} characters',
    badUrl: 'Not a complete address, as in https://example.com',
    badEmoji: 'Not an emoji Discord knows',
    duplicateId: 'Another piece has the same identifier',
    duplicateNumber: 'Another piece has the same number in "id"',
    badValue: 'Discord could not read this value',
    duplicateValue: 'Another option has the same value',
    badRange: 'Does not match the number of options',
    tooMany: '{count}, and Discord takes {limit}',
    tooFew: 'Needs at least {limit}',
    notHere: 'Discord does not take it in this place',
    mixedRow: 'A row has buttons or one menu, not both',
    emptyMessage: 'The message is empty',
    emptyEmbed: 'The embed is empty',
    emptyContainer: 'The container is empty',
    emptyItem: 'The item is empty',
    tooManyPieces: '{count} pieces, and Discord takes {limit}',
    tooMuchText: '{count} characters in all, and Discord takes {limit}',
    notAllowed: 'This page does not take it',
    tooManyOfKind: '{count}, and this page takes {limit}',
    needsFile: 'The file has to be sent with the message',
    unknownPiece: 'The editor does not know this piece, and keeps it as it came',
  },

  add: 'Add',
  addHere: 'Add here',
  addPiece: 'Add {name}',
  undo: 'Undo',
  redo: 'Redo',
  preview: 'Preview',
  backToEditing: 'Edit',
  json: 'JSON',
  copyJson: 'Copy JSON',
  copied: 'Copied',
  copiedWithProblems: 'Copied, with problems',
  copyFailed: 'Could not copy',
  clear: 'Start over',
  close: 'Close',
  jsonHelp: 'The JSON of this message. Paste another one here to edit it: a message, an embed or a component.',
  openJson: 'Open this JSON',
  notJson: 'This is not JSON. Look for a missing comma or quote.',
  notMessage: 'This is JSON, but not of a message, an embed or a component.',
  modeNotAllowed: 'This page does not take this kind of message.',
  isMixed: 'Discord does not take embeds and Components V2 in one message, so each went to its own side.',
  isCut: 'Part of it is of a kind this page does not take, and was left out.',

  drag: 'Drag {name}',
  moveUp: 'Move up',
  moveDown: 'Move down',
  moveLeft: 'Move left',
  moveRight: 'Move right',
  duplicate: 'Duplicate',
  remove: 'Delete',
  removePart: 'Remove {name}',
  addPart: 'Add to it',
  outline: 'In this message',
  nothingSelected: 'Click on a part of the message to change it.',
  emptyMessage: 'Drag a piece here, or click on one above.',
  emptyContainer: 'Drop a piece here',
  unknownPiece: 'Unknown piece (type {name})',
  brokenImage: 'This image does not load',
  drawingFailed: 'This message could not be drawn. Its JSON can still be copied and changed.',
  writeInMessage: 'Write it in the message itself.',

  pieces: '{count} of {limit} pieces',
  characters: '{count} of {limit} characters',
  noProblems: 'Ready to send',
  problemCount: 'Problems: {count}',
  notes: 'Good to know',

  style: 'Style',
  styles: {
    primary: 'Primary',
    secondary: 'Secondary',
    success: 'Success',
    danger: 'Danger',
    link: 'Link',
    premium: 'Shop',
  },
  menuType: 'What it lists',
  menuTypes: { string: 'Options', user: 'Users', role: 'Roles', mentionable: 'Users and roles', channel: 'Channels' },
  accessory: 'On the side',
  options: 'Options',
  option: 'Option {count}',
  addOption: 'Add an option',
  isDefault: 'Chosen from the start',
  action: 'Action {count}',
  addAction: 'Add an action',
  actionStyles: { default: 'Default', danger: 'Danger', link: 'Link' },
  group: 'Group {count}',
  groupLabel: 'Title of the group',
  addGroup: 'Add a group',
  addItem: 'Add an item',
  isResponsive: 'Smaller where there is little room',
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
  noColor: 'No color',
  emojiHelp: 'An emoji, or the code of a custom one, as in <:name:123>',
  fileHelp: 'Send a file with this name along with the message.',

  position: '{name}, {count} of {limit}',
  announceSelected: '{name} selected',
  announceMoved: '{name} moved: {place}',
  announceAdded: '{name} added',
  announceRemoved: '{name} deleted',
  announceCannot: 'Not possible: {name}',
};

export const ptBR: EditorLabels = {
  editor: 'Editor de mensagem',
  message: 'Mensagem',
  kinds: {
    message: 'Mensagem',
    layout: 'Mensagem',
    embed: 'Embed',
    field: 'Campo',
    row: 'Linha',
    button: 'Botão',
    select: 'Menu',
    overflowMenu: 'Menu de ações',
    section: 'Seção',
    text: 'Texto',
    thumbnail: 'Miniatura',
    gallery: 'Galeria',
    media: 'Imagem',
    file: 'Arquivo',
    separator: 'Separador',
    container: 'Contêiner',
    collapsible: 'Recolhível',
    collapsibleItem: 'Item',
    unknown: 'Peça desconhecida',
  },
  modes: { embeds: 'Texto e embeds', components: 'Components V2' },
  modeSwitch: 'Tipo de mensagem',
  formats: {
    bold: 'Negrito',
    italic: 'Itálico',
    underline: 'Sublinhado',
    strikethrough: 'Tachado',
    spoiler: 'Spoiler',
    code: 'Código',
    link: 'Link',
    heading: 'Título',
    list: 'Lista',
    quote: 'Citação',
  },
  parts: {
    content: 'Texto',
    title: 'Título',
    description: 'Descrição',
    url: 'Link',
    color: 'Cor',
    timestamp: 'Data',
    author: 'Autor',
    'author.name': 'Autor',
    'author.url': 'Link do autor',
    'author.icon_url': 'Imagem do autor',
    footer: 'Rodapé',
    'footer.text': 'Rodapé',
    'footer.icon_url': 'Imagem do rodapé',
    image: 'Imagem',
    'image.url': 'Endereço da imagem',
    thumbnail: 'Miniatura',
    'thumbnail.url': 'Endereço da miniatura',
    name: 'Nome',
    value: 'Valor',
    inline: 'Lado a lado',
    label: 'Texto',
    emoji: 'Emoji',
    custom_id: 'Identificador (custom_id)',
    sku_id: 'Produto (SKU)',
    disabled: 'Desativado',
    placeholder: 'Texto quando vazio',
    min_values: 'No mínimo',
    max_values: 'No máximo',
    options: 'Opções',
    'media.url': 'Endereço',
    alt: 'Descrição',
    spoiler: 'Spoiler',
    'file.url': 'Nome do arquivo',
    accent_color: 'Cor de destaque',
    divider: 'Linha visível',
    spacing: 'Espaço',
    components: 'Peças',
    items: 'Imagens',
    'collapsible.items': 'Itens',
    'collapsibleItem.label': 'Título',
    expanded: 'Aberto desde o início',
    groups: 'Ações',
    size: 'Tamanho',
    style: 'Estilo',
    fields: 'Campos',
    embeds: 'Embeds',
    accessory: 'Acessório',
  },
  blanks: {
    content: 'Escreva algo…',
    title: 'Título',
    description: 'Descrição',
    'author.name': 'Autor',
    'footer.text': 'Rodapé',
    name: 'Nome',
    value: 'Valor',
    label: 'Botão',
    'collapsibleItem.label': 'Título',
    image: 'Adicionar imagem',
  },
  refusals: {
    notHere: 'Isso não cabe aqui',
    full: 'Cheio: no máximo {limit}',
    mixedRow: 'Uma linha tem botões ou um menu, não os dois',
    insideItself: 'Uma peça não entra nela mesma',
    tooManyPieces: 'O Discord aceita no máximo {limit} peças',
    notAllowed: 'Esta página não aceita isso',
    tooManyOfKind: 'Esta página aceita no máximo {limit}',
    gone: 'Não está mais aí',
  },
  problems: {
    required: 'Precisa ser preenchido',
    labelOrEmoji: 'Precisa de um texto ou de um emoji',
    tooLong: '{count} de {limit} caracteres',
    badUrl: 'Não é um endereço completo, como https://example.com',
    badEmoji: 'O Discord não conhece esse emoji',
    duplicateId: 'Outra peça tem o mesmo identificador',
    duplicateNumber: 'Outra peça tem o mesmo número em "id"',
    badValue: 'O Discord não conseguiria ler este valor',
    duplicateValue: 'Outra opção tem o mesmo valor',
    badRange: 'Não combina com o número de opções',
    tooMany: 'São {count}, e o Discord aceita {limit}',
    tooFew: 'Precisa de pelo menos {limit}',
    notHere: 'O Discord não aceita isso neste lugar',
    mixedRow: 'Uma linha tem botões ou um menu, não os dois',
    emptyMessage: 'A mensagem está vazia',
    emptyEmbed: 'O embed está vazio',
    emptyContainer: 'O contêiner está vazio',
    emptyItem: 'O item está vazio',
    tooManyPieces: 'São {count} peças, e o Discord aceita {limit}',
    tooMuchText: 'São {count} caracteres ao todo, e o Discord aceita {limit}',
    notAllowed: 'Esta página não aceita isso',
    tooManyOfKind: 'São {count}, e esta página aceita {limit}',
    needsFile: 'O arquivo precisa ser enviado junto com a mensagem',
    unknownPiece: 'O editor não conhece esta peça, e a mantém como veio',
  },

  add: 'Adicionar',
  addHere: 'Adicionar aqui',
  addPiece: 'Adicionar {name}',
  undo: 'Desfazer',
  redo: 'Refazer',
  preview: 'Ver como fica',
  backToEditing: 'Editar',
  json: 'JSON',
  copyJson: 'Copiar JSON',
  copied: 'Copiado',
  copiedWithProblems: 'Copiado, com problemas',
  copyFailed: 'Não deu para copiar',
  clear: 'Começar de novo',
  close: 'Fechar',
  jsonHelp: 'O JSON desta mensagem. Cole outro aqui para editar: uma mensagem, um embed ou um componente.',
  openJson: 'Abrir este JSON',
  notJson: 'Isso não é um JSON. Procure uma vírgula ou aspas faltando.',
  notMessage: 'Isso é um JSON, mas não de uma mensagem, um embed ou um componente.',
  modeNotAllowed: 'Esta página não aceita esse tipo de mensagem.',
  isMixed: 'O Discord não aceita embeds e Components V2 na mesma mensagem, então cada um foi para o seu lado.',
  isCut: 'Uma parte é de um tipo que esta página não aceita, e ficou de fora.',

  drag: 'Arrastar {name}',
  moveUp: 'Mover para cima',
  moveDown: 'Mover para baixo',
  moveLeft: 'Mover para a esquerda',
  moveRight: 'Mover para a direita',
  duplicate: 'Duplicar',
  remove: 'Excluir',
  removePart: 'Tirar {name}',
  addPart: 'Acrescentar',
  outline: 'Nesta mensagem',
  nothingSelected: 'Clique em uma parte da mensagem para mudá-la.',
  emptyMessage: 'Arraste uma peça para cá, ou clique em uma acima.',
  emptyContainer: 'Solte uma peça aqui',
  unknownPiece: 'Peça desconhecida (tipo {name})',
  brokenImage: 'Esta imagem não carrega',
  drawingFailed: 'Não foi possível desenhar esta mensagem. O JSON ainda pode ser copiado e alterado.',
  writeInMessage: 'Escreva na própria mensagem.',

  pieces: '{count} de {limit} peças',
  characters: '{count} de {limit} caracteres',
  noProblems: 'Pronta para enviar',
  problemCount: 'Problemas: {count}',
  notes: 'Bom saber',

  style: 'Estilo',
  styles: {
    primary: 'Principal',
    secondary: 'Secundário',
    success: 'Sucesso',
    danger: 'Perigo',
    link: 'Link',
    premium: 'Loja',
  },
  menuType: 'O que ele lista',
  menuTypes: {
    string: 'Opções',
    user: 'Usuários',
    role: 'Cargos',
    mentionable: 'Usuários e cargos',
    channel: 'Canais',
  },
  accessory: 'Ao lado',
  options: 'Opções',
  option: 'Opção {count}',
  addOption: 'Adicionar uma opção',
  isDefault: 'Já vem escolhida',
  action: 'Ação {count}',
  addAction: 'Adicionar uma ação',
  actionStyles: { default: 'Padrão', danger: 'Perigo', link: 'Link' },
  group: 'Grupo {count}',
  groupLabel: 'Título do grupo',
  addGroup: 'Adicionar um grupo',
  addItem: 'Adicionar um item',
  isResponsive: 'Menor onde há pouco espaço',
  small: 'Pequeno',
  medium: 'Médio',
  large: 'Grande',
  noColor: 'Sem cor',
  emojiHelp: 'Um emoji, ou o código de um personalizado, como <:nome:123>',
  fileHelp: 'Envie um arquivo com este nome junto com a mensagem.',

  position: '{name}, {count} de {limit}',
  announceSelected: 'Selecionado: {name}',
  announceMoved: 'Movido: {name}, {place}',
  announceAdded: 'Adicionado: {name}',
  announceRemoved: 'Excluído: {name}',
  announceCannot: 'Não é possível: {name}',
};

/** Puts the values in the places a text has for them. */
export function fill(text: string, values: Record<string, string | number | undefined>): string {
  return text.replace(/\{(\w+)\}/g, (place, name: string) => String(values[name] ?? place));
}

/** Labels given by the page, over those of the editor: only what is there is replaced, also inside a group. */
export type PartialLabels = {
  [Name in keyof EditorLabels]?: EditorLabels[Name] extends string ? string : Partial<EditorLabels[Name]>;
};

export function mergeLabels(labels: PartialLabels | undefined): EditorLabels {
  if (!labels) return en;
  const merged = Object.entries(en).map(([name, value]) => {
    const given = labels[name as keyof EditorLabels];
    return [name, typeof value === 'string' ? (given ?? value) : { ...value, ...(given as object | undefined) }];
  });
  return Object.fromEntries(merged) as EditorLabels;
}

/** The word for a part, with the one only a kind of piece has before the one of all. */
export function wordOf(words: Record<string, string>, kind: Kind, part: string): string | undefined {
  return words[`${kind}.${part}`] ?? words[part];
}
