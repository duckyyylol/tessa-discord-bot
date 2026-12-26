import {
  ActionRowBuilder,
  BaseSelectMenuBuilder,
  ButtonBuilder,
  ChannelSelectMenuBuilder,
  CollapsibleBuilder,
  CollapsibleItemBuilder,
  ContainerBuilder,
  FileBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MentionableSelectMenuBuilder,
  MenuActionItemBuilder,
  OverflowMenuBuilder,
  OverflowMenuGroupBuilder,
  RoleSelectMenuBuilder,
  SectionBuilder,
  SelectMenuBuilder,
  SeparatorBuilder,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  UserSelectMenuBuilder,
} from "@discordjs/builders";
import {
  APIMediaGalleryItem,
  APIMessageComponentEmoji,
  APIRoleSelectComponent,
  APISelectMenuDefaultValue,
  APISelectMenuOption,
  Attachment,
  ButtonStyle,
  ChannelType,
  MediaGalleryItem,
  MediaGalleryItemData,
  MenuActionItemStyle,
  SeparatorSpacingSize,
  Snowflake,
  ThumbnailSize,
  UnfurledMediaItem,
} from "discord.js";
import { createCustomId, CustomId } from "../util";

export type ContainerChildComponents =
  | ActionRowBuilder<any>
  | TextDisplayBuilder
  | SectionBuilder
  | MediaGalleryBuilder
  | SeparatorBuilder
  | FileBuilder
  | CollapsibleBuilder;
export type SectionChildComponents = TextDisplayBuilder;
export type ActionRowChildComponents =
  | ButtonBuilder
  | StringSelectMenuBuilder
  | UserSelectMenuBuilder
  | RoleSelectMenuBuilder
  | ChannelSelectMenuBuilder
  | MentionableSelectMenuBuilder
  | SelectMenuBuilder
  | OverflowMenuBuilder;
export type SectionAccessoryComponents =
  ButtonBuilder | ThumbnailBuilder | OverflowMenuBuilder;
export type CollapsibleItemChildComponents =
  | ActionRowBuilder<any>
  | SectionBuilder
  | TextDisplayBuilder
  | MediaGalleryBuilder
  | FileBuilder
  | SeparatorBuilder;

export type AnyChildComponent =
  ContainerChildComponents | SectionChildComponents;

export class ComponentFactory {
  static actionRow(items: ActionRowChildComponents[]): ActionRowBuilder<any> {
    const component = new ActionRowBuilder();
    component.addComponents(...items);
    return component;
  }

  static button(
    style: ButtonStyle,
    button_label: string,
    button_url?: string,
    button_emoji?: APIMessageComponentEmoji,
    custom_id?: CustomId,
    disabled: boolean = false,
    use_existing_button?: ButtonBuilder,
  ): ButtonBuilder {
    let button: ButtonBuilder = use_existing_button
      ? use_existing_button
      : new ButtonBuilder().setLabel(button_label);
    if (style === ButtonStyle.Link) {
      try {
        new URL(button_url);
        button.setStyle(style);
        button.setURL(button_url);

        return button;
      } catch (_a) {
        throw new Error("BAD URL - BUTTON BUILDER");
      }
    } else {
      if (button_emoji) button.setEmoji(button_emoji);
      if (custom_id) {
        button.setCustomId(createCustomId(custom_id));
      } else {
        button.setCustomId(
          createCustomId({
            action: "accessory-button",
            interactionId: Date.now().toString(),
          }),
        );
      }
      button.setStyle(style);
      button.setDisabled(disabled);

      return button;
    }
  }

  static linkButton(
    label: string,
    url: string,
    emoji?: APIMessageComponentEmoji,
    disabled: boolean = false,
  ): ButtonBuilder {
    return this.button(ButtonStyle.Link, label, url, emoji, null, disabled);
  }

  static dangerButton(
    label: string,
    customId: CustomId,
    emoji?: APIMessageComponentEmoji,
    disabled: boolean = false,
  ): ButtonBuilder {
    return this.button(
      ButtonStyle.Danger,
      label,
      null,
      emoji,
      customId,
      disabled,
    );
  }

  static successButton(
    label: string,
    customId: CustomId,
    emoji?: APIMessageComponentEmoji,
    disabled: boolean = false,
  ): ButtonBuilder {
    return this.button(
      ButtonStyle.Success,
      label,
      null,
      emoji,
      customId,
      disabled,
    );
  }

