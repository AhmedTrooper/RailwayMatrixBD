export interface SeatType {
  type: string;
  fare: string;
  vat_amount: number;
  trip_id?: number;
  trip_route_id?: number;
  seat_counts: {
    online: number;
    offline: number;
    is_divided?: boolean;
  };
}
