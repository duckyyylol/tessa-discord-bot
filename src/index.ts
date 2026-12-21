import "dotenv/config";
import { Env } from "./env";
import { Client, Events, GatewayIntentBits } from "discord.js";
import { Logger } from "./class/Logger";
import EventHandler from "./handler/EventHandler";
import CommandHandler from "./handler/CommandHandler";
import { ensureColorPromptContainer } from "./util";


export const env = process.env as any as Env;
export const logger = new Logger();

export let eventHandler: EventHandler | null = null;
export let commandHandler: CommandHandler | null = null;

const VERBOSE_LOGGERS = env.VERBOSE_LOGGERS === "true";

let client: Client | null = null;

try {
  client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildIntegrations,
      GatewayIntentBits.GuildMessages,
    ],
  });

  eventHandler = new EventHandler(client, VERBOSE_LOGGERS);
  commandHandler = new CommandHandler(client, VERBOSE_LOGGERS);
} catch (e) {
  logger.error("Client initialization failed:", e);
}

if (client && eventHandler) {
  client.on(Events.ClientReady, async () => {
    const loadedEvents = await eventHandler.loadEvents();
    const loadedCommands = await commandHandler.loadCommands();

    logger.log(`Loaded ${loadedEvents.length} event${loadedEvents.length === 1 ? "" : "s"}`)
    logger.log(`Loaded ${loadedCommands.length} command${loadedCommands.length === 1 ? "" : "s"}`)

    const guilds = await client.guilds.fetch();

    await ensureColorPromptContainer(client);

    logger.log(
      `[${env.NODE_ENV}] Client Ready: ${client.user.username} (${client.user.id}) [${guilds.size} guild${guilds.size === 1 ? "" : "s"}]`,
    );

  });

  client
    .login(env.TOKEN)
    .then(() => logger.log("Client logging in..."))
    .catch((e) => {
      logger.error("Client login failed:", e);
    });
} else {
  logger.error("Client initialization failed");
}
