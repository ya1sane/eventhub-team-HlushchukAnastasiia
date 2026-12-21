import { Body, Controller, Get, Headers, HttpCode, Param, Post } from "@nestjs/common";
import { createOrderBody, orderIdParam, Order } from "@eventhub/contracts";
import { createZodDto } from "../common/validation/zod-dto";
import { OrdersService } from "./orders.service";

export class CreateOrderDto extends createZodDto(createOrderBody) {}
export class OrderIdParamDto extends createZodDto(orderIdParam) {}

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(@Body() body: CreateOrderDto, @Headers("x-user-id") userId = "anonymous"): Promise<Order> {
    return this.orders.create(userId, body);
  }

  @Get(":orderId")
  getOne(@Param() p: OrderIdParamDto, @Headers("x-user-id") userId = "anonymous"): Promise<Order> {
    return this.orders.getOne(userId, p.orderId);
  }

  @Post(":orderId/cancel")
  @HttpCode(200)
  cancel(@Param() p: OrderIdParamDto, @Headers("x-user-id") userId = "anonymous"): Promise<Order> {
    return this.orders.cancel(userId, p.orderId);
  }
}
