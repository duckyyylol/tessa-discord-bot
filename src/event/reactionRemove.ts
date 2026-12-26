import { codeBlock, Events, GuildBasedChannel, MessageReaction, MessageReactionAddEventDetails, User } from "discord.js";
import DiscordEvent from "../class/DiscordEvent";
import { canAuthorBeStarred, deleteStarboardEntry, deleteVoter, emojiIsStarboardEmoji, ensureStarboardEntry, getStarboardEntry, updateStarboardEntry } from "../db/starboard";
import { constants } from "../constants";

const ReactionRemoveEvent: DiscordEvent = {
  enabled: true,
  name: Events.MessageReactionRemove,
  run: async (client, logger, reaction: MessageReaction, user: User) => {
    if(constants.channels.starboard_excluded.includes((reaction.message.channel as GuildBasedChannel)?.parent.id) || constants.channels.starboard_excluded.includes((reaction.message.channel.id))) return;
    const message = await reaction.message.channel.messages.fetch(reaction.message.id);
    if(user.bot || message?.author?.bot) return;

    if(!emojiIsStarboardEmoji(reaction.emoji) || message.partial) return;
    if(user.id === message.author.id) return;
    if(!canAuthorBeStarred(message.author.id)) return;

    const existing = getStarboardEntry(message.id);

    if (!existing || existing?.crossposted) return;

    if(message.reactions.cache.some(async r => r.emoji.name !== reaction.emoji.name && (await r.users.fetch()).has(user.id))) return;

    let entry = ensureStarboardEntry(message.id, message.channelId, message.author.id);
    if(entry.crossposted) return;

    entry = updateStarboardEntry(message.id, message.channelId, message.author.id, {reactions: (entry?.reactions || 0) - 1});

    deleteVoter(user.id, message.id);

    if(message.reactions.cache.size <= 0) deleteStarboardEntry(message.id);
  }
}

export default ReactionRemoveEvent;
