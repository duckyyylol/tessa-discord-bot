import { Client } from "discord.js";
import { env, logger } from "..";
import { existsSync, readdirSync } from "fs-extra";
import { join } from "path";
import { Logger } from "../class/Logger";

export default class BaseHandler<T> {
  client: Client;
  dir_path: string;
  file_extension: ".ts" | ".js";
  verbose: boolean;
  logger: Logger;

  constructor(client: Client, dir_path: string, verbose: boolean = false) {
    this.client = client;
    this.dir_path = dir_path;
    this.file_extension = env.NODE_ENV === "development" ? ".ts" : ".js";
    this.verbose = verbose;
    this.logger = logger;
  }

  dirExists(): boolean {
    let toReturn = existsSync(this.dir_path);
    if (this.verbose) logger.log("Fetching directory existance", toReturn);
    return toReturn;
  }

  readFiles(): string[] {
    let toReturn = this.dirExists() ? readdirSync(this.dir_path) : [];
    if (this.verbose) logger.log("Fetching file list", toReturn);
    return toReturn.filter(f => !f.includes(".map"));
  }

  getChildPath(filename: string): string {
    let toReturn = join(this.dir_path, filename);
    if (this.verbose) logger.log("Fetching child path", toReturn);
    return toReturn;
  }

  importChild(filename: string): T {
    let path = this.getChildPath(filename);
    if(this.verbose) logger.log("Importing path", path)
    return require(path).default as T;
  }
}
