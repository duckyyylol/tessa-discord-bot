import { DiscordCommand } from "../class/DiscordCommand";
import {
  awaitMessageComponents,
  getModalFieldValue,
  replyWithComponents,
  updateReplyWithComponents,
} from "../util";
import {
    ApplicationCommandOptionType,
  ButtonInteraction,
  ComponentType,
  Events,
  ModalSubmitInteraction,
  roleMention,
  RoleSelectMenuInteraction,
} from "discord.js";
import { ComponentFactory, ContainerFactory } from "../class/ComponentFactory";
import { ModalBuilder } from "discord-component-builder";
import { env } from "..";

const TestCommand: DiscordCommand = {
  enabled: env.NODE_ENV === "development",
  name: "test",
  description: "Testing!",
  options: [
    {
      type: ApplicationCommandOptionType.String,
      autocomplete: true,
      name: "event",
      description: "The event to emit",
      required: true
    }
  ],
  autocomplete: async (client, logger, interaction) => {
    const focused = interaction.options.getFocused(true);

    if(focused.name === "event") {
      const events = Object.values(Events);
      const query = focused.value.toLowerCase().trim();

      await interaction.respond(events.filter(e => query === "" || e.toLowerCase().includes(query)).map(e => ({name: e, value: e})).slice(0,10));
    }
  },
  run: async (client, logger, interaction) => {
    function getContainer(disabled: boolean = true) {
      const container = new ContainerFactory();
      container.addTextDisplay("Hello!");
      container.addActionRow([
        ComponentFactory.primaryButton(
          "Button?",
          { action: "test", interactionId: interaction.id },
          { name: "🤨" },
          disabled,
        ),
      ]);
      container.addRoleSelectMenu(
        { action: "pick-role", interactionId: interaction.id },
        "Choose a role...",
        !disabled,
      );
      return container;
    }

    const res = await replyWithComponents(
      interaction,
      [getContainer().build()],
      true,
    );

    let selected = null;

    const select = await awaitMessageComponents<RoleSelectMenuInteraction>(
      res.resource.message,
      ComponentType.RoleSelect,
      10e3,
    );

    if (select) {
      selected = select.values[0];
      console.log("SELECTED", selected);
      await select.deferUpdate();
      await updateReplyWithComponents(interaction, [
        getContainer(false).build(),
      ]);

      const button = await awaitMessageComponents<ButtonInteraction>(
        res.resource.message,
        ComponentType.Button,
        10e3,
      );

      if (button) {
        const responseContainer = new ContainerFactory();
        responseContainer.addSeparator();
        responseContainer.addTextDisplay(
          `You did it! You chose ${roleMention(selected)}`,
        );
        responseContainer.addSeparator();

        const modal = new ModalBuilder("Color", "f");
        modal.addColorPicker("f", "Pick something");

        await button.showModal(modal.buildModal(), {withResponse: true});

        let submit: ModalSubmitInteraction | null;
        submit = await button.awaitModalSubmit({time: 60e3}).catch(() => submit = null);

        if(submit) {
          let color: number = getModalFieldValue(submit, "f", ComponentType.ColorPicker) as number || 0x7289da;
          const r = new ContainerFactory();
          r.setAccentColor(color);
          r.addTextDisplay(color.toString(16))

          await replyWithComponents(submit, [r.build()])

          await updateReplyWithComponents(
            button,
            responseContainer.buildComponents(),
          );
        }

      } else {
        await updateReplyWithComponents(interaction, [ComponentFactory.textDisplay("You didn't confirm your choice in time :(")])
      }
    } else {
      await updateReplyWithComponents(interaction, [ComponentFactory.textDisplay("You didn't choose an option in time :(")])
    }
  },
};

export default TestCommand;
