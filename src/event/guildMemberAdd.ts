import { channelMention, Events, GuildMember, SeparatorSpacingSize, TextChannel, userMention } from "discord.js";
import DiscordEvent from "../class/DiscordEvent";
import { createCustomId, sendComponents } from "../util";
import { Components, EmbedContainerBuilder } from "discord-component-builder";
import { constants } from "../constants";
import { getColorClaimByUserId, updateColorClaim } from "../db/colors";

const NewMemberEvent: DiscordEvent = {
  enabled: true,
  name: Events.GuildMemberAdd,
  run: async (client, logger, member: GuildMember) => {
    const channel = member.guild.channels.cache.get(constants.channels.welcome) as TextChannel;

    const container = new EmbedContainerBuilder();
    container.addThumbnailAccessorySection(`## Welcome, ${userMention(member.id)}!\nTake a moment to check out the server!\n### 🖌️ What's your favorite color?`, new URL(member.displayAvatarURL()));
    container.addSeparator(SeparatorSpacingSize.Small, false);
    container.addActionRow([
      Components.primaryButton({label: "Choose Username Color", custom_id: createCustomId({interactionId: Date.now().toString()+"1", action: "color-role-prompt", command: member.id }), emoji: {name: "🎨"}}),
      Components.overflowMenu([
        Components.overflowMenuGroup([
          Components.linkMenuActionItem("Start Chatting", `https://discord.com/channels/${constants.guild}/${constants.channels.general}`, "Head to the general chat and meet the community!", {name: "💬"}),
          Components.linkMenuActionItem("Share Clips", `https://discord.com/channels/${constants.guild}/${constants.channels.clips}`, "Come to share a clip? Head to the clips channel!", {name: "🎞️"}),
        ], "Get Started"),
        Components.overflowMenuGroup([
          Components.linkMenuActionItem("Bot by ducky", "https://ducky.wiki/travel/github", "Made with 💖 :)", {name: "🦆"}),
          Components.linkMenuActionItem("Source Code", "https://github.com/duckyyylol/tessa-discord-bot", "... and pain", {name: "📂"})
        ], "About this Bot")
      ])
    ]);

    container.addSeparator(SeparatorSpacingSize.Small, false).addTextDisplay(`-# 💡 *You can choose a username color any time from ${channelMention(constants.channels.colors)}!*`)

    const claim = getColorClaimByUserId(member.id)

    if(!claim) await sendComponents(channel, [container.buildContainer()]);
    if(!member.roles.cache.has(constants.roles.member)) await member.roles.add(constants.roles.member);

    if(claim) {
      updateColorClaim({user_id: member.id, left_server_at: null});
    }
  }
}

export default NewMemberEvent;