  static primaryButton(
    label: string,
    customId: CustomId,
    emoji?: APIMessageComponentEmoji,
    disabled: boolean = false,
  ): ButtonBuilder {
    return this.button(
      ButtonStyle.Primary,
      label,
      null,
      emoji,
      customId,
      disabled,
    );
  }

  static secondaryButton(
    label: string,
    customId: CustomId,
    emoji?: APIMessageComponentEmoji,
    disabled: boolean = false,
  ): ButtonBuilder {
    return this.button(
      ButtonStyle.Secondary,
      label,
      null,
      emoji,
      customId,
      disabled,
    );
  }

  static premiumButton(
    skuId: Snowflake | string,
    disabled: boolean = false,
  ): ButtonBuilder {
    const button = new ButtonBuilder();
    button.setSKUId(skuId);
    button.setDisabled(disabled);

    return button;
  }

  static linkMenuActionItem(
    label: string,
    url: string,
    description?: string | null,
    emoji?: APIMessageComponentEmoji | null,
  ): MenuActionItemBuilder {
    return new MenuActionItemBuilder({
      label,
      url,
      description,
      emoji,
      style: MenuActionItemStyle.Link,
    });
  }

  static defaultMenuActionItem(
    label: string,
    custom_id: CustomId,
    description?: string | null,
    emoji?: APIMessageComponentEmoji | null,
  ): MenuActionItemBuilder {
    return new MenuActionItemBuilder({
      label,
      custom_id: createCustomId(custom_id),
      description,
      emoji,
      style: MenuActionItemStyle.Default,
    });
  }

  static dangerMenuActionItem(
    label: string,
    custom_id: CustomId,
    description?: string | null,
    emoji?: APIMessageComponentEmoji | null,
  ): MenuActionItemBuilder {
    return new MenuActionItemBuilder({
      label,
      custom_id: createCustomId(custom_id),
      description,
      emoji,
      style: MenuActionItemStyle.Danger,
    });
  }

  static overflowMenuGroup(
    items: MenuActionItemBuilder[],
    label?: string | null,
  ): OverflowMenuGroupBuilder {
    return new OverflowMenuGroupBuilder({
      label,
      components: items.map((b) => b.toJSON()),
    });
  }

  static overflowMenu(groups: OverflowMenuGroupBuilder[]): OverflowMenuBuilder {
    return new OverflowMenuBuilder({ groups: groups.map((b) => b.toJSON()) });
  }

  static collapsibleItem(
    label: string,
    components: CollapsibleItemChildComponents[],
    description?: string,
    expanded: boolean = false,
  ): CollapsibleItemBuilder {
    return new CollapsibleItemBuilder({ label, description, expanded, components: components.map(b => b.toJSON()) });
  }

  static collapsible(items: CollapsibleItemBuilder[]): CollapsibleBuilder {
    return new CollapsibleBuilder({ items: items.map((b) => b.toJSON()) });
  }

  static selectMenu(
    type: "String" | "Mentionable" | "Role" | "Channel",
    custom_id: CustomId,
    placeholder_text: string,
    disabled: boolean = false,
    min: number = 0,
    max: number = 1,
    options?: APISelectMenuOption[],
  ): BaseSelectMenuBuilder<any> {
    let select: BaseSelectMenuBuilder<any>;
    switch (type) {
      case "String": {
        select = new StringSelectMenuBuilder();
        (select as StringSelectMenuBuilder)
          .setCustomId(createCustomId(custom_id))
          .setPlaceholder(placeholder_text)
          .setMaxValues(max)
          .setMinValues(min)
          .addOptions(...options)
          .setDisabled(disabled);
        return select as StringSelectMenuBuilder;
      }
      case "Channel": {
        select = new ChannelSelectMenuBuilder();
        select
          .setCustomId(createCustomId(custom_id))
          .setPlaceholder(placeholder_text)
          .setMaxValues(max)
          .setMinValues(min)
          .setDisabled(disabled);
        return select as ChannelSelectMenuBuilder;
      }
      case "Role": {
        select = new RoleSelectMenuBuilder();
        select
          .setCustomId(createCustomId(custom_id))
          .setPlaceholder(placeholder_text)
          .setMaxValues(max)
          .setMinValues(min)
          .setDisabled(disabled);
        return select as RoleSelectMenuBuilder;
      }
      case "Mentionable": {
        select = new MentionableSelectMenuBuilder();
        select
          .setCustomId(createCustomId(custom_id))
          .setPlaceholder(placeholder_text)
          .setMaxValues(max)
          .setMinValues(min)
          .setDisabled(disabled);
        return select as MentionableSelectMenuBuilder;
      }

      default: {
        select = null;
      }
    }

    if (select == null) throw new Error("Oh boy, what did you do this time?");
  }

