import { Role } from "discord.js";
import DiscordEvent from "../class/DiscordEvent";
import { getColorClaimByRoleId, updateColorClaim } from "../db/colors";

const RoleUpdateEvent: DiscordEvent = {
  enabled: true,
  name: "roleUpdate",
  run: async (client, logger, old_role: Role, new_role: Role) => {
    if((old_role && new_role) && old_role.colors.primaryColor !== new_role.colors.primaryColor) {
      const claim = getColorClaimByRoleId(old_role.id);
      if(claim) {
        logger.log(new_role.id, old_role.colors.primaryColor, "->", new_role.colors.primaryColor);
        updateColorClaim({...claim, color: new_role.colors.primaryColor});
      }
    }
  }
}

export default RoleUpdateEvent;
