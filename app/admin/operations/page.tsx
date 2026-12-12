import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import Operations from "./Operations";
import "./operations.css";

export const metadata = {
  title: "Club operations · CICADA",
  robots: { index: false },
};
export default function Page() {
  return (
    <main className="ops">
      <div className="opsTop">
        <div className="opsWidth bar">
          <Link href="/" className="logo">
            <Image src="/mark.svg" width={46} height={38} alt="" />
            CICADA
          </Link>
          <Link className="flex items-center gap-2" href="/dashboard">
            <ArrowLeft size={17} />
            Dashboard
          </Link>
        </div>
      </div>
      <div className="opsWidth">
        <div className="opsHero">
          <div className="kicker">
            <span />
            Administration
          </div>
          <h1>
            Club operations<em>.</em>
          </h1>
        </div>
        <Operations />
      </div>
    </main>
  );
}
