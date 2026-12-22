import { Controller, Get, Param, Query } from "@nestjs/common";
import type { Event, EventPage, SeatMap } from "@eventhub/contracts";
import { EventIdParamDto, ListEventsQueryDto } from "./catalog.dto";
import { CatalogService } from "./catalog.service";

@Controller("events")
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  list(@Query() query: ListEventsQueryDto): Promise<EventPage> {
    return this.catalog.list(query);
  }

  @Get(":eventId")
  getOne(@Param() params: EventIdParamDto): Promise<Event> {
    return this.catalog.getOne(params.eventId);
  }

  @Get(":eventId/seats")
  seats(@Param() params: EventIdParamDto): Promise<SeatMap> {
    return this.catalog.seatMap(params.eventId);
  }
}
