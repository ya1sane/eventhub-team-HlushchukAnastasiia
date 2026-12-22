import { Controller, Delete, Get, Headers, Param, Put } from "@nestjs/common";
import { eventIdParam, FavoriteList } from "@eventhub/contracts";
import { createZodDto } from "../common/validation/zod-dto";
import { FavoritesService } from "./favorites.service";

export class FavoriteParamDto extends createZodDto(eventIdParam) {}

@Controller("favorites")
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}

  @Get()
  list(@Headers("x-user-id") userId = "anonymous"): FavoriteList {
    return this.favorites.list(userId);
  }

  @Put(":eventId")
  add(@Param() p: FavoriteParamDto, @Headers("x-user-id") userId = "anonymous"): Promise<FavoriteList> {
    return this.favorites.add(userId, p.eventId);
  }

  @Delete(":eventId")
  remove(@Param() p: FavoriteParamDto, @Headers("x-user-id") userId = "anonymous"): FavoriteList {
    return this.favorites.remove(userId, p.eventId);
  }
}
