import { Body, Controller, Get, Post } from '@nestjs/common';
import { NewOrder } from '@atb/models';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(@Body() body: NewOrder) {
    return this.orders.create(body);
  }

  @Get()
  recent() {
    return this.orders.recent();
  }
}
