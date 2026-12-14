import { MOBILE_E2E_CASES } from "./testCatalog.mjs";

describe("GlowTics Mobile App — End-to-End Appium Suite", function () {
  this.timeout(120000);

  for (const tc of MOBILE_E2E_CASES) {
    it(`${tc.testId} [${tc.module}]: ${tc.name}`, async () => {
      await tc.run(browser);
    });
  }
});
