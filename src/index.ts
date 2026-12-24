import "dotenv/config";
import { Env } from "./env";
import { ButtonStyle, Client, Colors, Events, GatewayIntentBits, MessageFlags, TextChannel, userMention } from "discord.js";
import { Logger } from "./class/Logger";
import EventHandler from "./handler/EventHandler";
import CommandHandler from "./handler/CommandHandler";
import { crossPostFromBluesky, ensureColorPromptContainer, sendComponents, updateColorClaimList } from "./util";
import { isCreate, Jetstream } from "@bsky/jetstream";
import { app } from "@bsky/sdk/lexicons";
import { constants } from "./constants";
import atp from "@atproto/lex";
import { PasswordSession } from "@atproto/lex-password-session";
import { deleteColorClaim, getAllClaimedColors, getHowManyClaimedColors, removeColorWhitelist } from "./db/colors";
import { writeJsonSync } from "fs-extra";
import { join } from "path";
import { ensureGuild } from "./db/guilds";
import { ContainerFactory } from "./class/ComponentFactory";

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

    for (const guild of guilds.values()) {
      ensureGuild(guild.id)
    }

    let guild = client.guilds.cache.get(constants.guild);

    const bumpInterval = 300e3;

    setInterval(async () => {
      const dbGuild = ensureGuild(constants.guild);
      const nextBump = Date.now() + bumpInterval;
      const container = new ContainerFactory().setAccentColor(Colors.Yellow);
      container.addTextDisplay(`-# ${userMention("1223400877059215365")}\n## Tessa Come Home\nThis message will be repeated <t:${Math.floor(nextBump / 1000)}:R> unless you click the green button below`);
      container.addSeparator();
      container.addButtonAccessorySection(`### Click here to stop these messages`, ButtonStyle.Success, "Stop the Spam", {interactionId: `come-home-${Date.now()}`, action: "come-home-confirmed"});

      const bumpChannel = guild.channels.cache.get(constants.channels.bump) as TextChannel;

      try {
        if(!dbGuild?.responded) await bumpChannel.send({flags: [MessageFlags.IsComponentsV2], components: [container.build()], allowedMentions: {users: ["1223400877059215365"]}});
      } catch(e){}
    }, bumpInterval);

    const claimExpireThreshold = env.NODE_ENV === "development" ? 30e3 : (60*1000)*60*24*30; // 30 days (30sec dev)

    setInterval(async () => {
      guild = await client.guilds.fetch(constants.guild);
      const expiredClaimers = getAllClaimedColors().filter(c => c?.left_server_at !== null && (Date.now() - c.left_server_at) >= claimExpireThreshold);

      logger.log(`Color claims expiring:`, expiredClaimers.length)

      for(const claim of expiredClaimers) {
        try {
          logger.log(`Expiring claim`, claim)
          const role = await guild.roles.fetch(claim.role_id);
          const member = await guild.members.fetch(claim.user_id);

          deleteColorClaim(member.id);
          removeColorWhitelist(member.id);
          if(member.roles.cache.has(role.id)) await member.roles.remove(role.id);
          await role.delete(`User left the server and their color claim expired.`);

        } catch(e){
          logger.error(`Failed to expire color claim`, claim);
        }
      }

      if(expiredClaimers.length > 0) await ensureColorPromptContainer(client);
    }, claimExpireThreshold/30) // 1 day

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
