"use client";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Swords, Flag, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import Duel from "./Duel";
import Lights from "./Lights";
export default function Arcade() {
  const [race, set] = useState(false);
  return (
    <main className="arcade">
      <nav>
        <Link href="/" className="brandArc">
          <Image src="/mark.svg" width={34} height={34} alt="" />
          CICADA
        </Link>
        <Link href="/#divisions">
          <ArrowLeft size={15} /> Divisions
        </Link>
        <Link href="/divisions/coding">
          Coding <ArrowUpRight size={15} />
        </Link>
      </nav>
      <header>
        <div>
          <small>GAME DEVELOPMENT</small>
          <h1>
            Club Arcade<span>.</span>
          </h1>
        </div>
        <div className="gameTabs" data-race={race}>
          <button aria-pressed={!race} onClick={() => set(false)}>
            <Swords />
            Batch Rumble
          </button>
          <button aria-pressed={race} onClick={() => set(true)}>
            <Flag />
            F1 Lights Out
          </button>
        </div>
      </header>
      {race ? <Lights /> : <Duel />}
    </main>
  );
}