  static textDisplay(content: string): TextDisplayBuilder {
    const text = new TextDisplayBuilder();
    text.setContent(content);

    return text;
  }

  static separator(
    spacing?: SeparatorSpacingSize,
    showDivider?: boolean,
  ): SeparatorBuilder {
    const sep = new SeparatorBuilder();
    sep.setSpacing(spacing ? spacing : SeparatorSpacingSize.Large);
    sep.setDivider(showDivider);

    return sep;
  }

  static section(
    child: SectionChildComponents,
    accessory: SectionAccessoryComponents,
  ): SectionBuilder {
    const sec = new SectionBuilder();
    if (child instanceof TextDisplayBuilder) {
      sec.addTextDisplayComponents(child);
    }
    if (accessory instanceof ButtonBuilder) sec.setButtonAccessory(accessory);
    if (accessory instanceof ThumbnailBuilder)
      sec.setThumbnailAccessory(accessory);
    if (accessory instanceof OverflowMenuBuilder)
      sec.setOverflowMenuAccessory(accessory);

    return sec;
  }

  static thumbnailAccessorySection(
    content: string,
    url: string,
    size: ThumbnailSize = ThumbnailSize.LargeResponsive,
    spoiler: boolean = false,
    description?: string,
  ): SectionBuilder {
    return this.section(
      this.textDisplay(content),
      this.thumbnail(url, size, spoiler, description),
    );
  }

  static linkButtonAccessorySection(
    content: string,
    url: string,
    label: string,
  ): SectionBuilder {
    return this.section(this.textDisplay(content), this.linkButton(label, url));
  }

  static buttonAccessorySection(
    content: string,
    style: ButtonStyle,
    label: string,
    customId: CustomId,
    emoji?: APIMessageComponentEmoji,
    disabled: boolean = false,
  ): SectionBuilder {
    return this.section(
      this.textDisplay(content),
      this.button(style, label, null, emoji, customId, disabled),
    );
  }

  static mediaGalleryItem(
    url: string,
    description?: string,
    spoiler: boolean = false,
  ): MediaGalleryItemBuilder {
    return new MediaGalleryItemBuilder({
      description,
      spoiler,
      media: { url },
    });
  }

  static mediaGallery(media: MediaGalleryItemBuilder[]): MediaGalleryBuilder {
    const med = new MediaGalleryBuilder();

    med.addItems(media);

    return med;
  }

  static fileItem(file_url: string): FileBuilder {
    return new FileBuilder({file: {url: file_url}});
  }

  static thumbnail(
    url: string,
    size: ThumbnailSize = ThumbnailSize.LargeResponsive,
    spoiler: boolean = false,
    description?: string,
  ): ThumbnailBuilder {
    const thumb = new ThumbnailBuilder();
    thumb.setURL(url);
    thumb.setSpoiler(spoiler);
    thumb.setSize(size);
    if (description) thumb.setDescription(description);

    return thumb;
  }
}

export class ContainerFactory {
  components: AnyChildComponent[];
  container: ContainerBuilder | null;
  accent_color: number | null;

  constructor() {
    this.components = [];
    this.container = null;
    this.accent_color = null;
  }

  first(): AnyChildComponent | null {
    return this.components?.[0] || null;
  }

  last(): AnyChildComponent | null {
    let c = this.components;
    return c.slice(-1)?.[0] || null;
  }

  splitBySeparator(): AnyChildComponent[][] {
    let toReturn: AnyChildComponent[][] = [];
    let current = [];

    for (const component of this.components) {
      if (!(component instanceof SeparatorBuilder)) {
        current.push(component);
      } else {
        toReturn.push(current);
        current = [];
      }
    }

    return toReturn;
  }

  setAccentColor(color: number): ContainerFactory {
    this.accent_color = color;
    return this;
  }

  addTextDisplay(content: string): ContainerFactory {
    this.components.push(ComponentFactory.textDisplay(content));
    return this;
  }

