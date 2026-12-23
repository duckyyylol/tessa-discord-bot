import "dotenv/config";
import { Env } from "./env";
import { Client, Events, GatewayIntentBits, TextChannel } from "discord.js";
import { Logger } from "./class/Logger";
import EventHandler from "./handler/EventHandler";
import CommandHandler from "./handler/CommandHandler";
import { crossPostFromBluesky, ensureColorPromptContainer, updateColorClaimList } from "./util";
import { isCreate, Jetstream } from "@bsky/jetstream";
import { app } from "@bsky/sdk/lexicons";
import { constants } from "./constants";
import atp from "@atproto/lex";
import { PasswordSession } from "@atproto/lex-password-session";
import { getHowManyClaimedColors } from "./db/colors";
import { writeJsonSync } from "fs-extra";
import { join } from "path";

export const env = process.env as any as Env;
export const logger = new Logger();

export let eventHandler: EventHandler | null = null;
export let commandHandler: CommandHandler | null = null;

const VERBOSE_LOGGERS = env.VERBOSE_LOGGERS === "true";

let client: Client | null = null;

export let bskyClient: atp.Client | null = null;
const jet = new Jetstream(env.JETSTREAM_URL);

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
    bskyClient = new atp.Client(
      await PasswordSession.login({
        service: "https://bsky.social",
        identifier: env.BSKY_DID,
        password: env.BSKY_APP_PW,
      }),
    );

    const loadedEvents = await eventHandler.loadEvents();
    const loadedCommands = await commandHandler.loadCommands();

    logger.log(
      `Loaded ${loadedEvents.length} event${loadedEvents.length === 1 ? "" : "s"}`,
    );
    logger.log(
      `Loaded ${loadedCommands.length} command${loadedCommands.length === 1 ? "" : "s"}`,
    );

    const guilds = await client.guilds.fetch();

    await updateColorClaimList(client);
    await ensureColorPromptContainer(client);

    setInterval(async () => {
      await ensureColorPromptContainer(client);
    },600e3);

    const rivalsNewsChannel = client.guilds.cache
      .get(constants.guild)
      .channels.cache.get(constants.channels.rivals_news) as TextChannel;

    const claims = getHowManyClaimedColors();

    logger.log(`${claims}/${constants.max_claimed_colors} custom color${claims === 1 ? "" : "s"} are claimed`)

    logger.log(
      `[${env.NODE_ENV}] Client Ready: ${client.user.username} (${client.user.id}) [${guilds.size} guild${guilds.size === 1 ? "" : "s"}]`,
    );

    // let i = 0;
    try {
      logger.log("Listening for Jetstream (bluesky) events");
      for await (const event of jet.live({ collections: [app.bsky.feed.post] })) {
        if (isCreate(event)) {
          // i++;
          // if((i % 200) === 0) await crossPostFromBluesky(rivalsNewsChannel, event.did, event.commit.record, event.commit.rkey);
          if (event.did === env.RIVALS_BSKY_DID && !event.commit.record?.reply) {
            await crossPostFromBluesky(rivalsNewsChannel, event.did, event.commit.record, event.commit.rkey);
          }
        }
      }
    } catch(e){}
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
