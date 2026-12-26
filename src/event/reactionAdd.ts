import { channelMention, codeBlock, Colors, Events, formatEmoji, GuildBasedChannel, MessageFlags, MessageReaction, MessageReactionAddEventDetails, User } from "discord.js";
import DiscordEvent from "../class/DiscordEvent";
import { canAuthorBeStarred, emojiIsStarboardEmoji, ensureStarboardEntry, ensureVoter, getStarboardEntry, updateStarboardEntry, userHasStarred } from "../db/starboard";
import { ensureGuild } from "../db/guilds";
import { env } from "..";
import { ContainerFactory } from "../class/ComponentFactory";
import { constants } from "../constants";

const ReactionAddEvent: DiscordEvent = {
  enabled: true,
  name: Events.MessageReactionAdd,
  run: async (client, logger, reaction: MessageReaction, user: User, details: MessageReactionAddEventDetails) => {
    const dbGuild = ensureGuild(reaction.message.guildId);
    if(constants.channels.starboard_excluded.includes((reaction.message.channel as GuildBasedChannel)?.parent.id) || constants.channels.starboard_excluded.includes((reaction.message.channel.id))) return;
    const message = await reaction.message.channel.messages.fetch(reaction.message.id);
    if(message && message?.partial) return;
    if(user.bot || message?.author?.bot) return;
    if(!emojiIsStarboardEmoji(reaction.emoji)) return;
    if(env.NODE_ENV !== "development" && user.id === message.author.id) {
      await reaction.remove();
      return;
    }

    if(!canAuthorBeStarred(message.author.id)) return;
    if (getStarboardEntry(message.id)?.crossposted) return;
    if(userHasStarred(user.id, message.id)) return;

    let entry = ensureStarboardEntry(message.id, message.channelId, message.author.id);
    entry = updateStarboardEntry(message.id, message.channelId, message.author.id, {reactions: (entry?.reactions || 0) + 1});

    ensureVoter(user.id, message.id);

    if(entry.reactions >= dbGuild.starboard_threshold) {
      updateStarboardEntry(entry.id, entry.channel_id, entry.author_id, {crosspost_ready_at: Date.now()});
      await message.react("🌟");
      const container = new ContainerFactory().setAccentColor(Colors.Gold);
      container.addTextDisplay(`### ${reaction.emoji?.id ? formatEmoji(reaction.emoji) : reaction.emoji.name} Your message reached ${dbGuild?.starboard_threshold || 5} reaction${(dbGuild?.starboard_threshold || 0) === 1 ? "" : "s"}!\n-# It will be sent to the ${channelMention(constants.channels.starboard)} shortly!`);

      message.reply({flags: [MessageFlags.IsComponentsV2], components: [container.build()]}).then(m => {
        setTimeout(async () => {
          if(m.deletable) await m.delete()
        },5e3);
      })
    }
  }
}

export default ReactionAddEvent;
