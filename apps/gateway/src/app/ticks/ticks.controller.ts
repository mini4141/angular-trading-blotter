import { Controller, Get } from '@nestjs/common';
import { TicksService } from './ticks.service';

@Controller()
export class TicksController {
  constructor(private readonly ticks: TicksService) {}

  @Get('stats')
  stats() {
    return this.ticks.stats;
  }
}
