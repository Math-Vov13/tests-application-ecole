import { BASE_URL } from "./driver";

// SvelteKit's dev server compiles each route lazily on first request, which
// can take several seconds — enough to blow through a single test's wait
// budget. Hit every route once up front so that cost isn't charged to the
// first test that happens to touch it.
const routes = ["/", "/register", "/login", "/bookings", "/rooms/1"];

for (const route of routes) {
  try {
    await fetch(`${BASE_URL}${route}`);
  } catch {
    // Ignore — if the app truly isn't reachable, the real test run will fail loudly.
  }
}
