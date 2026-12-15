import { afterAll, beforeAll, describe, expect } from "bun:test";
import { shotTest } from "../evidence";
import type { WebDriver } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { registerFreshUser } from "../authHelper";
import { RoomDetailPage } from "../pages/RoomDetailPage";
import { BookingsPage } from "../pages/BookingsPage";
import { futureSlot, overlappingSlot } from "../util";

const ORION_ROOM_ID = 2;
const LAGON_ROOM_ID = 3;

describe("Réservations", () => {
  let driver: WebDriver;
  const test = shotTest("Réservations", () => driver);

  beforeAll(async () => {
    driver = buildDriver();
    await registerFreshUser(driver);
  });

  afterAll(async () => {
    await driver.quit();
  });

  test("un nouvel utilisateur n'a aucune réservation", async () => {
    const bookingsPage = new BookingsPage(driver);
    await bookingsPage.navigate();

    expect(await bookingsPage.isEmptyStateShown()).toBe(true);
  });

  test("réserver un créneau libre redirige vers « Mes réservations »", async () => {
    const slot = futureSlot(0, 60);

    const roomDetailPage = new RoomDetailPage(driver);
    await roomDetailPage.navigate(LAGON_ROOM_ID);
    await roomDetailPage.book(slot.startLocal, slot.endLocal);
    await roomDetailPage.waitForUrlToContain("/bookings");

    const bookingsPage = new BookingsPage(driver);
    expect(await bookingsPage.findBookingContaining("Salle Lagon")).toBe(true);
    expect(await bookingsPage.findBookingContaining("confirmée")).toBe(true);
  });

  test("réserver un créneau qui chevauche une réservation existante est refusé", async () => {
    const slot = futureSlot(200, 60);
    const overlap = overlappingSlot(slot, 60);

    const roomDetailPage = new RoomDetailPage(driver);
    await roomDetailPage.navigate(ORION_ROOM_ID);
    await roomDetailPage.book(slot.startLocal, slot.endLocal);
    await roomDetailPage.waitForUrlToContain("/bookings");

    await roomDetailPage.navigate(ORION_ROOM_ID);
    await roomDetailPage.book(overlap.startLocal, overlap.endLocal);

    const error = await roomDetailPage.getErrorMessage();
    expect(error).toContain("disponible");
  });

  test("annuler une réservation future la fait passer à « annulée »", async () => {
    const slot = futureSlot(400, 90);

    const roomDetailPage = new RoomDetailPage(driver);
    await roomDetailPage.navigate(ORION_ROOM_ID);
    await roomDetailPage.book(slot.startLocal, slot.endLocal);
    await roomDetailPage.waitForUrlToContain("/bookings");

    const bookingsPage = new BookingsPage(driver);
    await bookingsPage.cancelBookingContaining("Salle Orion");
    await driver.wait(async () => bookingsPage.findBookingContaining("annulée"), 10_000);

    expect(await bookingsPage.findBookingContaining("annulée")).toBe(true);
  });
});
