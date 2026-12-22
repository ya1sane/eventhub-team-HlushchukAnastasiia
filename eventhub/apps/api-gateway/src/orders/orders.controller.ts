import { Body, Controller, Get, Headers, HttpCode, Param, Post, Res, UseGuards } from "@nestjs/common";
import { createOrderBody, idempotencyKey, Order, orderIdParam } from "@eventhub/contracts";
import type { Response } from "express";
import { AuthUser, CurrentUser, JwtAuthGuard } from "../auth/jwt-auth.guard";
import { createZodDto } from "../common/validation/zod-dto";
import { OrdersService } from "./orders.service";

export class CreateOrderBodyDto extends createZodDto(createOrderBody) {}
export class OrderIdParamDto extends createZodDto(orderIdParam) {}

@Controller("orders")
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<Order[]> {
    return this.orders.list(user);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateOrderBodyDto,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Order> {
    const parsed = idempotencyKey.safeParse(rawKey);
    const { order, replayed } = await this.orders.create(user, body, parsed.success ? parsed.data : undefined);
    res.status(replayed ? 200 : 201);
    return order;
  }

  @Get(":orderId")
  getOne(@CurrentUser() user: AuthUser, @Param() p: OrderIdParamDto): Promise<Order> {
    return this.orders.getOne(user, p.orderId);
  }

  @Post(":orderId/cancel")
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param() p: OrderIdParamDto): Promise<Order> {
    return this.orders.cancel(user, p.orderId);
  }
}
