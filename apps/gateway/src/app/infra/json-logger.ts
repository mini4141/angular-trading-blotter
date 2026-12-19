import { LoggerService } from '@nestjs/common';

/** Structured JSON logs to stdout (one object per line), as Container Apps and `docker logs` expect. */
export class JsonLogger implements LoggerService {
  private write(level: string, message: unknown, context?: unknown, extra?: Record<string, unknown>) {
    const base = typeof message === 'object' && message !== null ? message : { msg: message };
    process.stdout.write(JSON.stringify({ ts: new Date().toISOString(), level, context, ...base, ...extra }) + '\n');
  }
  log(message: unknown, context?: string) { this.write('info', message, context); }
  warn(message: unknown, context?: string) { this.write('warn', message, context); }
  error(message: unknown, trace?: string, context?: string) { this.write('error', message, context, { trace }); }
  debug(message: unknown, context?: string) { if (process.env['LOG_DEBUG']) this.write('debug', message, context); }
  verbose(message: unknown, context?: string) { this.debug(message, context); }
}
