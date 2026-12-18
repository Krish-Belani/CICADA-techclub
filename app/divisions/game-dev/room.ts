import { request } from "../../../lib/club";
import { maxHp, world, type World } from "./physics";
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function generate() {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(10)),
    (n) => alphabet[n % 32],
  ).join("");
}
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const encoder = new TextEncoder();
export type Status = "ready" | "playing" | "paused" | "finished";
export type Snapshot = { w: World; status: Status };
function valid(value: unknown, model: object) {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return Object.keys(model).every((k) => {
    const f = v[k];
    return (
      typeof f === typeof model[k as keyof typeof model] &&
      (typeof f !== "number" || (Number.isFinite(f) && Math.abs(f) < 5e9))
    );
  });
}
const schema = world();
function snapshot(msg: Snapshot) {
  return (
    msg &&
    ["ready", "playing", "paused", "finished"].includes(msg.status) &&
    valid(msg.w, schema) &&
    Array.isArray(msg.w.p) &&
    msg.w.p.length === 2 &&
    msg.w.p.every(
      (p) =>
        valid(p, schema.p[0]) &&
        [0, 1, 2].includes(p.weapon) &&
        [0, 1, 2].includes(p.move) &&
        Math.abs(p.x) < 600 &&
        Math.abs(p.z) < 600 &&
        Math.abs(p.y) < 400 &&
        p.hp >= 0 &&
        p.hp <= maxHp,
    )
  );
}
export function connect(
  code: string,
  host: boolean,
  cb: {
    waiting: () => void;
    open: () => void;
    fail: (s: string) => void;
    update: (s: Snapshot) => void;
    input: (n: number, weapon: number) => void;
    stats: (v: string) => void;
  },
) {
  let pc: RTCPeerConnection | undefined,
    ch: RTCDataChannel | undefined,
    dead = false,
    saved = false,
    ref = "",
    timer = 0,
    watch = 0;
  const call = (op: string, packet?: string) =>
    request({ action: "gameRoom", op, ref, packet });
  const clear = () => {
    if (saved) {
      saved = false;
      void call("close").catch(() => {});
    }
  };
  function close() {
    dead = true;
    clear();
    clearTimeout(watch);
    clearInterval(timer);
    ch?.close();
    pc?.close();
  }
  function fail(e: string) {
    if (dead) return;
    close();
    cb.fail(e);
  }
  function send(payload: object) {
    if (ch?.readyState === "open" && ch.bufferedAmount < 32000)
      ch.send(JSON.stringify(payload));
  }
  function wire(channel: RTCDataChannel) {
    ch = channel;
    ch.onmessage = (e) => {
      if (dead || typeof e.data !== "string" || e.data.length > 5000) return;
      try {
        const m = JSON.parse(e.data);
        if (host) {
          if (
            Number.isInteger(m.keys) &&
            m.keys >= 0 &&
            m.keys < 512 &&
            [0, 1, 2].includes(m.weapon)
          )
            cb.input(m.keys, m.weapon);
        } else if (snapshot(m)) cb.update(m);
      } catch {}
    };
    ch.onclose = () =>
      fail("Player disconnected. Create a new room to play again.");
    ch.onopen = () => {
      if (dead) return;
      clearTimeout(watch);
      clear();
      cb.open();
      let prev = 0;
      timer = window.setInterval(async () => {
        if (!pc || dead) return;
        const report = await pc.getStats().catch(() => null);
        report?.forEach((r) => {
          if (
            r.type === "candidate-pair" &&
            r.state === "succeeded" &&
            r.nominated
          ) {
            const bytes = r.bytesSent + r.bytesReceived;
            cb.stats(
              (report.get(r.localCandidateId)?.candidateType === "relay"
                ? "Relay"
                : "Direct P2P") +
                " · " +
                (prev ? Math.max(0, bytes - prev) : 0) +
                " B/s",
            );
            prev = bytes;
          }
        });
      }, 1000);
    };
  }
  async function start() {
    if (typeof RTCPeerConnection === "undefined")
      throw Error(
        "This browser does not support direct play. Use a WebRTC browser.",
      );
    if (!/^[A-HJ-NP-Z2-9]{10}$/.test(code))
      throw Error("Enter the 10 characters from your opponent’s room.");
    const digest = async (v: string) =>
      crypto.subtle.digest("SHA-256", encoder.encode(v + code));
    ref = Array.from(new Uint8Array(await digest("room:")), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    const key = await crypto.subtle.importKey(
      "raw",
      await digest("key:"),
      "AES-GCM",
      false,
      ["encrypt", "decrypt"],
    );
    async function seal(s: string) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        encoder.encode(s),
      );
      return btoa(String.fromCharCode(...iv, ...new Uint8Array(data)));
    }
    async function unseal(s: string) {
      const a = Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
      return new TextDecoder().decode(
        await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: a.slice(0, 12) },
          key,
          a.slice(12),
        ),
      );
    }
    if (dead) return;
    const peer = (pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    }));
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === "failed")
        fail("Direct connection failed. Try a different Wi-Fi or hotspot.");
    };
    const timeout = () => {
      if (ch?.readyState !== "open")
        watch = window.setTimeout(
          () => fail("Connection timed out. This Wi-Fi may block direct play."),
          22000,
        );
    };
    async function local() {
      await peer.setLocalDescription();
      for (
        let i = 0;
        i < 40 && !dead && peer.iceGatheringState !== "complete";
        i++
      )
        await sleep(100);
      const sdp = peer.localDescription!.sdp;
      if (!sdp.includes("a=candidate:"))
        throw Error("No direct network route. Try another browser or network.");
      return seal(sdp);
    }
    if (host) {
      wire(peer.createDataChannel("rumble"));
      const packet = await local();
      if (dead) return;
      await call("create", packet);
      saved = true;
      if (dead) {
        clear();
        return;
      }
      cb.waiting();
      const until = Date.now() + 300000;
      while (!dead && Date.now() < until) {
        await sleep(2100);
        if (dead) return;
        const reply = await call("poll");
        if (reply.packet) {
          timeout();
          await peer.setRemoteDescription({
            type: "answer",
            sdp: await unseal(reply.packet),
          });
          return;
        }
      }
      fail("Room expired. Create another room.");
    } else {
      peer.ondatachannel = (e) => wire(e.channel);
      const offer = await call("read");
      await peer.setRemoteDescription({
        type: "offer",
        sdp: await unseal(offer.packet),
      });
      const answer = await local();
      if (!dead) {
        await call("join", answer);
        timeout();
      }
    }
  }
  start().catch((e) =>
    fail(
      e.message?.includes("registered")
        ? "Room already taken."
        : e.message || "Connection failed.",
    ),
  );
  return { send, close };
}
