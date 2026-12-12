import Link from "next/link";
import { CodeXml, CalendarDays, MessagesSquare, Trophy } from "lucide-react";
import "../../code/code.css";
export default function Coding() {
  return (
    <main className="cc divisionC">
      <div className="ccWrap">
        <Link className="logo" href="/#divisions">
          ← CICADA
        </Link>
        <div className="sunC">
          <Skyline />
          <small>Club division</small>
          <h1>
            Competitive Coding
            <br />
            &amp; Hackathons
          </h1>
          <p>
            Practice a problem, enter a timed round or build a project with a
            team.
          </p>
        </div>
        <div className="boxC toolsC">
          <Link className="btn primary" href="/code">
            <CodeXml />
            Open CICADA Code
          </Link>
          <Link className="btn" href="/code?view=contests">
            <Trophy />
            Competitions
          </Link>
          <Link className="btn" href="/?filter=hackathons#events">
            <CalendarDays />
            Browse hackathons
          </Link>
          <Link className="btn" href="/chat?room=coding">
            <MessagesSquare />
            Division chat
          </Link>
        </div>
      </div>
    </main>
  );
}
import { Skyline } from "../../code/Skyline";
