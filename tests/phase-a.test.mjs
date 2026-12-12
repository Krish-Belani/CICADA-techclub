import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { instituteEmail, validIdentity } from "../functions/identity.mjs";
import {
  profiles,
  preparePhoto,
  normalize,
  validate,
  projection,
} from "../functions/api/profiles.mjs";
import api from "../functions/api/main.mjs";
import judge from "../functions/judge/main.mjs";
const address = "student@iimsambalpur.ac.in";
test("only the exact institute domain passes", () => {
  assert.equal(instituteEmail(address.toUpperCase()), true);
  for (const email of [
    "",
    "@iimsambalpur.ac.in",
    "x@sub.iimsambalpur.ac.in",
    address + ".org",
    "a@" + address,
    address + "\n",
    "a b@iimsambalpur.ac.in",
    "x@example.com",
    null,
  ])
    assert.equal(instituteEmail(email), false);
});
test("Google identity must match account, domain and session provider ID", () => {
  const identity = {
    provider: "google",
    providerUid: "123",
    providerEmail: address,
  };
  const account = { email: address.toUpperCase() };
  assert.equal(validIdentity(account, identity, [identity]), true);
  for (const change of [
    { providerEmail: "x@other.com" },
    { providerUid: "234" },
    { providerEmail: "y" + address },
  ])
    assert.equal(
      validIdentity(account, identity, [{ ...identity, ...change }]),
      false,
    );
});
test("API alone can enroll a verified member. Never accept email or roles from the body", async (t) => {
  let verified = false,
    email = address,
    team = false;
  const writes = [];
  process.env.APPWRITE_FUNCTION_API_ENDPOINT = "https://mock.invalid";
  t.mock.method(global, "fetch", async (url, opts) => {
    const path = new URL(url).pathname;
    if (path === "/account")
      return Response.json({
        $id: "qa",
        email,
        status: true,
        emailVerification: verified,
      });
    if (path === "/account/sessions/current")
      return Response.json({ provider: "email" });
    if (path === "/account/memberships")
      return Response.json({
        memberships: team
          ? [{ teamId: "verified-members", confirm: true }]
          : [],
      });
    if (path === "/teams/verified-members/memberships") {
      team = true;
      writes.push(JSON.parse(opts.body));
      return Response.json({});
    }
    throw Error(path);
  });
  const invoke = (fn, action) =>
    fn({
      req: {
        headers: { "x-appwrite-user-jwt": "mock" },
        bodyJson: {
          action,
          email: address,
          userId: "someone",
          roles: ["owner"],
          emailVerification: true,
        },
      },
      res: { json: (data, status = 200) => ({ data, status }) },
      error: () => {},
    });
  assert.equal((await invoke(api, "access")).status, 403);
  verified = true;
  email = "wrong@example.org";
  assert.equal((await invoke(api, "access")).status, 403);
  email = address;
  assert.equal((await invoke(judge, "access")).status, 403);
  assert.equal((await invoke(api, "myProfile")).status, 403);
  assert.equal(writes.length, 0);
  assert.deepEqual((await invoke(api, "access")).data, {
    verified: true,
    admin: false,
  });
  await invoke(api, "access");
  assert.deepEqual(writes, [{ userId: "qa", roles: ["member"] }]);
  verified = false;
  for (const fn of [api, judge])
    assert.equal((await invoke(fn, "activity")).status, 403);
});
test("profile privacy, older bios and links", () => {
  const p = validate({
    values: { roll: "secret", fullName: "Name", skills: "Python" },
    visibility: { skills: "members", fullName: "public" },
  });
  assert.equal(p.visibility.roll, "private");
  assert.deepEqual(projection(p), { fullName: "Name" });
  assert.deepEqual(projection(p, true), { fullName: "Name", skills: "Python" });
  const older = normalize({ body: JSON.stringify({ text: "old bio" }) });
  assert.equal(older.values.bio, "old bio");
  assert.deepEqual(projection(older, true), {});
  assert.throws(() => validate({ visibility: { roll: "all" } }));
  for (const github of [
    "javascript:hello",
    "https://fakegithub.com",
    "https://github.com.example.com",
  ])
    assert.throws(() => validate({ values: { github } }));
});
test("only one 512px WebP up to 1 MB is accepted", async () => {
  const img = sharp({
    create: { width: 512, height: 512, channels: 3, background: "orange" },
  });
  const data = await img.webp().toBuffer();
  assert.equal(
    (await sharp(await preparePhoto(data.toString("base64"))).metadata()).width,
    512,
  );
  for (const bad of [
    await img.png().toBuffer(),
    await img.resize(128).webp().toBuffer(),
    Buffer.alloc(1048577),
  ])
    await assert.rejects(preparePhoto(bad.toString("base64")));
});
test("photo ownership comes from session and both private fields and photos are withheld", async () => {
  const calls = [];
  const current = {
    body: JSON.stringify({
      visibility: { photo: "private" },
      photo: "own",
      values: {},
    }),
  };
  const get = async (table, key) => {
    calls.push([table, key]);
    return current;
  };
  await assert.rejects(
    profiles({
      uid: "other",
      get,
      input: { action: "photo", key: "owner", photo: "own" },
    }),
  );
  const save = async (table, kind, ref, body, key) => {
    calls.push([table, ref, key]);
    assert.equal(body.photo, "");
  };
  await profiles({
    uid: "owner",
    input: {
      action: "profile",
      key: "other",
      clearPhoto: true,
      values: { roll: "private" },
    },
    get,
    save,
    remove: async () => {},
    call: async (path, method) => calls.push([path, method]),
  });
  assert.deepEqual(calls.slice(-2), [
    ["profiles", "owner", "owner"],
    ["/storage/buckets/assets/files/own", "DELETE"],
  ]);
});
