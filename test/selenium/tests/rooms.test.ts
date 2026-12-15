import { afterAll, beforeAll, describe, expect } from "bun:test";
import { shotTest } from "../evidence";
import type { WebDriver } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { RoomsPage } from "../pages/RoomsPage";
import { RoomDetailPage } from "../pages/RoomDetailPage";

describe("Catalogue des chambres", () => {
  let driver: WebDriver;
  const test = shotTest("Catalogue des chambres", () => driver);

  beforeAll(() => {
    driver = buildDriver();
  });

  afterAll(async () => {
    await driver.quit();
  });

  test("affiche les chambres seedées sur la page d'accueil", async () => {
    const roomsPage = new RoomsPage(driver);
    await roomsPage.navigate();

    const names = await roomsPage.getRoomNames();
    expect(names).toContain("Salle Atlas");
    expect(names).toContain("Salle Orion");
    expect(names).toContain("Salle Lagon");
    expect(names).toContain("Salle Everest");
  });

  test("filtre par capacité minimale ne garde que les chambres assez grandes", async () => {
    const roomsPage = new RoomsPage(driver);
    await roomsPage.navigate();
    await roomsPage.filterByCapacity(10);

    const names = await roomsPage.getRoomNames();
    expect(names).toContain("Salle Everest");
    expect(names).not.toContain("Salle Lagon");
  });

  test("filtre par équipement ne garde que les chambres équipées", async () => {
    const roomsPage = new RoomsPage(driver);
    await roomsPage.navigate();
    await roomsPage.filterByEquipment("visioconference");

    const names = await roomsPage.getRoomNames();
    expect(names).toContain("Salle Orion");
    expect(names).toContain("Salle Everest");
    expect(names).not.toContain("Salle Lagon");
  });

  test("affiche un message quand aucune chambre ne correspond au filtre", async () => {
    const roomsPage = new RoomsPage(driver);
    await roomsPage.navigate();
    await roomsPage.filterByCapacity(999);

    expect(await roomsPage.isEmptyStateShown()).toBe(true);
  });

  test("cliquer sur « Réserver » ouvre le détail de la chambre", async () => {
    const roomsPage = new RoomsPage(driver);
    await roomsPage.navigate();
    await roomsPage.openRoomByName("Salle Orion");

    const roomDetailPage = new RoomDetailPage(driver);
    await roomDetailPage.waitForUrlToContain("/rooms/");
    expect(await roomDetailPage.getRoomName()).toBe("Salle Orion");
  });

  test("visiteur non connecté est invité à se connecter pour réserver", async () => {
    const roomDetailPage = new RoomDetailPage(driver);
    await roomDetailPage.navigate(2);

    expect(await roomDetailPage.isLoginPromptShown()).toBe(true);
  });
});
