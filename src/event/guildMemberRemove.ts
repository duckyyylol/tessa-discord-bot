import { GuildMember } from "discord.js";
import DiscordEvent from "../class/DiscordEvent";
import { updateColorClaim, userCanClaimColors } from "../db/colors";

const MemberLeaveEvent: DiscordEvent = {
  enabled: true,
  name: "guildMemberRemove",
  run: async (client, logger, member: GuildMember) => {
    if(userCanClaimColors(member.id)) {
      updateColorClaim({user_id: member.id, left_server_at: Date.now()});
    }
  }
}

export default MemberLeaveEvent
