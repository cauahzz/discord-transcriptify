import type { ChannelType } from 'discord-api-types/v10';
import type { InviteData } from './invites.js';
import type { TextFileData } from './textFile.js';

export type DiscordUserData = {
  name: string;
  avatarUrl?: string;
  /** of the name above a message, which is the color of the highest role that has one */
  color?: number;
  /** of the highest role that has one */
  roleIcon?: { url: string; name?: string };
};

export type DiscordRoleData = {
  name: string;
  /** as the API gives it; 0 is a role without a color */
  color?: number;
};

export type DiscordChannelData = { name: string; type?: ChannelType };

/**
 * What the JSON of a message only has the id of. Plain data, so it can be made on a server and handed to the browser.
 * What is missing is drawn as the client draws what it cannot find, such as `@unknown-user`.
 */
export type DiscordData = {
  users?: Record<string, DiscordUserData>;
  roles?: Record<string, DiscordRoleData>;
  channels?: Record<string, DiscordChannelData>;
  /** the address to use for each one in the JSON; null leaves the image out */
  media?: Record<string, string | null>;
  /** by the code of the invite; null is one that is invalid or has expired, and without an entry only the link is shown */
  invites?: Record<string, InviteData | null>;
  /** the start of a text file, by its address, which its card shows */
  textFiles?: Record<string, TextFileData>;
};

/** The words of the client that are not in the message. */
export type DiscordLabels = {
  spoiler: string;
  customizeChannels: string;
  browseChannels: string;
  serverGuide: string;
  linkedRoles: string;
  unknownUser: string;
  unknownRole: string;
  unknownChannel: string;
  watchVideo: string;
  app: string;
  edited: string;
  shop: string;
  file: string;
  download: string;
  selectOption: string;
  selectUser: string;
  selectRole: string;
  selectMentionable: string;
  selectChannel: string;
  moreActions: string;
  used: string;
  aCommand: string;
  notLoaded: string;
  seeAttachment: string;
  seeSticker: string;
  animatedSticker: string;
  selectAnswer: string;
  selectAnswers: string;
  vote: string;
  votes: string;
  pollCloses: string;
  pollOpen: string;
  finalResults: string;
  forwarded: string;
  message: string;
  messages: string;
  seeThread: string;
  /** the ones below have the place of a value in braces */
  online: string;
  member: string;
  members: string;
  serverCreated: string;
  join: string;
  applyToJoin: string;
  verified: string;
  verifiedPartner: string;
  partner: string;
  discoverableServer: string;
  communityServer: string;
  invited: string;
  invalidInvite: string;
  askForInvite: string;
  sizeLeft: string;
  lineLeft: string;
  linesLeft: string;
  expandLines: string;
  expandMoreLines: string;
};

/** The HTML of a colored code, or null to leave it plain. It goes into the page as it is, so it has to be escaped. */
export type Highlight = (code: string, language: string) => string | null;
