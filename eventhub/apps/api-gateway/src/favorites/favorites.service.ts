import { Injectable } from "@nestjs/common";
import type { FavoriteList } from "@eventhub/contracts";
import { CatalogService } from "../catalog/catalog.service";

@Injectable()
export class FavoritesService {
  // до появи автентифікації й таблиці в базі: userId -> множина подій
  private readonly byUser = new Map<string, Set<string>>();

  constructor(private readonly catalog: CatalogService) {}

  list(userId: string): FavoriteList {
    return { eventIds: [...(this.byUser.get(userId) ?? [])] };
  }

  async add(userId: string, eventId: string): Promise<FavoriteList> {
    await this.catalog.getOne(eventId);
    const set = this.byUser.get(userId) ?? new Set<string>();
    set.add(eventId);
    this.byUser.set(userId, set);
    return this.list(userId);
  }

  remove(userId: string, eventId: string): FavoriteList {
    this.byUser.get(userId)?.delete(eventId);
    return this.list(userId);
  }
}
