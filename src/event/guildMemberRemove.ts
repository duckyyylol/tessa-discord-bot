import { GuildMember } from "discord.js";
import DiscordEvent from "../class/DiscordEvent";
import { updateColorClaim, userCanClaimColors } from "../db/colors";

const MemberLeaveEvent: DiscordEvent = {
  enabled: true,
  name: "guildMemberRemove",
  run: async (client, logger, member: GuildMember) => {
    if(userCanClaimColors(member.id)) {
      logger.log(`User with color claim (${member.user.username} - ${member.id}) left the server.`)
      updateColorClaim({user_id: member.id, left_server_at: Date.now()});
    }
  }
}

export default MemberLeaveEvent
