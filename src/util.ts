import { EmbedContainerBuilder, Components } from "discord-component-builder";
import {
  ActionRowData,
  APIMessageTopLevelComponent,
  AttachmentBuilder,
  ButtonInteraction,
  ChannelSelectMenuInteraction,
  Client,
  Collection,
  ComponentType,
  Interaction,
  InteractionCallbackResponse,
  JSONEncodable,
  MentionableSelectMenuInteraction,
  Message,
  MessageActionRowComponentBuilder,
  MessageActionRowComponentData,
  MessageComponentType,
  MessageFlags,
  ModalSubmitInteraction,
  RepliableInteraction,
  RoleSelectMenuInteraction,
  SendableChannels,
  SeparatorSpacingSize,
  StringSelectMenuInteraction,
  TextChannel,
  ThumbnailSize,
  TopLevelComponentData,
  UserSelectMenuInteraction,
} from "discord.js";
import { constants } from "./constants";
import { app } from "@bsky/sdk/lexicons";
import { bskyClient } from ".";
import { createColorClaim, getColorClaimByUserId, getHowManyClaimedColors } from "./db/colors";

export type CustomId = {
  command?: string;
  subcommandGroup?: string;
  subcommand?: string;
  componentType?: ComponentType;
  action: string;
  interactionId: string;
};

export function getModalFieldValue(
  modal: ModalSubmitInteraction,
  customId: string,
  type: ComponentType,
): string | string[] | number | null {
  let val = (modal.fields as any)?.["_getTypedComponent"](customId, [
    type,
  ])?.value;
  return val === undefined || val === null ? null : val;
}

export function createCustomId(data: CustomId) {
  return `${data.command ? `${data.command}` : ""}.${data.subcommandGroup ? `${data.subcommandGroup}` : ""}.${data.subcommand ? `${data.subcommand}` : ""}.${data.componentType ? `${Object.values(ComponentType)[data.componentType - 1]}` : ""}.${data.action}#${data.interactionId}`;
}

export function generateCustomId(
  interaction: Interaction,
  action: string,
  componentType?: ComponentType,
) {
  let data: CustomId = {
    action,
    interactionId: interaction.id,
  };

  if (componentType) data.componentType = componentType;

  if (interaction.isChatInputCommand()) {
    data.command = interaction.commandName;
    if (interaction.options.getSubcommandGroup(false))
      data.subcommandGroup = interaction.options.getSubcommandGroup(false);
    if (interaction.options.getSubcommand(false))
      data.subcommand = interaction.options.getSubcommand(false);
  }

  return createCustomId(data);
}

export function parseCustomId(id: string, failHard = true) {
  const hashSplit = id.split("#");
  if (hashSplit.length < 2) {
    if (failHard) throw new Error(`Invalid custom ID: ${id}`);
    return null;
  }

  const headerData = hashSplit[0].split(".");
  if (hashSplit.length == 0) {
    if (failHard) throw new Error(`Invalid custom ID: ${id}`);
    return null;
  }

  let data: CustomId = {
    interactionId: hashSplit[1],
    action: headerData[headerData.length - 1],
  };

  if (headerData[0].length > 0) data.command = headerData[0];
  if (headerData[1].length > 0) data.subcommandGroup = headerData[1];
  if (headerData[2].length > 0) data.subcommand = headerData[2];
  if (headerData[3].length > 0)
    data.componentType =
      Object.values(ComponentType).indexOf(headerData[3]) + 1;

  return data;
}

export const buildMessageFlags = (
  ephemeral: boolean = false,
  isComponentsV2: boolean = false,
) => {
  let toReturn = [];

  if (ephemeral) toReturn.push(MessageFlags.Ephemeral);
  if (isComponentsV2) toReturn.push(MessageFlags.IsComponentsV2);

  return toReturn;
};

export const replyWithContent = async (
  interaction: RepliableInteraction,
  content: string,
  ephemeral: boolean = false,
): Promise<InteractionCallbackResponse> => {
  return await interaction.reply({
    flags: buildMessageFlags(ephemeral),
    content,
    withResponse: true,
  });
};

export const replyWithComponents = async (
  interaction: RepliableInteraction,
  components: (
    | APIMessageTopLevelComponent
    | JSONEncodable<APIMessageTopLevelComponent>
    | TopLevelComponentData
    | ActionRowData<
        MessageActionRowComponentData | MessageActionRowComponentBuilder
      >
  )[],
  ephemeral: boolean = false,
): Promise<InteractionCallbackResponse> => {
  return await interaction.reply({
    flags: buildMessageFlags(ephemeral, true),
    components,
    withResponse: true,
  });
};

