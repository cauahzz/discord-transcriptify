import type { Message } from 'discord.js';

// Discord starts a new group once the first message of the last one is this old
const GROUP_WINDOW_MS = 7 * 60 * 1000;

/**
 * The messages that are drawn as a continuation of the one above: no avatar,
 * name or timestamp of their own. Only the messages of one sequence compare
 * with each other, so a thread is a call of its own.
 */
export function findContinuations(messages: Message[]): Set<Message> {
  const continuations = new Set<Message>();
  let first: Message | undefined;
  messages.forEach((message, i) => {
    if (first && canFollow(message, messages[i - 1]) && isWithinWindow(message, first)) continuations.add(message);
    else first = message;
  });
  return continuations;
}

const isWithinWindow = (message: Message, first: Message) =>
  Math.abs(message.createdTimestamp - first.createdTimestamp) < GROUP_WINDOW_MS;

function canFollow(message: Message, previous: Message): boolean {
  if (message.system || previous.system) return false;
  if (message.author.id !== previous.author.id) return false;
  // the line to a thread's card starts at the avatar, so the message has to have one
  if (message.hasThread) return false;
  // a reply, a forward and a slash command response all carry a header line of their own
  if (message.reference || message.interaction || message.interactionMetadata) return false;
  // one webhook posts under any number of names and avatars, and each of those is a sender of its own
  if (message.webhookId || previous.webhookId) {
    if (message.author.username !== previous.author.username || message.author.avatar !== previous.author.avatar) {
      return false;
    }
  }

  return true;
}