  addSeparator(
    spacing: SeparatorSpacingSize = SeparatorSpacingSize.Large,
    showDivider: boolean = true,
  ): ContainerFactory {
    this.components.push(ComponentFactory.separator(spacing, showDivider));
    return this;
  }

  addActionRow(components: ActionRowChildComponents[]): ContainerFactory {
    this.components.push(ComponentFactory.actionRow(components));
    return this;
  }

  addCollapsible(items: CollapsibleItemBuilder[]): ContainerFactory {
    this.components.push(ComponentFactory.collapsible(items));
    return this;
  }

  addButtonAccessorySection(
    content: string,
    style: ButtonStyle,
    label: string,
    customId: CustomId,
    emoji?: APIMessageComponentEmoji,
    disabled: boolean = false,
  ): ContainerFactory {
    this.components.push(
      ComponentFactory.buttonAccessorySection(
        content,
        style,
        label,
        customId,
        emoji,
        disabled,
      ),
    );
    return this;
  }

  addLinkButtonAccessorySection(
    content: string,
    label: string,
    url: string,
  ): ContainerFactory {
    this.components.push(
      ComponentFactory.linkButtonAccessorySection(content, url, label),
    );
    return this;
  }

  addThumbnailAccessorySection(content: string, url: string, thumbnail_size?: ThumbnailSize | null, spoiler?: boolean | null, description?: string | null): ContainerFactory {
    this.components.push(
      ComponentFactory.thumbnailAccessorySection(content, url, thumbnail_size, spoiler, description),
    );
    return this;
  }

  addMediaGallery(items: MediaGalleryItemBuilder[]): ContainerFactory {
    this.components.push(ComponentFactory.mediaGallery(items));
    return this;
  }

  addFile(attachment_name: string): ContainerFactory {
    this.components.push(
      ComponentFactory.fileItem(
       `attachment://${attachment_name}`
      ),
    );
    return this;
  }

  addStringSelectMenu(
    custom_id: CustomId,
    placeholder_text: string,
    options: APISelectMenuOption[],
    disabled: boolean = false,
    min: number = 0,
    max: number = 1,
  ) {
    this.components.push(
      ComponentFactory.actionRow([
        ComponentFactory.selectMenu(
          "String",
          custom_id,
          placeholder_text,
          disabled,
          min,
          max,
          options,
        ) as any,
      ]),
    );

    return this;
  }

  addRoleSelectMenu(
    custom_id: CustomId,
    placeholder_text: string,
    disabled: boolean = false,
    min: number = 0,
    max: number = 1,
    default_values: string[] = [],
  ) {
    const select = ComponentFactory.selectMenu(
      "Role",
      custom_id,
      placeholder_text,
      disabled,
      min,
      max,
    ) as RoleSelectMenuBuilder;
    if (default_values) select.setDefaultRoles(default_values);
    this.components.push(ComponentFactory.actionRow([select]));

    return this;
  }

  addChannelSelectMenu(
    custom_id: CustomId,
    placeholder_text: string,
    channel_types?: ChannelType[],
    disabled: boolean = false,
    min: number = 0,
    max: number = 1,
    default_values: string[] = [],
  ) {
    const select = ComponentFactory.selectMenu(
      "Channel",
      custom_id,
      placeholder_text,
      disabled,
      min,
      max,
    ) as ChannelSelectMenuBuilder;

    if (channel_types) select.setChannelTypes(channel_types);
    if (default_values) select.setDefaultChannels(default_values);

    this.components.push(ComponentFactory.actionRow([select]));

    return this;
  }

  addMentionableSelectMenu(
    custom_id: CustomId,
    placeholder_text: string,
    disabled: boolean = false,
    min: number = 0,
    max: number = 1,
    default_values: APISelectMenuDefaultValue<any>[] = [],
  ) {
    const select = ComponentFactory.selectMenu(
      "Mentionable",
      custom_id,
      placeholder_text,
      disabled,
      min,
      max,
    ) as MentionableSelectMenuBuilder;
    if (default_values) select.setDefaultValues(default_values);
    this.components.push(ComponentFactory.actionRow([select]));

    return this;
  }

  buildComponents(): AnyChildComponent[] {
    return this.components;
  }

  build(): ContainerBuilder {
    const container = new ContainerBuilder({
      components: this.components.map((c) => c.toJSON()),
    });
    if (this.accent_color) container.setAccentColor(this.accent_color);
    return container;
  }
}