export const sendComponents = async (
  channel: SendableChannels,
  components: (
    | APIMessageTopLevelComponent
    | JSONEncodable<APIMessageTopLevelComponent>
    | TopLevelComponentData
    | ActionRowData<
        MessageActionRowComponentData | MessageActionRowComponentBuilder
      >
  )[],
): Promise<Message<boolean>> => {
  return await channel.send({
    flags: [MessageFlags.IsComponentsV2],
    components,
  });
};

export const updateReplyWithComponents = async (
  interaction: RepliableInteraction,
  components: (
    | APIMessageTopLevelComponent
    | JSONEncodable<APIMessageTopLevelComponent>
    | TopLevelComponentData
    | ActionRowData<
        MessageActionRowComponentData | MessageActionRowComponentBuilder
      >
  )[],
): Promise<Message<boolean>> => {
  return await interaction.editReply({
    components,
    flags: [MessageFlags.IsComponentsV2],
  });
};

export const updateReplyWithContent = async (
  interaction: RepliableInteraction,
  content: string,
): Promise<Message<boolean>> => {
  return await interaction.editReply({
    content,
  });
};

export type AwaitableMessageComponentInteractions =
  | ButtonInteraction
  | StringSelectMenuInteraction
  | UserSelectMenuInteraction
  | RoleSelectMenuInteraction
  | MentionableSelectMenuInteraction
  | ChannelSelectMenuInteraction;

export const awaitMessageComponents = async <
  T extends AwaitableMessageComponentInteractions,
>(
  message: Message,
  componentType: MessageComponentType,
  time: number = 60e3,
  filter?: (i: T) => boolean,
): Promise<T | null> => {
  let handler: T | null = null;
  handler = await message
    .awaitMessageComponent({ componentType, filter, time })
    .catch(() => (handler = null));

  return handler;
};

export const awaitButtonPress = async <T extends ButtonInteraction>(
  message: Message,
  time: number = 60e3,
  filter?: (i: T) => boolean,
): Promise<T | null> => {
  return await awaitMessageComponents(
    message,
    ComponentType.Button,
    time,
    filter,
  );
};

export const awaitStringSelect = async <T extends StringSelectMenuInteraction>(
  message: Message,
  time: number = 60e3,
  filter?: (i: T) => boolean,
): Promise<T | null> => {
  return await awaitMessageComponents(
    message,
    ComponentType.StringSelect,
    time,
    filter,
  );
};

export const awaitRoleSelect = async <T extends RoleSelectMenuInteraction>(
  message: Message,
  time: number = 60e3,
  filter?: (i: T) => boolean,
): Promise<T | null> => {
  return await awaitMessageComponents(
    message,
    ComponentType.RoleSelect,
    time,
    filter,
  );
};

export const awaitMentionableSelect = async <
  T extends MentionableSelectMenuInteraction,
>(
  message: Message,
  time: number = 60e3,
  filter?: (i: T) => boolean,
): Promise<T | null> => {
  return await awaitMessageComponents(
    message,
    ComponentType.MentionableSelect,
    time,
    filter,
  );
};

export const awaitChannelSelect = async <
  T extends ChannelSelectMenuInteraction,
>(
  message: Message,
  time: number = 60e3,
  filter?: (i: T) => boolean,
): Promise<T | null> => {
  return await awaitMessageComponents(
    message,
    ComponentType.ChannelSelect,
    time,
    filter,
  );
};

export const awaitUserSelect = async <T extends UserSelectMenuInteraction>(
  message: Message,
  time: number = 60e3,
  filter?: (i: T) => boolean,
): Promise<T | null> => {
  return await awaitMessageComponents(
    message,
    ComponentType.UserSelect,
    time,
    filter,
  );
};

export const createButtonCollector = <T extends ButtonInteraction>(
  message: Message,
  time: number = 60e3,
  max?: number,
  filter?: (
    interaction: T,
    collection: Collection<string, ButtonInteraction>,
  ) => boolean,
) => {
  return message.createMessageComponentCollector({
    componentType: ComponentType.Button,
    filter,
    time,
    max,
  });
};

