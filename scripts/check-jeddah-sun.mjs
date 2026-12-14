// Run with Node 22.18+ or Node 24 using node --test scripts/check-jeddah-sun.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { isNight, jeddahSun } from "../src/components/city/sun.ts";

test("the local day in Jeddah starts at 21:00 UTC", () => {
  const june = jeddahSun(new Date("2027-06-21T12:00:00Z"));
  assert.deepEqual(jeddahSun(new Date("2027-06-20T21:00:00Z")), june);
  assert.notDeepEqual(jeddahSun(new Date("2027-06-20T20:59:59Z")), june);
  const winter = jeddahSun(new Date("2027-12-21T12:00:00Z"));
  assert.ok(june.sunset - june.sunrise > winter.sunset - winter.sunrise + 7200000);
});

test("auto changes at both solar boundaries across the entire year", () => {
  for (let day = 0; day < 365; day++) {
    const now = new Date(Date.UTC(2027, 0, 1 + day, 9));
    const { sunrise, sunset } = jeddahSun(now);
    assert.ok(sunrise < now.getTime() && sunset > now.getTime());
    assert.equal(isNight(new Date(sunrise - 1)), true);
    assert.equal(isNight(new Date(sunrise)), false);
    assert.equal(isNight(new Date(sunset - 1)), false);
    assert.equal(isNight(new Date(sunset)), true);
  }
});
