import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import { InstrumentsService } from './instruments.service';

@Controller()
export class InstrumentsController {
  constructor(private readonly instruments: InstrumentsService) {}

  @Get('instruments')
  all() {
    return this.instruments.all();
  }

  @Post('admin/seed')
  @HttpCode(200)
  seed() {
    return this.instruments.seed();
  }
}