export const ensureColorPromptContainer = async (
  client: Client,
): Promise<void> => {
  const claims = getHowManyClaimedColors();
  const container = new EmbedContainerBuilder();
  container.addTextDisplay(
    `## Choose your name color!\nUse the buttons below to configure your name color!`,
  );
  container.addSeparator();
  container.addActionRow([
    Components.primaryButton({
      label: "Choose Username Color",
      custom_id: createCustomId({
        interactionId: Date.now().toString() + "1",
        action: "color-role-prompt",
      }),
      emoji: { name: "🎨" },
    }),
    Components.secondaryButton({
      label: "View my Color",
      custom_id: createCustomId({
        interactionId: Date.now().toString() + "2",
        action: "color-role-view",
      }),
    }),
    Components.dangerButton({
      label: "Reset my Color",
      custom_id: createCustomId({
        interactionId: Date.now().toString() + "3",
        action: "color-role-reset",
      }),
      emoji: { name: "⚠️" },
    }),
    Components.overflowMenu([
      // Components.overflowMenuGroup([
      //   Components.dangerMenuActionItem("Reset Color", createCustomId({interactionId: Date.now().toString()+"3", action: "color-role-clear" }), "⚠️ This will remove your name color!")
      // ], "Actions"),
      Components.overflowMenuGroup(
        [
          Components.linkMenuActionItem(
            "Bot by ducky",
            "https://ducky.wiki/travel/github",
            "Made with 💖 :)",
            { name: "🦆" },
          ),
          Components.linkMenuActionItem(
            "Source Code",
            "https://github.com/duckyyylol/tessa-discord-bot",
            "... and pain",
            { name: "📂" },
          ),
        ],
        "About this Bot",
      ),
    ]),
  ]);


  // container.addSeparator(SeparatorSpacingSize.Small, false);
  container.addSeparator()
  container.addCollapsible([
    Components.collapsibleItem(`${claims >= constants.max_claimed_colors ? `All` : `${claims.toLocaleString()}/${constants.max_claimed_colors.toLocaleString()}`} colors claimed [click here]`, [
      Components.textDisplay(`> Due to Discord role limits, custom colors ${claims >= constants.max_claimed_colors ? "are" : "will be"} limited to the **first ${constants.max_claimed_colors} claims**${claims < constants.max_claimed_colors ? ", so choose your color now to secure your access!" : "."}`),
      Components.textDisplay(claims >= constants.max_claimed_colors ? `-# 💡 If you believe you should have access to a custom color but you don't, please reach out to Ducky.` : `-# 💡 If you claim a custom color before the ${constants.max_claimed_colors} claim limit is reached, you __**will not lose access**__ once the server's color system changes.`),
    ])
  ])


  const guild = client.guilds.cache.get(constants.guild);
  const channel = guild.channels.cache.get(
    constants.channels.colors,
  ) as TextChannel;
  const messages = await channel.messages.fetch();

  const firstBotMessage = messages.find((m) => m.author.id === client.user.id);

  if (!firstBotMessage || (firstBotMessage && !firstBotMessage.editable)) {
    await sendComponents(channel, [container.buildContainer()]);
  } else
    await firstBotMessage.edit({
      flags: [MessageFlags.IsComponentsV2],
      components: [container.buildContainer()],
    });
};

export const blueskyFeedImageURL = (did: string, uid: string): string => {
  return `https://cdn.bsky.app/img/feed_fullsize/plain/${did}/${uid}`;
};

export const blueskyProfileImageURL = (did: string, uid: string): string => {
  return `https://cdn.bsky.app/img/feed_fullsize/plain/${did}/${uid}`;
};

export const blueskyPostURL = (handle: string, post_rkey: string): string => {
  return `https://bsky.app/profile/${handle}/post/${post_rkey}`;
};

export const blueskyTagURL = (tag: string): string => {
  return `https://bsky.app/hashtag/${tag}`;
};

export const blueskyProfileURL = (handle_or_did: string): string => {
  return `https://bsky.app/profile/${handle_or_did}`;
};

