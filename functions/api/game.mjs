import { hash, Invalid, field } from "../runtime.mjs";

// Only encrypted signaling data is stored.
export async function gameRoom({ uid, input, get, save, remove }) {
  const table = "competitions",
    { op } = input;
  const ref = field(input.ref, 64);
  if (!/^[a-f0-9]{64}$/.test(ref)) throw new Invalid("Invalid invitation.");
  const host = hash("game-host", ref);
  const packet = () => field(input.packet, 24000);
  const answerId = (id, ref) => hash("game-answer", id, ref);
  const missing = () => {
    throw new Invalid("Room unavailable. Ask for a fresh invite.");
  };
  if (op === "create") {
    const slot = hash("recent-game", uid);
    const prev = await get(table, slot, true);
    if (prev?.kind === "GameSlot") {
      if (Date.now() - JSON.parse(prev.body).time < 3000)
        throw new Invalid(
          "Please wait three seconds before creating another room.",
        );
      const old = hash("game-host", prev.ref);
      if ((await get(table, old, true))?.owner === uid) {
        await remove(table, old, true);
        await remove(table, answerId(old, prev.ref), true);
      }
    }
    await save(
      table,
      "GameOffer",
      ref,
      { until: Date.now() + 300000, packet: packet() },
      host,
    );
    await save(table, "GameSlot", ref, { time: Date.now() }, slot, true);
    return { created: true };
  }
  const id = host;
  const offer = await get(table, id, true);
  if (offer?.kind !== "GameOffer" || offer.ref !== ref) return missing();
  const data = JSON.parse(offer.body),
    reply = answerId(id, ref);
  if (op === "close" && offer.owner === uid) {
    await remove(table, reply, true);
    await remove(table, id, true);
    return { closed: true };
  }
  if (data.until <= Date.now()) return missing();
  if (op === "poll" && offer.owner === uid) {
    const row = await get(table, reply, true);
    return { packet: row ? JSON.parse(row.body).packet : null };
  }
  if (offer.owner === uid)
    throw new Invalid("Use a different member account to join.");
  if (op === "read") {
    if (await get(table, reply, true)) return missing();
    return { packet: data.packet };
  }
  if (op === "join") {
    await save(table, "GameAnswer", ref, { packet: packet() }, reply);
    return { joined: true };
  }
  return missing();
}
