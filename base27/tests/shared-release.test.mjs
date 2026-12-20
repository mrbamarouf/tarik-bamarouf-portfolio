import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { projectCatalog } from "../../shared/projectCatalog.ts";

test("the shared catalogue preserves every imported resolution, with no client glob", () => {
  for (const classic of [true,false]) {
    const folder = "../base" + (classic ? 26 : 27) + "/src/lib";
    const file = folder + "/projectImages.ts";
    const source = readFileSync(file, "utf8");
    const { code } = projectCatalog(classic).transform(source,file);
    const imports = [...code.matchAll(/import pic\d+ from "([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(imports).size,743);
    for (const image of imports) assert(readFileSync(folder+"/"+image).length > 0);
    assert.equal(code.match(/"\/kayan\//g)?.length ?? 0, classic ? 8 : 0);
    assert(!code.includes("import.meta.glob"));
  }
});

test("arrival stream contains all unchanged exterior maps and no interior payload", () => {
  const pack = JSON.parse(readFileSync("src/components/city/housePack.json","utf8"));
  const body = readFileSync("public"+pack.url);
  assert(pack.url.includes(createHash("sha256").update(body).digest("hex").slice(0,16)));
  let offset = 0, originals = 0;
  for (const [url,size,mime,preview] of pack.entries) {
    assert(!url.includes("stained-glass"));
    const raw = body.subarray(offset,offset+size);
    assert.equal(mime,"image/webp");
    assert.equal(raw.toString("ascii",8,12),"WEBP");
    if(!preview) {
      assert(raw.equals(readFileSync("public"+url)),url);
      originals++;
    }
    offset+=size;
  }
  assert.equal(offset,body.length);
  assert.equal(originals,8);
  assert.equal(new Set(pack.entries.map(e=>e[0])).size,15);
});
