import { ApplicationCommand, ApplicationCommandData, AutocompleteInteraction, ChatInputCommandInteraction, Client, Collection } from "discord.js";
import BaseHandler from "./BaseHandler";
import { join } from "path";
import { env } from "..";
import { DiscordCommand } from "../class/DiscordCommand";

export default class CommandHandler extends BaseHandler<DiscordCommand> {
  commandsMap: Map<string, DiscordCommand>;
  commands: ApplicationCommandData[];

  constructor(client: Client, verbose: boolean = false) {
    super(client, env.NODE_ENV === "development" ? join(process.cwd(), "src", "command") : join(process.cwd(), "dist", "src", "command"), verbose);

    this.commandsMap = new Map();
    this.commands = [];
  }

  getCommand(commandName: string): DiscordCommand | null {
    return this.commandsMap.get(commandName) || null;
  }

  async handleCommand(command: DiscordCommand, interaction: ChatInputCommandInteraction): Promise<void> {
    return await command.run(this.client, this.logger, interaction);
  }

  async handleAutocomplete(command: DiscordCommand, interaction: AutocompleteInteraction): Promise<void> {
    return await command.autocomplete(this.client, this.logger, interaction);
  }

  async updateApplicationCommands(): Promise<Collection<string, ApplicationCommand>> {
    return await this.client.application.commands.set(this.commands);
  }

  async loadCommands(): Promise<string[]> {
    let loaded: string[] = [];

    const files = this.readFiles();
    if (this.verbose) this.logger.log(`Starting load on ${files.length} command file(s)`);

    for (const file of files) {
      if (this.verbose) this.logger.log(`Attempting to load command file ${file}`);
      let command: DiscordCommand | null = null;
      try {
        command = this.importChild(file);
      } catch (e) {
        this.logger.error(`Failed to import command file ${file}, is it formatted correctly?`, e);
      }

      let go = true;

      if (command) {
        if (!command?.name) {
          this.logger.error(`Can not load command "${file}", missing 'name' attribute`);
          go = false;
        }

        if (!command?.enabled) {
          this.logger.warn(`Not loading command "${command.name}" because it is disabled`)
          go = false;
        }

        if (!command?.description) {
          this.logger.error(`Can not load command "${file}", missing 'description' attribute`);
          go = false;
        }

        if (!command?.name) {
          this.logger.error(`Can not load command "${file}", missing 'name' attribute`);
          go = false;
        }

        if (!command?.run) {
          this.logger.error(`Can not load command "${file}", missing run method`);
          go = false;
        }

        if (this.verbose) this.logger.log(`Command ${command.name} passed load checks`);

        if (go) {
          this.commandsMap.set(command.name, command);
          const commandData = (({ enabled, run, autocomplete, ...o }) => o)(command);
          this.commands.push(commandData);
          if(this.verbose) this.logger.log(`Loaded command: ${command.name}`);
          loaded.push(command.name);
          if (this.verbose) this.logger.log(`Commands loaded so far: ${loaded.length}/${files.length}`);
        }
      }
    }

    if (this.verbose) this.logger.log(`Attempting to update application commands`);
    try {
      const updated = await this.updateApplicationCommands();
      if (this.verbose) this.logger.log(`Updated application commands list (${updated.size} command(s))`);
    } catch (e) {
      this.logger.error(`Failed to update application commands`, e);
    }

    return loaded;
  }
}
