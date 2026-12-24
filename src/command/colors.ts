import { ApplicationCommandOptionType, Colors, PermissionFlagsBits, roleMention, userMention } from "discord.js";
import { DiscordCommand } from "../class/DiscordCommand";
import { getColorClaimByUserId, userCanClaimColors, whitelistColorClaimer } from "../db/colors";
import { replyWithComponents, replyWithContent } from "../util";
import { ContainerFactory } from "../class/ComponentFactory";

const ColorsCommand: DiscordCommand = {
  enabled: true,
  name: "colors",
  description: "Manage the custom colors system",
  defaultMemberPermissions: [PermissionFlagsBits.Administrator],
  options: [
    {
      name: "view",
      description: "View a user's custom color",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "user",
          description: "The user to view the color of",
          type: ApplicationCommandOptionType.User,
          required: false
        }
      ]
    },

    {
      name: "whitelist",
      description: "Allow a user to use the custom color system",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "user",
          description: "The user to whitelist",
          type: ApplicationCommandOptionType.User,
          required: true
        }
      ]
    }
  ],
  run: async (client, logger, interaction) => {
    const subcommand = interaction.options.getSubcommand(true);

    switch(subcommand) {
      case "view": {
        const user = interaction.options.getUser("user", false) || interaction.user;
        const claim = getColorClaimByUserId(user.id);

        if(!claim) return await replyWithContent(interaction, `${userMention(user.id)} does not have a custom color`, true);

        const container = new ContainerFactory().setAccentColor(claim.color);
        container.addTextDisplay(`${userMention(user.id)} (@${user.username})'s custom color is \`${claim.color === 0 ? "default" : `#${claim.color.toString(16)}`}\` [${roleMention(claim.role_id)}]`)

        await replyWithComponents(interaction, [container.build()], true);

        break;
      }

      case "whitelist": {
        const user = interaction.options.getUser("user", true);

        if(userCanClaimColors(user.id)) return await replyWithContent(interaction, `${userMention(user.id)} already has access to custom colors`, true);

        whitelistColorClaimer(user.id);

        const container = new ContainerFactory().setAccentColor(Colors.Green);
        container.addTextDisplay(`Whitelisted ${userMention(user.id)} (@${user.username})`)

        await replyWithComponents(interaction, [container.build()], true);

        break;
      }
    }
  }
}

export default ColorsCommand;