export const crossPostFromBluesky = async (
  channel: TextChannel,
  author_did: string,
  post: app.bsky.feed.post.Main,
  post_rkey: string,
): Promise<void> => {
  let images: { url: string; alt?: string }[] = [];
  if (post?.embed && post.embed?.["images"]) {
    for (const image of post.embed?.["images"]) {
      let r: any = {
        url: blueskyFeedImageURL(
          author_did,
          Object.values(image.image.ref)[0] as string,
        ),
      };
      if (image?.alt) r.alt = image.alt;

      images.push(r);
    }
  }

  const author = bskyClient
    ? await bskyClient.call(app.bsky.actor.getProfile, {
        actor: author_did,
      } as any)
    : null;

  const container = new EmbedContainerBuilder();

  console.log(post.facets);

  let postedTimestamp = Math.floor(new Date(post.createdAt).getTime() / 1000);
  let postedTimestampString = `-# Posted <t:${postedTimestamp}:t> <t:${postedTimestamp}:D> (<t:${postedTimestamp}:R>)`;

  if (author && author?.avatar) {
    container.addThumbnailAccessorySection(
      `## [New Post from ${author?.displayName || `@${author.handle}`}](${blueskyPostURL(author.handle, post_rkey)})\n${postedTimestampString}`,
      new URL(author.avatar),
      ThumbnailSize.Medium,
    );
  } else
    container.addTextDisplay(
      `## New Post ${author ? `from ${author?.displayName || `@${author.handle}`}` : "on Bluesky"}\n${postedTimestampString}`,
    );

  container.addSeparator();

  let text = post.text;

  let facetsToReplace: Map<string, string> = new Map();

  // Replace plaintext links
  for (const facet of (post?.facets || []).filter(
    (f) => f?.features[0].$type === "app.bsky.richtext.facet#link",
  )) {
    const { uri } = facet.features[0] as app.bsky.richtext.facet.Link;
    const stripped = text.slice(facet.index.byteStart, facet.index.byteEnd);

    const url = new URL(uri);

    facetsToReplace.set(stripped, (url.hostname.includes("discord") || stripped.includes("http")) ? url.toString() : `[${stripped}](${url.toString()})`);
  }

  /*
  TODO: DISABLED BECAUSE BLUESKY IS WACK

  // Replace hashtags
  for (const facet of (post?.facets || []).filter(
    (f) => f?.features[0].$type === "app.bsky.richtext.facet#tag",
  )) {
    const { tag } = facet.features[0] as app.bsky.richtext.facet.Tag;
    const stripped = text.slice(facet.index.byteStart, facet.index.byteEnd);

    facetsToReplace.set(stripped, `[${stripped}](${blueskyTagURL(tag)})`);
  }

  // Replace mentions
  for (const facet of (post?.facets || []).filter(
    (f) => f?.features[0].$type === "app.bsky.richtext.facet#mention",
  )) {
    const { did } = facet.features[0] as app.bsky.richtext.facet.Mention;
    const stripped = text.slice(facet.index.byteStart, facet.index.byteEnd);

    facetsToReplace.set(stripped, `[${stripped}](${blueskyProfileURL(did)})`);
  }
  */

  for (const toReplace of facetsToReplace) {
    text = text.replace(toReplace[0], toReplace[1]);
  }

  container.addTextDisplay(text);

  let attachments: AttachmentBuilder[] = [];

  if (images.length > 0) {
    container.addSeparator();

    let mediaItems = [];
    for (const image of images.slice(0, 10)) {
      let data = await fetch(image.url);
      if (!data.ok) continue;
      let res = await data.arrayBuffer();
      let attachment = new AttachmentBuilder(Buffer.from(res)).setName(
        `attachment-${Math.floor(Math.random() * 100)}.png`,
      );
      if (image.alt) attachment.setDescription(image.alt);
      attachments.push(attachment);
      mediaItems.push(
        Components.mediaGalleryItem(
          `attachment://${attachment.name}`,
          false,
          image?.alt,
        ),
      );
    }

    if (mediaItems.length > 0) container.addMediaGallery(mediaItems);
  }

  container.addSeparator();

  let groups = [
    Components.overflowMenuGroup(
      [
        Components.linkMenuActionItem(
          "Bot by ducky",
          "https://ducky.wiki/travel/github",
          "Made with 💖 :)",
          { name: "🦆" },
        ),
        Components.linkMenuActionItem(
          "Source Code",
          "https://github.com/duckyyylol/tessa-discord-bot",
          "... and pain",
          { name: "📂" },
        ),
      ],
      "About this Bot",
    ),
  ];

  if (author)
    groups = [
      Components.overflowMenuGroup([
        Components.linkMenuActionItem(
          "Continue on Bluesky",
          blueskyPostURL(author.handle, post_rkey),
        ),
        Components.linkMenuActionItem(
          "View Author",
          blueskyPostURL(author.handle, post_rkey),
          `@${author.handle}`,
        ),
      ], "This Post"),
      ...groups,
    ];

  let actionRowComponents: any[] = [Components.overflowMenu(groups)];

  if (author) {
    actionRowComponents = [
      Components.linkButton({
        label: "View Post on Bluesky",
        url: blueskyPostURL(author.handle, post_rkey),
      }),
      ...actionRowComponents,
    ];
  }

  container.addActionRow(actionRowComponents);

  try {
    await channel.send({
      flags: [MessageFlags.IsComponentsV2],
      components: [container.buildContainer()],
      files: attachments.length > 0 ? attachments : undefined,
    });
  } catch (e) {
    console.log(e);
  }
};

export const updateColorClaimList = async (client: Client) => {
  const guild = await client.guilds.fetch(constants.guild);
  const roles = await guild.roles.fetch();
  const members = (await guild.members.fetch()).filter(m => roles.some(r => r.name === m.id));

  for(const member of members.values()) {
    if(!getColorClaimByUserId(member.id)) {
      const role = guild.roles.cache.find(r => r.name === member.id);
      if(!role) continue;

      createColorClaim({color: role.colors.primaryColor, role_id: role.id, user_id: member.id});
    }
  }
}
