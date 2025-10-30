
import { Injectable, LoggerService } from '@nestjs/common';
import * as winston from 'winston';
import { utilities as nestWinstonModuleUtilities } from 'nest-winston';

@Injectable()
export class AppLogger implements LoggerService {
  private context = 'AppLogger';
  private readonly logger: winston.Logger;
 
  constructor() {
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ level, message, timestamp }) => {
          return `${timestamp} [${level.toUpperCase()}]: ${message}`;
        }),
      ),
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            nestWinstonModuleUtilities.format.nestLike('MyApp', {
              colors: true,
              prettyPrint: true,
            }),
          ),
        }),
        new winston.transports.File({
          filename: 'logs/error.log',
          level: 'error',
          format: winston.format.combine(
            winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
            winston.format((info) => (info.level === 'error' ? info : false))(),
            winston.format.printf(({ timestamp, level, message }) => {
              return `${timestamp} [${level.toUpperCase()}]: ${message}`;
            }),
          ),
        }),
        new winston.transports.File({
          filename: 'logs/info.log',
          level: 'info',
          format: winston.format.combine(
            winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
            winston.format.printf(({ timestamp, level, message }) => {
              return `${timestamp} [${level.toUpperCase()}]: ${message}`;
            }),
          ),
        }),
      ],
    });
  }

    /**
   * Create a new logger with context to 
   * Create a new logger instance that includes a specific context label (e.g., ClientsService, AuthService, etc.) in every log message, 
   */
    withContext(context: string): AppLogger {
      const logger = new AppLogger();
      logger.context = context;
      return logger;
    }
    log(message: string, data?:any) {
      this.logger.info(`[${this.context}] ${message}`,data);
    }

    error(message: string, trace?: any) {
      this.logger.error(`[${this.context}] ${message} - Trace: ${JSON.stringify(trace)}`);
    }

    warn(message: string) {
      this.logger.warn(`[${this.context}] ${message}`);
    }

    debug(message: string) {
      this.logger.debug(`[${this.context}] ${message}`);
    }
    
    verbose(message: string) {
      this.logger.verbose(`[${this.context}] ${message}`);
    }
}

export { AppLogger as LoggerService };
