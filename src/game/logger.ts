type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const IS_PROD = typeof import.meta !== 'undefined' && Boolean((import.meta as { env?: { PROD?: boolean } }).env?.PROD);

class AppLogger {
  private minLevel: LogLevel = IS_PROD ? 'error' : 'warn';

  private shouldLog(level: LogLevel): boolean {
    const order: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };
    return order[level] >= order[this.minLevel];
  }

  setLevel(level: LogLevel): void {
    this.minLevel = level;
  }

  debug(scope: string, message: string, data?: unknown): void {
    if (this.shouldLog('debug')) {
      console.debug(`[${scope}] ${message}`, data ?? '');
    }
  }

  info(scope: string, message: string, data?: unknown): void {
    if (this.shouldLog('info')) {
      console.info(`[${scope}] ${message}`, data ?? '');
    }
  }

  warn(scope: string, message: string, data?: unknown): void {
    if (this.shouldLog('warn')) {
      console.warn(`[${scope}] ${message}`, data ?? '');
    }
  }

  error(scope: string, message: string, err?: unknown): void {
    if (this.shouldLog('error')) {
      console.error(`[${scope}] ${message}`, err ?? '');
    }
  }
}

export const logger = new AppLogger();
