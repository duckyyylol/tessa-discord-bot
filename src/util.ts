import { EmbedContainerBuilder, Components } from "discord-component-builder";
import {
  ActionRowData,
  APIMessageTopLevelComponent,
  BitFieldResolvable,
  ButtonInteraction,
  Channel,
  ChannelSelectMenuInteraction,
  Client,
  Collection,
  ComponentType,
  Interaction,
  InteractionCallbackResponse,
  JSONEncodable,
  MappedInteractionTypes,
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
  SendableChannelTypes,
  StringSelectMenuInteraction,
  TextBasedChannel,
  TextChannel,
  TopLevelComponentData,
  userMention,
  UserSelectMenuInteraction,
} from "discord.js";
import { constants } from "./constants";

export type CustomId = {
    command?: string;
    subcommandGroup?: string;
    subcommand?: string;
    componentType?: ComponentType;
    action: string;
    interactionId: string;
}

export function getModalFieldValue(modal: ModalSubmitInteraction, customId: string, type: ComponentType): string | string[] | number | null {
  let val = (modal.fields as any)?.["_getTypedComponent"](customId, [type])?.value;
  return (val === undefined || val === null) ? null : val;
}

export function createCustomId(data: CustomId) {
    return `${data.command ? `${data.command}` : ""}.${data.subcommandGroup ? `${data.subcommandGroup}` : ""}.${data.subcommand ? `${data.subcommand}` : ""}.${data.componentType ? `${Object.values(ComponentType)[data.componentType - 1]}` : ""}.${data.action}#${data.interactionId}`
}

export function generateCustomId(interaction: Interaction, action: string, componentType?: ComponentType) {
    let data: CustomId = {
        action,
        interactionId: interaction.id
    }

    if (componentType) data.componentType = componentType

    if (interaction.isChatInputCommand()) {
        data.command = interaction.commandName
        if (interaction.options.getSubcommandGroup(false)) data.subcommandGroup = interaction.options.getSubcommandGroup(false)
        if (interaction.options.getSubcommand(false)) data.subcommand = interaction.options.getSubcommand(false)
    }

    return createCustomId(data)
}

export function parseCustomId(id: string, failHard = true) {
    const hashSplit = id.split("#")
    if (hashSplit.length < 2) {
        if (failHard) throw new Error(`Invalid custom ID: ${id}`)
        return null;
    }

    const headerData = hashSplit[0].split(".")
    if (hashSplit.length == 0) {
        if (failHard) throw new Error(`Invalid custom ID: ${id}`)
        return null;
    }

    let data: CustomId = {
        interactionId: hashSplit[1],
        action: headerData[headerData.length - 1]
    }

    if (headerData[0].length > 0) data.command = headerData[0]
    if (headerData[1].length > 0) data.subcommandGroup = headerData[1]
    if (headerData[2].length > 0) data.subcommand = headerData[2]
    if (headerData[3].length > 0) data.componentType = Object.values(ComponentType).indexOf(headerData[3]) + 1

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
  )[]
): Promise<Message<boolean>> => {
  return await interaction.editReply({
    components,
    flags: [MessageFlags.IsComponentsV2]
  });
};

export const updateReplyWithContent = async (
  interaction: RepliableInteraction,
  content: string
): Promise<Message<boolean>> => {
  return await interaction.editReply({
    content,
  });
};

export type AwaitableMessageComponentInteractions = ButtonInteraction | StringSelectMenuInteraction | UserSelectMenuInteraction | RoleSelectMenuInteraction | MentionableSelectMenuInteraction | ChannelSelectMenuInteraction;

export const awaitMessageComponents = async <T extends AwaitableMessageComponentInteractions>(message: Message, componentType: MessageComponentType, time: number = 60e3, filter?: (i: T) => boolean): Promise<T | null> => {
  let handler: T | null = null;
  handler = await message.awaitMessageComponent({ componentType, filter, time }).catch(() => handler = null);

  return handler;
}

