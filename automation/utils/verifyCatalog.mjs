import { generateTestCatalog, MODULE_ORDER } from "./testCatalog.mjs";

const catalog = generateTestCatalog();
const counts = {};
for (const mod of MODULE_ORDER) counts[mod] = 0;
for (const tc of catalog) counts[tc.module] = (counts[tc.module] || 0) + 1;

console.log(`Total Test Cases: ${catalog.length}`);
for (const mod of MODULE_ORDER) {
  console.log(`  ${mod}: ${counts[mod]}`);
}
if (catalog.length < 400) {
  console.error(`Expected >= 400 test cases, found ${catalog.length}`);
  process.exit(1);
}
