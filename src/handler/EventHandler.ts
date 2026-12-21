import { Client, Events } from "discord.js";
import BaseHandler from "./BaseHandler";
import { join } from "path";
import { env } from "..";
import DiscordEvent from "../class/DiscordEvent";

export default class EventHandler extends BaseHandler<DiscordEvent> {
  constructor(client: Client, verbose: boolean = false) {
    super(client, env.NODE_ENV === "development" ? join(process.cwd(), "src", "event") : join(process.cwd(), "dist", "src", "event"), verbose);
  }

  async handle(event: DiscordEvent, ...args: any[]): Promise<void> {
    return await event.run(this.client, this.logger, ...args)
  }

  async loadEvents(): Promise<string[]> {
    let loaded: string[] = [];

    const files = this.readFiles();
    if (this.verbose) this.logger.log(`Starting load on ${files.length} event file(s)`);

    for (const file of files) {
      if (this.verbose) this.logger.log(`Attempting to load event file ${file}`);
      let event: DiscordEvent | null = null;
      try {
        event = this.importChild(file);
      } catch (e) {
        this.logger.error(`Failed to import event file ${file}, is it formatted correctly?`, e);
      }

      let go = true;

      if (event) {
        if (!event?.name) {
          this.logger.error(`Can not load event "${file}", missing 'name' attribute`);
          go = false;
        }

        if (!(Object.values(Events) as string[]).includes(event.name)) {
          this.logger.error(`Can not load event "${event.name}", invalid event name`);
          go = false;
        }

        if (!event?.enabled) {
          this.logger.warn(`Not loading event "${event.name}" because it is disabled`)
          go = false;
        }

        if (!event?.run) {
          this.logger.error(`Can not load event "${file}", missing run method`);
          go = false;
        }

        if (this.verbose) this.logger.log(`Event ${event.name} passed load checks`);

        if (go) {
          this.client.on(event.name, async (...args) => await this.handle(event, ...args));
          if(this.verbose) this.logger.log(`Loaded event: ${event.name}`);
          loaded.push(event.name);
          if (this.verbose) this.logger.log(`Events loaded so far: ${loaded.length}/${files.length}`);
        }
      }
    }

    return loaded;
  }
}