export const awaitButtonPress = async <T extends ButtonInteraction>(message: Message, time: number = 60e3, filter?: (i: T) => boolean): Promise<T | null> => {
  return await awaitMessageComponents(message, ComponentType.Button, time, filter);
}

export const awaitStringSelect = async <T extends StringSelectMenuInteraction>(message: Message, time: number = 60e3, filter?: (i: T) => boolean): Promise<T | null> => {
  return await awaitMessageComponents(message, ComponentType.StringSelect, time, filter);
}

export const awaitRoleSelect = async <T extends RoleSelectMenuInteraction>(message: Message, time: number = 60e3, filter?: (i: T) => boolean): Promise<T | null> => {
  return await awaitMessageComponents(message, ComponentType.RoleSelect, time, filter);
}

export const awaitMentionableSelect = async <T extends MentionableSelectMenuInteraction>(message: Message, time: number = 60e3, filter?: (i: T) => boolean): Promise<T | null> => {
  return await awaitMessageComponents(message, ComponentType.MentionableSelect, time, filter);
}

export const awaitChannelSelect = async <T extends ChannelSelectMenuInteraction>(message: Message, time: number = 60e3, filter?: (i: T) => boolean): Promise<T | null> => {
  return await awaitMessageComponents(message, ComponentType.ChannelSelect, time, filter);
}

export const awaitUserSelect = async <T extends UserSelectMenuInteraction>(message: Message, time: number = 60e3, filter?: (i: T) => boolean): Promise<T | null> => {
  return await awaitMessageComponents(message, ComponentType.UserSelect, time, filter);
}

export const createButtonCollector = <T extends ButtonInteraction>(message: Message, time: number = 60e3, max?: number, filter?: (interaction: T, collection: Collection<string, ButtonInteraction>) => boolean) => {
  return message.createMessageComponentCollector({ componentType: ComponentType.Button, filter, time, max });
}

export const ensureColorPromptContainer = async (client: Client): Promise<void> => {
  const container = new EmbedContainerBuilder();
  container.addTextDisplay(`## Choose your name color!\nUse the buttons below to configure your name color!`)
  container.addSeparator();
  container.addActionRow([
    Components.primaryButton({label: "Choose Username Color", custom_id: createCustomId({interactionId: Date.now().toString()+"1", action: "color-role-prompt" }), emoji: {name: "🎨"}}),
    Components.secondaryButton({label: "View my Color", custom_id: createCustomId({interactionId: Date.now().toString()+"2", action: "color-role-view" })}),
    Components.dangerButton({label: "Reset my Color", custom_id: createCustomId({interactionId: Date.now().toString()+"3", action: "color-role-reset" }), emoji: {name: "⚠️"}}),
    Components.overflowMenu([
      // Components.overflowMenuGroup([
      //   Components.dangerMenuActionItem("Reset Color", createCustomId({interactionId: Date.now().toString()+"3", action: "color-role-clear" }), "⚠️ This will remove your name color!")
      // ], "Actions"),
      Components.overflowMenuGroup([
        Components.linkMenuActionItem("Bot by ducky", "https://ducky.wiki/travel/github", "Made with 💖 :)", {name: "🦆"}),
        Components.linkMenuActionItem("Source Code", "https://github.com/duckyyylol/tessa-discord-bot", "... and pain", {name: "📂"})
      ], "About this Bot")
    ])
  ]);

  const guild = client.guilds.cache.get(constants.guild);
  const channel = guild.channels.cache.get(constants.channels.colors) as TextChannel;
  const messages = await channel.messages.fetch();

  const firstBotMessage = messages.find(m => m.author.id === client.user.id)

  if(!firstBotMessage || (firstBotMessage && !firstBotMessage.editable)) {
    await sendComponents(channel, [container.buildContainer()]);
  } else await firstBotMessage.edit({flags: [MessageFlags.IsComponentsV2], components: [container.buildContainer()]})
}
