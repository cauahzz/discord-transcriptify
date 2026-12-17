import { InteractionType, type Message, type User } from 'discord.js';

export interface CommandInvocation {
  user: User;
  /** what the header prints after "used" */
  command: string;
}

/**
 * Who ran the command a message answers, and which. Discord is replacing
 * `interaction` with `interactionMetadata`, whose documented fields carry no
 * command name, so a message with only the metadata says "a command". A
 * component response is a reply, which already shows what it answers.
 */
export function commandInvocation(message: Message): CommandInvocation | null {
  if (message.interaction) {
    return { user: message.interaction.user, command: `/${message.interaction.commandName}` };
  }

  const metadata = message.interactionMetadata;
  if (metadata?.type === InteractionType.ApplicationCommand && !message.reference) {
    return { user: metadata.user, command: 'a command' };
  }

  return null;
}
