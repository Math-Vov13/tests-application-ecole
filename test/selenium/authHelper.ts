import type { WebDriver } from "selenium-webdriver";
import { RegisterPage } from "./pages/RegisterPage";
import { NavBar } from "./pages/NavBar";
import { uniqueEmail } from "./driver";

export interface TestUser {
  username: string;
  email: string;
  password: string;
}

/** Registers (and thus logs in) a fresh, unique user through the real UI. */
export async function registerFreshUser(driver: WebDriver): Promise<TestUser> {
  const stamp = Date.now();
  const user: TestUser = {
    username: `sel${stamp}`,
    email: uniqueEmail("sel"),
    password: "password123",
  };

  const registerPage = new RegisterPage(driver);
  await registerPage.navigate();
  await registerPage.register(user.username, user.email, user.password);
  await new NavBar(driver).waitUntilLoggedIn();

  return user;
}
