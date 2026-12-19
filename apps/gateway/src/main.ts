import { NestFactory } from '@nestjs/core';
import { WsAdapter } from '@nestjs/platform-ws';
import compression from 'compression';
import { AppModule } from './app/app.module';
import { config } from './app/infra/config';
import { JsonLogger } from './app/infra/json-logger';

async function bootstrap() {
  const logger = new JsonLogger();
  const app = await NestFactory.create(AppModule, { logger });
  app.useWebSocketAdapter(new WsAdapter(app));
  app.enableCors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',') });
  // GET /instruments returns 50,000 rows (~5 MB of JSON); gzip brings it under 1 MB.
  app.use(compression());
  app.enableShutdownHooks();
  await app.listen(config.port, '0.0.0.0');
  logger.log({ msg: 'gateway listening', port: config.port, frameMs: config.frameMs }, 'Bootstrap');
}

bootstrap();
