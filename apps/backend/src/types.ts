export interface UserRow {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface RoomRow {
  id: number;
  name: string;
  capacity: number;
  equipment: string;
  is_active: number;
}

export interface BookingRow {
  id: number;
  room_id: number;
  user_id: number;
  start_time: string;
  end_time: string;
  status: string;
  created_at: string;
}

export type JwtPayload = {
  sub: number;
  username: string;
  exp: number;
};
