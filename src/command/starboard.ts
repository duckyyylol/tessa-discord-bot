import { APIPartialEmoji, ApplicationCommandOptionType, channelMention, ChannelType, codeBlock, Colors, formatEmoji, GuildEmoji, parseEmoji, PartialEmoji, PermissionFlagsBits, userMention } from "discord.js";
import { DiscordCommand } from "../class/DiscordCommand";
import { addStarboardEmoji, blacklistUser, canAuthorBeStarred, emojiIsStarboardEmoji, getAllStarboardEmojis, removeStarboardEmoji, whitelistUser } from "../db/starboard";
import { replyWithComponents, replyWithContent } from "../util";
import { ensureGuild, updateGuild } from "../db/guilds";
import emojiRegex from "emoji-regex";
import { ContainerFactory } from "../class/ComponentFactory";
import { constants } from "../constants";

const StarboardCommand: DiscordCommand = {
  enabled: true,
  name: "starboard",
  description: "Manage the starboard",
  defaultMemberPermissions: [PermissionFlagsBits.Administrator],
  options: [
    {
      name: "add_emoji",
      description: "Add a valid emoji to send a message to the starboard",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "emoji",
          description: "The emoji to add",
          type: ApplicationCommandOptionType.String,
          required: true
        },
      ]
    },
    {
      name: "remove_emoji",
      description: "Remove an emoji from the list of valid starboard emojis",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "emoji",
          description: "The emoji to remove",
          type: ApplicationCommandOptionType.String,
          autocomplete: true,
          required: true
        },
      ]
    },
    {
      name: "list_emojis",
      description: "View the list of valid starboard emojis",
      type: ApplicationCommandOptionType.Subcommand,
    },
    {
      name: "view_settings",
      description: "View all of the configured starboard settings",
      type: ApplicationCommandOptionType.Subcommand,
    },
    {
      name: "threshold",
      description: "Set the number of emojis required to send a message to the starboard",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "threshold",
          description: "How many reactions to send a message to the starboard",
          type: ApplicationCommandOptionType.Integer,
          required: true
        },
      ]
    },
    {
      name: "blacklist",
      description: "Stop a user's messages from being sent to the starboard",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "user",
          description: "The user to blacklist",
          type: ApplicationCommandOptionType.User,
          required: true
        },
      ]
    },
    {
      name: "whitelist",
      description: "List a blacklist, allowing a user's messages to be sent to the starboard",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "user",
          description: "The user to whitelist",
          type: ApplicationCommandOptionType.User,
          required: true
        },
      ]
    }
  ],
  autocomplete: async (client, logger, interaction) => {
    const focused = interaction.options.getFocused(true);

    if(focused.name === "emoji" && interaction.options.getSubcommand() === "remove_emoji") {
      const allEmojis = getAllStarboardEmojis();

      const query = focused.value.toLowerCase().trim();

      let searched = query !== "" ? allEmojis.filter(e => (e.name.includes(query))).slice(0,10) : allEmojis.slice(0, 10);
      console.log(query, searched);

      if(searched.length <= 0) return await interaction.respond([{name: "There are no valid starboard emojis. Add one with /starboard add_emoji", value: "none"}])

      let result = searched.map(e => ({name: `${e?.id || e.name}${e?.id ? ` (${e.name})` : ""}`, value: e?.id || e.name}));

      await interaction.respond(result);
    }
  },
  run: async (client, logger, interaction) => {
    const subcommand = interaction.options.getSubcommand(true);

    switch(subcommand) {
      case "add_emoji": {
        const emoji = interaction.options.getString("emoji", true);
        let apiEmoji = parseEmoji(emoji);

        if(apiEmoji?.id) {
          try {
            apiEmoji = (await interaction.guild.emojis.fetch(apiEmoji.id)) || null;
          } catch(e){
            apiEmoji = null;
          }
        }

        if(!apiEmoji) return await replyWithContent(interaction, `Could not find an emoji from the query you entered: \`${emoji}\`\n\nIf you're using a custom emoji, make sure it's from this server.`, true);
        if(!apiEmoji?.id && !emojiRegex().test(apiEmoji.name)) return await replyWithContent(interaction, `\`${apiEmoji.name}\` is not a valid emoji.`, true);
        if(emojiIsStarboardEmoji(apiEmoji)) return await replyWithContent(interaction, `\`${apiEmoji.name}\` is already a starboard emoji.`, true);

        let dbEmoji = addStarboardEmoji(apiEmoji);
        let formattedEmoji = apiEmoji?.id ? formatEmoji(apiEmoji) : apiEmoji.name;

        replyWithContent(interaction, `\`${apiEmoji.name}\` (${formattedEmoji}) successfully added to the starboard emoji list.\n-# UID: \`${dbEmoji.uid}\``, true);

        break;
      }

      case "remove_emoji": {
        const emoji = interaction.options.getString("emoji", true);

        let emojiData: APIPartialEmoji = {
          id: null,
          name: null
        }

        if(/[0-9]/gim.test(emoji)) {
          emojiData.id = emoji;
        } else if(emojiRegex().test(emoji.split("")[0])) {
          emojiData.name = emoji;
        } else return await replyWithContent(interaction, `Emoji \`${emoji}\` could not be found.`, true);

        if(!emojiIsStarboardEmoji(emojiData)) return await replyWithContent(interaction, `\`${emoji}\` is not a starboard emoji.`, true);

        removeStarboardEmoji(emojiData);
        let formattedEmoji = emojiData?.id ? formatEmoji(emojiData) : emojiData.name;

        await replyWithContent(interaction, `\`${emoji}\` (${formattedEmoji}) successfully removed from starboard emoji list.`, true);

        break;
      }

      case "list_emojis": {
        const emojis = getAllStarboardEmojis();
        if(emojis.length <= 0) return await replyWithContent(interaction, `There are no emojis on the starboard list.`, true);
        const formattedStr = emojis.map(e => `- ${e?.id ? formatEmoji({...e, id: e.id}) : e.name}`);
        await replyWithComponents(interaction, [new ContainerFactory().setAccentColor(Colors.Gold).addTextDisplay(`## Valid Starboard Emojis\n${formattedStr.join("\n")}\n### Copy-Paste List\n${codeBlock(formattedStr.join(" ").replaceAll("- ", ""))}`).build()], true);

        break;
      }

      case "view_settings": {
        const dbGuild = ensureGuild(interaction.guildId);
        const emojis = getAllStarboardEmojis();
        const formattedStr = emojis.map(e => `- ${e?.id ? formatEmoji({...e, id: e.id}) : e.name}`);

        const container = new ContainerFactory().setAccentColor(Colors.Gold);
        container.addTextDisplay(`## Starboard Settings\n**Required Reactions:** ${dbGuild.starboard_threshold.toLocaleString()}\n### **Emojis**:\n${formattedStr.join("\n")}\n### **Excluded Channels:**\n${(await Promise.all(constants.channels.starboard_excluded.map(async id => {
          const channel = interaction.guild.channels.cache.get(id);
          const isCategory = channel.type === ChannelType.GuildCategory;
          return `- ${isCategory ? channel.name : channelMention(id)}${isCategory ? ` (category - ${channel.children.cache.size} channel${channel.children.cache.size === 1 ? '' : 's'})` : ""}`
        }))).join("\n")}`)

        await replyWithComponents(interaction, [container.build()], true);

        break;
      }

      case "threshold": {
        const threshold = interaction.options.getInteger("threshold", true);
        const oldDbGuild = ensureGuild(interaction.guildId);

        const dbGuild = updateGuild(interaction.guildId, {starboard_threshold: threshold});

        await replyWithContent(interaction, `Successfully updated the starboard threshold to **${dbGuild.starboard_threshold.toLocaleString()}** (from \`${(oldDbGuild?.starboard_threshold || 0).toLocaleString()}\`)`, true);
        break;
      }

      case "blacklist": {
        const user = interaction.options.getUser("user", true);

        if(!canAuthorBeStarred(user.id)) return await replyWithContent(interaction, `${userMention(user.id)} is already blacklisted.`, true);

        blacklistUser(user.id);

        await replyWithContent(interaction, `${userMention(user.id)} (${user.id}) successfully blacklisted from starboard.`, true);

        break;
      }

      case "whitelist": {
        const user = interaction.options.getUser("user", true);

        if(canAuthorBeStarred(user.id)) return await replyWithContent(interaction, `${userMention(user.id)} is not blacklisted.`, true);

        whitelistUser(user.id);

        await replyWithContent(interaction, `${userMention(user.id)}'s (${user.id}) starboard blacklist successfully lifted.`, true);

        break;
      }
    }
  }
}

export default StarboardCommand;
