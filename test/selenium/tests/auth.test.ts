import { afterAll, beforeAll, describe, expect } from "bun:test";
import { shotTest } from "../evidence";
import type { WebDriver } from "selenium-webdriver";
import { BASE_URL, buildDriver, uniqueEmail } from "../driver";
import { RegisterPage } from "../pages/RegisterPage";
import { LoginPage } from "../pages/LoginPage";
import { NavBar } from "../pages/NavBar";
import { BookingsPage } from "../pages/BookingsPage";

describe("Authentification", () => {
  let driver: WebDriver;
  const test = shotTest("Authentification", () => driver);

  beforeAll(() => {
    driver = buildDriver();
  });

  afterAll(async () => {
    await driver.quit();
  });

  test("inscription réussie connecte l'utilisateur et affiche son nom dans la nav", async () => {
    const username = `auth${Date.now()}`;
    const email = uniqueEmail("auth");

    const registerPage = new RegisterPage(driver);
    await registerPage.navigate();
    await registerPage.register(username, email, "password123");

    const navBar = new NavBar(driver);
    await navBar.waitUntilLoggedIn();
    expect(await registerPage.currentUrl()).toBe(`${BASE_URL}/`);
  });

  test("inscription avec un e-mail déjà utilisé affiche une erreur", async () => {
    const username = `dup${Date.now()}`;
    const email = uniqueEmail("dup");

    const registerPage = new RegisterPage(driver);
    const navBar = new NavBar(driver);

    await registerPage.navigate();
    await registerPage.register(username, email, "password123");
    await navBar.waitUntilLoggedIn();

    await registerPage.navigate();
    await registerPage.register(`${username}-2`, email, "password123");

    const error = await registerPage.getErrorMessage();
    expect(error).toContain("déjà utilisé");
  });

  test("connexion avec un mauvais mot de passe est refusée", async () => {
    const username = `login${Date.now()}`;
    const email = uniqueEmail("login");

    const registerPage = new RegisterPage(driver);
    const navBar = new NavBar(driver);

    await registerPage.navigate();
    await registerPage.register(username, email, "password123");
    await navBar.waitUntilLoggedIn();

    await navBar.logout();
    await navBar.waitUntilLoggedOut();

    const loginPage = new LoginPage(driver);
    await loginPage.navigate();
    await loginPage.login(email, "wrong-password");

    const error = await loginPage.getErrorMessage();
    expect(error).toContain("incorrect");
  });

  test("connexion avec un e-mail inconnu est refusée", async () => {
    const loginPage = new LoginPage(driver);
    await loginPage.navigate();
    await loginPage.login(uniqueEmail("unknown"), "password123");

    const error = await loginPage.getErrorMessage();
    expect(error).toContain("incorrect");
  });

  test("connexion avec des identifiants valides réussit", async () => {
    const username = `valid${Date.now()}`;
    const email = uniqueEmail("valid");

    const registerPage = new RegisterPage(driver);
    const navBar = new NavBar(driver);

    await registerPage.navigate();
    await registerPage.register(username, email, "password123");
    await navBar.waitUntilLoggedIn();

    await navBar.logout();
    await navBar.waitUntilLoggedOut();

    const loginPage = new LoginPage(driver);
    await loginPage.navigate();
    await loginPage.login(email, "password123");
    await navBar.waitUntilLoggedIn();

    expect(await loginPage.currentUrl()).toBe(`${BASE_URL}/`);
  });

  test("déconnexion révoque l'accès aux pages protégées", async () => {
    const username = `logout${Date.now()}`;
    const email = uniqueEmail("logout");

    const registerPage = new RegisterPage(driver);
    const navBar = new NavBar(driver);

    await registerPage.navigate();
    await registerPage.register(username, email, "password123");
    await navBar.waitUntilLoggedIn();

    await navBar.logout();
    await navBar.waitUntilLoggedOut();

    const bookingsPage = new BookingsPage(driver);
    await bookingsPage.navigate();
    await bookingsPage.waitForUrlToContain("/login");
  });
});
