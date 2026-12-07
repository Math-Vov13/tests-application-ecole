import { redis } from "../db";

export interface BookingRecord {
  id: number;
  roomId: number;
  userId: number;
  startTime: string;
  endTime: string;
  status: "confirmed" | "cancelled";
  createdAt: string;
}

function bookingKey(id: number) {
  return `booking:${id}`;
}

function roomBookingsKey(roomId: number) {
  return `room:${roomId}:bookings`;
}

function userBookingsKey(userId: number) {
  return `user:${userId}:bookings`;
}

function parseBooking(id: number, data: Record<string, string>): BookingRecord {
  return {
    id,
    roomId: Number(data.roomId ?? 0),
    userId: Number(data.userId ?? 0),
    startTime: data.startTime ?? "",
    endTime: data.endTime ?? "",
    status: data.status === "cancelled" ? "cancelled" : "confirmed",
    createdAt: data.createdAt ?? "",
  };
}

export async function getBookingById(id: number): Promise<BookingRecord | null> {
  const data = await redis.hgetall(bookingKey(id));
  if (!data || Object.keys(data).length === 0) return null;
  return parseBooking(id, data);
}

export async function hasOverlappingBooking(
  roomId: number,
  startTime: string,
  endTime: string
): Promise<boolean> {
  const ids = await redis.smembers(roomBookingsKey(roomId));
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();

  const bookings = await Promise.all(ids.map((idStr) => getBookingById(Number(idStr))));

  return bookings.some((booking) => {
    if (!booking || booking.status !== "confirmed") return false;
    const existingStart = new Date(booking.startTime).getTime();
    const existingEnd = new Date(booking.endTime).getTime();
    return existingStart < end && existingEnd > start;
  });
}

export async function createBooking(input: {
  roomId: number;
  userId: number;
  startTime: string;
  endTime: string;
}): Promise<BookingRecord> {
  const id = await redis.incr("counter:booking:id");
  const createdAt = new Date().toISOString();
  const status = "confirmed" as const;

  await redis.hset(bookingKey(id), {
    id,
    roomId: input.roomId,
    userId: input.userId,
    startTime: input.startTime,
    endTime: input.endTime,
    status,
    createdAt,
  });
  await redis.sadd(roomBookingsKey(input.roomId), String(id));
  await redis.sadd(userBookingsKey(input.userId), String(id));

  return { id, roomId: input.roomId, userId: input.userId, startTime: input.startTime, endTime: input.endTime, status, createdAt };
}

export async function listBookingsForUser(userId: number): Promise<BookingRecord[]> {
  const ids = await redis.smembers(userBookingsKey(userId));
  const bookings = await Promise.all(ids.map((idStr) => getBookingById(Number(idStr))));

  return bookings
    .filter((booking): booking is BookingRecord => booking !== null)
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
}

export async function getBookingForUser(id: number, userId: number): Promise<BookingRecord | null> {
  const booking = await getBookingById(id);
  if (!booking || booking.userId !== userId) return null;
  return booking;
}

export async function cancelBooking(id: number): Promise<void> {
  await redis.hset(bookingKey(id), { status: "cancelled" });
}
