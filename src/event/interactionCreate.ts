import { APIModalSubmitColorPickerComponent, Attachment, ButtonInteraction, CacheType, channelMention, codeBlock, Collection, Colors, ComponentType, Interaction, MessageFlags, roleMention, TextChannel, userMention } from "discord.js";
import DiscordEvent from "../class/DiscordEvent";
import { commandHandler, env } from "..";
import { awaitButtonPress, buildStarboardCrosspostContainer, createCustomId, ensureColorPromptContainer, getModalFieldValue, parseCustomId, replyWithComponents, replyWithContent, sendComponents, updateReplyWithComponents } from "../util";
import { Components, EmbedContainerBuilder, ModalBuilder } from "discord-component-builder";
import { ComponentFactory, ContainerFactory } from "../class/ComponentFactory";
import { constants } from "../constants";
import { createColorClaim, getColorClaimByUserId, userCanClaimColors } from "../db/colors";
import { ensureGuild, updateGuild } from "../db/guilds";
import { randomUUID } from "crypto";
import { ensureRemoveVoter, getStarboardEntry, pruneRemoveVoters, updateStarboardEntry, userHasVotedToRemove } from "../db/starboard";

const InteractionCreateEvent: DiscordEvent = {
  enabled: true,
  name: "interactionCreate",
  run: async (client, logger, interaction: Interaction) => {
    if(!interaction) return console.log(`Skipped interaction`);
    if (interaction.isChatInputCommand()) {
      const commandName = interaction.commandName;
      const command = commandHandler.getCommand(commandName);
      if (command) {
        await commandHandler.handleCommand(command, interaction);
      }
    } else if (interaction.isAutocomplete()) {
      const commandName = interaction.commandName;
      const command = commandHandler.getCommand(commandName);
      if (command) {
        await commandHandler.handleAutocomplete(command, interaction);
      }
    } else if (interaction.isButton() || interaction.isMenuActionItem()) {
      const customId = parseCustomId(interaction.customId);

      if(customId.action === "starboard-removal-vote") {
        const dbGuild = ensureGuild(interaction.guildId);
        let entry = getStarboardEntry(customId.command);
        console.log(entry)
        if(!entry) return interaction.deferUpdate();

        const THRESHOLD = dbGuild?.starboard_threshold || 5;

        if(userHasVotedToRemove(interaction.user.id, entry.id)) return await replyWithContent(interaction, `You have already voted to remove this message. If ${THRESHOLD-entry.remove_votes} more ${(THRESHOLD-entry.remove_votes) === 1 ? "person" : "people"} vote${(THRESHOLD-entry.remove_votes) === 1 ? "s" : ""}, this post will be removed from the starboard.`, true);

        ensureRemoveVoter(interaction.user.id, entry.id);

        entry = updateStarboardEntry(entry.id, entry.channel_id, entry.author_id, {remove_votes: (entry?.remove_votes || 0) + 1});

        const channel = await interaction.guild.channels.fetch(entry.channel_id) as TextChannel;
        const message = channel ? await channel.messages.fetch(entry.id) : null;

        if((entry?.remove_votes || 0) >= THRESHOLD) {
          entry = updateStarboardEntry(entry.id, entry.channel_id, entry.author_id, {removed: true});
          pruneRemoveVoters(entry.id);
          await replyWithContent(interaction, `Your vote has been acknowledged. ${THRESHOLD.toLocaleString()} vote${THRESHOLD === 1 ? " has been" : "s have been"} reached, the post will now be removed from the starboard.`, true);

          const labs = interaction.guild.channels.cache.get(constants.channels.labs) as TextChannel;

          const {container, files} = await buildStarboardCrosspostContainer(message, entry);

          await labs.send({flags: [MessageFlags.IsComponentsV2], components: [ComponentFactory.textDisplay(`# Starboard Post Removed`), container], files});
          if(interaction.message.deletable) await interaction.message.delete();
        } else {
          if(interaction.message.editable && message) {
            const {container, files, removeActionRow} = await buildStarboardCrosspostContainer(message, entry);
            await interaction.message.edit({flags: [MessageFlags.IsComponentsV2], components: [container, removeActionRow], files});

            await replyWithContent(interaction, `Your vote has been acknowledged. If ${THRESHOLD-entry.remove_votes} more ${(THRESHOLD-entry.remove_votes) === 1 ? "person" : "people"} vote${(THRESHOLD-entry.remove_votes) === 1 ? "s" : ""}, this post will be removed from the starboard.`, true);
          }
        }
      }

      if(customId.action === "error-report-prompt") {
        const whatBroke: string | "unknown" = customId?.subcommand || "unknown";

        const modal = new ModalBuilder("Report an Error", createCustomId({interactionId: interaction.id, action: "error-report-modal", subcommand: whatBroke}));
        modal.addTextDisplay("### Thank you for choosing to report an error!\nBefore continuing, it's important to know how to write an effective error report.\n### 💡 Here are some tips:\n> 1. Include as much information as possible.\n>\t- Avoid saying \"[x] doesn't work\" in favor of a deeper explanation.\n> 2. Include the \"Big 3\":\n>\t\t- What steps did you take to produce this issue?\n>\t- What is the expected behavior?\n>\t- What is the current behavior (error)?");
        if(whatBroke !== "unknown") modal.addTextDisplay(`### Reporting an issue for: \`${whatBroke}\`\n-# This value will automatically be included in your report.`)

        modal.addFileUpload("images", "Screenshots", "Upload up to 3 screenshots or recordings clearly showcasing the issue.", 0, 3, false, ["image", "video"]);
        modal.addParagraphTextInput("error", "Describe the Error", "Please follow the tips above to write an effective report, ensuring the issue is fixed faster!", 1, 2000, true, null, `Please describe the error in as much detail as possible...`)

        await interaction.showModal(modal.buildModal());
      }

      if(customId.action === "color-role-prompt") {
        let role = interaction.guild.roles.cache.find(r => r.name === interaction.user.id) || null;

        const modal = new ModalBuilder("Choose Username Color", createCustomId({interactionId: interaction.id, action: "username-color-modal"}));
        modal.addColorPicker("color", "Color", "Choose a color for your username!", true, role ? role.colors.primaryColor : null);

        if(!userCanClaimColors(interaction.user.id)) return await replyWithComponents(interaction, [
          new EmbedContainerBuilder().setAccentColor(Colors.Red).addTextDisplay(`You do not have access to custom colors. Please read the message in ${channelMention(constants.channels.colors)} and click \`All Colors Claimed\` to learn more.`).buildContainer()
        ], true);

        await interaction.showModal(modal.buildModal());
      }

      if(customId.action === "color-role-view") {
        const role = interaction.guild.roles.cache.find(r => r.name === interaction.user.id) || null;

        const container = new ContainerFactory();
        if(role) container.setAccentColor(role.colors.primaryColor);
        container.addTextDisplay(role ? `Your current name color is \`${role.colors.primaryColor === 0 ? "default" : `#${role.colors.primaryColor.toString(16)}`}\` [${roleMention(role.id)}]` : `You haven't set a name color yet!${interaction.channelId !== constants.channels.colors ? `Head to ${channelMention(constants.channels.colors)} to try it out!` : ""}`)
        container.addSeparator();
        container.addActionRow([
          ComponentFactory.primaryButton("Change Color", {interactionId: Date.now().toString()+"1", action: "color-role-prompt" }, {name: "🎨"}),
          ComponentFactory.dangerButton("Reset Color", {interactionId: Date.now().toString()+"1", action: "color-role-reset" }, {name: "⚠️"}),
          ComponentFactory.overflowMenu([
            ComponentFactory.overflowMenuGroup([
              ComponentFactory.dangerMenuActionItem("Report an Error", {interactionId: Date.now().toString(), action: "error-report-prompt", subcommand: "color-view" }, "Report unexpected behavior while viewing your color")
            ])
          ])
        ])

        await replyWithComponents(interaction, [container.build()], true);
      }

      if(customId.action === "color-role-reset") {
        const role = interaction.guild.roles.cache.find(r => r.name === interaction.user.id) || null;

        if(!role) return await replyWithContent(interaction, `You haven't set a name color yet!${interaction.channelId !== constants.channels.colors ? `Head to ${channelMention(constants.channels.colors)} to try it out!` : ""}`, true);
        if(role.colors.primaryColor === 0) return await replyWithContent(interaction, `Your color is already default!${interaction.channelId !== constants.channels.colors ? `Head to ${channelMention(constants.channels.colors)} to set a new color!` : ""}`, true);

        let container = new ContainerFactory().setAccentColor(Colors.Yellow);

        const buttonTimeoutMs = env.NODE_ENV === "development" ? 10e3 : 120e3;
        const buttonInteractionExpiresTrunc = Math.floor((Date.now() + buttonTimeoutMs) / 1000);

        container.addTextDisplay(`## Are You Sure?\nAre you sure you'd like to reset your color?\n### ⚠️ Resetting your color will:\n> - Set your name color to the default Discord role color (light gray)\n### It will __NOT__\n> - Remove your access to the custom color system\n> - Delete your custom color role\n\n-# You can always choose a new color from ${channelMention(constants.channels.colors)}`);
        container.addSeparator();
        container.addTextDisplay(`### Confirm Color Reset\n-# Choose one of the below options to confirm`)
        container.addActionRow([
          ComponentFactory.successButton("Reset Color", {interactionId: interaction.id, action: "color-reset-confirm"}),
          ComponentFactory.dangerButton("Cancel", {interactionId: interaction.id, action: "color-reset-cancel"}),
          ComponentFactory.overflowMenu([
            ComponentFactory.overflowMenuGroup([
              ComponentFactory.dangerMenuActionItem("Report an Error", {interactionId: Date.now().toString(), action: "error-report-prompt", subcommand: "color-reset-confirmation" }, "Report unexpected behavior while resetting your color")
            ])
          ])
        ]);
        container.addSeparator();
        container.addTextDisplay(`-# This interaction expires <t:${buttonInteractionExpiresTrunc}:R>`)

        const res = await replyWithComponents(interaction, [container.build()], true);

        awaitButtonPress(res.resource.message, buttonTimeoutMs, i => i.user.id === interaction.user.id).then(async button => {
          const cancelContainer = new EmbedContainerBuilder().setAccentColor(Colors.Red).addTextDisplay(`Color reset cancelled!`).buildContainer();
          if(!button || (button && button.customId.includes("color-reset-cancel"))) return await interaction.editReply({flags: [MessageFlags.IsComponentsV2], components: [cancelContainer]});

          await button.deferUpdate();
          try {
            const role = interaction.guild.roles.cache.find(r => r.name === interaction.user.id) || null;
            await role.edit({colors: {primaryColor: 0}});

            const container = new ContainerFactory();
            container.addTextDisplay(`### Successfully reset your name color!\n\nYou can set a new one any time from ${channelMention(constants.channels.colors)}, or set a new one now with the button below.`);
            container.addSeparator();
            container.addActionRow([
              ComponentFactory.primaryButton("Set New Color", {interactionId: Date.now().toString()+"1", action: "color-role-prompt" }, {name: "🎨"}),
              ComponentFactory.overflowMenu([
                ComponentFactory.overflowMenuGroup([
                  ComponentFactory.dangerMenuActionItem("Report an Error", {interactionId: Date.now().toString(), action: "error-report-prompt", subcommand: "color-reset-reattribution" }, "Report unexpected behavior regarding this menu")
                ])
              ])
            ])

            await updateReplyWithComponents(interaction, [container.build()]);
          } catch(e) {
            await updateReplyWithComponents(interaction, [
              new EmbedContainerBuilder().setAccentColor(Colors.Red).addTextDisplay(`## An Error Occurred\nSomething went wrong while resetting your name color. Please try again!`).addSeparator().addCollapsible([
                Components.collapsibleItem("Error Stack [click here]", [
                  Components.textDisplay(codeBlock(e)),
                  Components.textDisplay("-# Please report this error to ducky if it persists."),
                ])
              ]).buildContainer()
            ]);
          }
        })
      }

      // if(customId.action === "color-reset-confirm") {
      //
      // }

//       if(customId.action === "color-reset-cancel") {
//         const container = new EmbedContainerBuilder().setAccentColor(Colors.Red).addTextDisplay(`Color reset cancelled!`).buildContainer();
//         try {
//         if(interaction.message.editable) {
//           await interaction.message.edit({flags: [MessageFlags.IsComponentsV2], components: [container]})
//         } else await replyWithComponents(interaction, [
//           container
//         ], true);
//
//         }catch(e) {
//           console.log(e);
//         }
//       }

      if(customId.action === "come-home-confirmed") {
        const guild = ensureGuild(interaction.guild.id);
        if(interaction.user.id !== "1223400877059215365") return await replyWithContent(interaction, "You're not Tessa. You can't press this button! If you've heard from Tessa, please tell her to come press this button.", true);
        if(guild.responded) return await replyWithContent(interaction, `You already confirmed you're home safe. Thank you <3`, true);

        try {
          updateGuild(guild.id, {responded: true});
          await interaction.deferUpdate();

          const container = new ContainerFactory().setAccentColor(Colors.Green);
          container.addTextDisplay(`## Confirmation Received\nTessa has pressed the button to indicate she is OK.`);

          await sendComponents(interaction.channel, [container.build()]);
        } catch(e){}
      }
    } else if (interaction.isModalSubmit()) {
      const customId = parseCustomId(interaction.customId);

      if(customId.action === "username-color-modal") {
        // let color = getModalFieldValue(interaction, "color", ComponentType.ColorPicker) as number | null;

        let color = (interaction.fields.getField<ComponentType.ColorPicker>("color", ComponentType.ColorPicker) as any)?.value || null;

        let wasBlack = false;
        if(color === 0) {
          color = 0x090909;
          wasBlack = true;
        }

        if(color === null) {
          await replyWithContent(interaction, `Something went wrong :(\n\nPlease try again!`, true);
        } else {
          try {
            let roleExisted = false;
            const member = interaction.guild.members.cache.get(interaction.user.id);
            let role = interaction.guild.roles.cache.find(r => r.name === interaction.user.id) || null;
            roleExisted = role !== null;
            role = role ? await role.edit({colors: {primaryColor: color}}) : await interaction.guild.roles.create({name: interaction.user.id, colors: {primaryColor: color}, permissions: []});

            if(role && !member.roles.cache.has(role.id)) await member.roles.add(role.id);

            if(!getColorClaimByUserId(interaction.user.id)) {
              createColorClaim({color, role_id: role.id, user_id: interaction.user.id});
              await ensureColorPromptContainer(client);
            }

            const container = new ContainerFactory().setAccentColor(color);
            container.addTextDisplay(`Your new name color is \`#${wasBlack ? "090909" : role.colors.primaryColor.toString(16)}\`! [${roleMention(role.id)}]${wasBlack ? "\n\n-# You chose black, but black is not a valid Discord role color. It was replaced with the next darkest color available." : ""}`)

            await replyWithComponents(interaction, [container.build()], true);
          } catch(e) {
            await replyWithComponents(interaction, [
              new EmbedContainerBuilder().setAccentColor(Colors.Red).addTextDisplay(`## An Error Occurred\nSomething went wrong while updating your name color. Please try again!`).addSeparator().addCollapsible([
                Components.collapsibleItem("Error Stack [click here]", [
                  Components.textDisplay(codeBlock(e)),
                  Components.textDisplay("-# Please report this error to ducky if it persists."),
                ])
              ]).buildContainer()
            ], true);
          }
        }
      }

      if(customId.action === "error-report-modal") {
        const whatBroke: string | "unknown" = customId?.subcommand || "unknown";

        const images = interaction.fields.getUploadedFiles("images", false) || new Collection<string, Attachment>();
        const text = interaction.fields.getTextInputValue("error");

        const container = new ContainerFactory();
        const items = []
        for(const image of images.values()) {
          items.push(Components.mediaGalleryItem(image.url));
        }

        const uuid = randomUUID();

        container.addTextDisplay(`-# ${userMention("334392742266535957")}\n## Error Report\n-# From ${userMention(interaction.user.id)} (@${interaction.user.username} - ${interaction.user.id}) ⋅ Submitted <t:${Math.floor(Date.now() / 1000)}:R>\n\n**Report Topic:** \`${whatBroke}\``);
        container.addSeparator();
        container.addTextDisplay(`### Report Content\n${text}`);

        if(items.length > 0) {
          container.addSeparator();
          container.addTextDisplay(`### Attached File${items.length === 1 ? "" : "s"}`)
          container.addMediaGallery(items);
        }

        container.addSeparator()
        container.addTextDisplay(`-# **Reference ID:** ${uuid}`)

        const labs = interaction.guild.channels.cache.get(constants.channels.labs) as TextChannel;

        try {
          await sendComponents(labs, [container.build()]);
          await replyWithContent(interaction, `Your error report has been submitted! If you reach out to Ducky, please use the error's reference ID:\n\`\`\`${uuid}\`\`\``, true);
        } catch(e) {
          await replyWithComponents(interaction, [
            new EmbedContainerBuilder().setAccentColor(Colors.Red).addTextDisplay(`## An Error Occurred\nSomething went wrong while submitting your error report. Please try again!`).addSeparator().addCollapsible([
              Components.collapsibleItem("Error Stack [click here]", [
                Components.textDisplay(codeBlock(e)),
                Components.textDisplay("-# Please report this error to ducky if it persists."),
              ])
            ]).buildContainer()
          ], true);
        }
      }
    } else logger.log(`Unhandled interaction type:`, interaction.type)
  }
}

export default InteractionCreateEvent;
