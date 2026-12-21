
import {
    ChatInputApplicationCommandData,
    AutocompleteInteraction,
    ChatInputCommandInteraction,
    ApplicationCommandOptionData,
    Client,
} from "discord.js";
import { Logger } from "./Logger";

interface CommandAddons {
    enabled: boolean;
    options?: ApplicationCommandOptionData[];
    run: (client: Client, logger: Logger, interaction: ChatInputCommandInteraction) => any | Promise<any>;
    autocomplete?: (client: Client, logger: Logger, interaction: AutocompleteInteraction) => any | Promise<any>;
}

type BetterCommand = Pick<ChatInputApplicationCommandData, Exclude<keyof ChatInputApplicationCommandData, "options">> & CommandAddons;

export interface DiscordCommand extends BetterCommand { }
