export class Logger {
  formatter: Intl.DateTimeFormat;

  constructor() {
    this.formatter = new Intl.DateTimeFormat("en-US", {
      dateStyle: "short",
      timeStyle: "medium",
      timeZone: "America/New_York"
    })
  }

  log(...args: any[]): void {
    console.log(`[${this.formatter.format(Date.now())}]`, ...args);
  }

  warn(...args: any[]): void {
    console.warn(`[${this.formatter.format(Date.now())}] ⚠️ Warning:`, ...args);
  }

  error(...args: any[]): void {
    console.error(`[${this.formatter.format(Date.now())}] ❌ Error:`, ...args);
  }


}
