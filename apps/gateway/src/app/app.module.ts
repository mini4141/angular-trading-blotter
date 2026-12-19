import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { InfraModule } from './infra/infra.module';
import { InstrumentsController } from './instruments/instruments.controller';
import { InstrumentsService } from './instruments/instruments.service';
import { OrdersController } from './orders/orders.controller';
import { OrdersGateway } from './orders/orders.gateway';
import { OrdersService } from './orders/orders.service';
import { TicksController } from './ticks/ticks.controller';
import { TicksGateway } from './ticks/ticks.gateway';
import { TicksService } from './ticks/ticks.service';

@Module({
  imports: [InfraModule],
  controllers: [HealthController, InstrumentsController, OrdersController, TicksController],
  providers: [InstrumentsService, OrdersService, OrdersGateway, TicksService, TicksGateway],
})
export class AppModule {}
