import { Client, ClientEvents } from "discord.js";
import { Logger } from "./Logger";

export default interface DiscordEvent {
  enabled: boolean;
  name: keyof ClientEvents;
  run: (client: Client, logger: Logger, ...args: any[]) => (any | Promise<any>);
}
