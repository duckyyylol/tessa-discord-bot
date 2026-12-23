export interface Env {
  TOKEN: string;
  NODE_ENV: "production" | "development";
  VERBOSE_LOGGERS: "true" | "false";
  RIVALS_BSKY_DID: string;
  JETSTREAM_URL: string;
  BSKY_APP_PW: string;
  BSKY_DID: string;
  DATABASE_URL: string;
}
