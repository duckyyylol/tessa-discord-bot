import { Events } from "discord.js";
import { DiscordCommand } from "../class/DiscordCommand";
import { replyWithContent } from "../util";
import { env } from "..";

const event = Events.GuildMemberRemove;

const EmitCommand: DiscordCommand = {
  enabled: env.NODE_ENV === "development",
  name: "emit",
  description: `emit an event (${event})`,
  run: async (client, logger, interaction) => {
   client.emit(event, interaction.guild.members.cache.get(interaction.user.id));
   replyWithContent(interaction, "you did it :)", true);
  }
}

export default EmitCommand;
