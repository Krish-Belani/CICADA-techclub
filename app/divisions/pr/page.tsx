import Link from "next/link";
import Image from "next/image";
import {
  Download,
  ArrowUpRight,
  CalendarDays,
  FileText,
  Images,
  FileArchive,
} from "lucide-react";
import { MediaFeed } from "./MediaFeed";
import { PublicForms } from "./PublicForms";
import "./press.css";

export const metadata = {
  title: "PR & Media · CICADA",
  description:
    "News, event highlights, press materials and partnerships for CICADA, the student-led Technology & AI Club at IIM Sambalpur.",
};
function Pass() {
  return (
    <div className="pressArt" aria-hidden="true">
      <div className="pressOrbit" />
      <div className="passBack">
        <div />
        CICADA{" "}
        <span>
          <svg
            viewBox="0 0 100 100"
            width="100%"
            fill="none"
            stroke="currentColor"
            strokeWidth="11"
            strokeLinecap="round"
          >
            {[0, 30, 60, 90, 120, 150].map((deg) => (
              <path
                key={deg}
                transform={"rotate(" + deg + " 50 50)"}
                d="M50 7V93"
              />
            ))}
          </svg>
        </span>
        <i />
      </div>
      <div className="passFront">
        <div className="strap">
          <i />
        </div>
        <div className="passFace">
          <span className="notch" />
          <div className="clasp" />
          <div className="passHeading">
            <Image src="/mark.svg" alt="" width={28} height={24} />
            CICADA
          </div>
          <div className="passImage">
            <Image
              src="/emergence.webp"
              alt=""
              width={1536}
              height={1024}
              priority
              unoptimized
            />
          </div>
          <div className="passSub">IIM SAMBALPUR</div>
          <div className="passFoot">
            <b>MEDIA</b>
            <i />
          </div>
        </div>
      </div>
    </div>
  );
}
const palette = [
  ["Sunset orange", "#FF733E"],
  ["Deep sea blue", "#031526"],
  ["Foam white", "#F1F9FA"],
];
function Identity() {
  return (
    <section id="press" className="prSection prPair">
      <div>
        <small>Press kit</small>
        <h2>
          Club identity<em>.</em>
        </h2>
        <p>
          For event coverage, speaker introductions and partner announcements,
          credit us as CICADA, Technology &amp; AI Club at IIM Sambalpur.
        </p>
        <div className="assetList">
          {(
            [
              [
                FileText,
                "Club overview",
                "PDF · 1 page",
                "cicada-overview.pdf",
              ],
              [Images, "Club logo", "SVG", "cicada.svg"],
              [
                FileArchive,
                "Brand kit",
                "ZIP · SVG, PNG & guide",
                "cicada-brand.zip",
              ],
            ] as const
          ).map(([Icon, label, format, file]) => (
            <a key={file} download href={"/press/" + file}>
              <Icon size={20} />
              <strong>{label}</strong>
              <span>{format}</span>
              <Download size={17} />
            </a>
          ))}
        </div>
        <p className="prFine">
          The kit contains club artwork only. Use of the institute logo requires
          separate approval.
        </p>
      </div>
      <div>
        <div className="prMark">
          <Image src="/mark.svg" width={82} height={67} alt="" />
          <b>CICADA</b>
        </div>
        <div className="palette">
          {palette.map(([label, value]) => (
            <div key={value}>
              <div style={{ backgroundColor: value }} />
              <strong>{label}</strong>
              <span>{value}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export default function Page() {
  return (
    <main className="pressPage">
      <div className="prBar">
        <div className="pressWidth bar">
          <Link href="/" className="logo">
            <Image src="/mark.svg" width={46} height={38} alt="" />
            CICADA
          </Link>
          <div className="prNav">
            <a href="#press">Press kit</a>
            <a href="#partners">Partnerships</a>
            <a href="#contact">Contact</a>
          </div>
          <Link href="/divisions/logistics#calendar" className="btn">
            <CalendarDays size={17} />
            Event calendar
          </Link>
        </div>
      </div>
      <div className="prHero">
        <div className="pressWidth">
          <div className="pressCopy">
            <div className="kicker">
              <span />
              IIM Sambalpur
            </div>
            <h1>
              PR <em>&amp;</em> Media<em>.</em>
            </h1>
            <p>
              CICADA is the student-led Technology &amp; AI Club at IIM
              Sambalpur. We bring management students together to build
              projects, solve coding challenges and explore AI.
            </p>
            <div className="actions">
              <a
                href="/press/cicada-press.zip"
                className="btn primary"
                download
              >
                <Download size={18} />
                Download press kit
              </a>
              <a className="btn" href="#partners">
                Partner with us <ArrowUpRight size={17} />
              </a>
            </div>
          </div>
          <Pass />
        </div>
      </div>
      <div className="pressWidth">
        <MediaFeed>
          <Identity />
        </MediaFeed>
        <PublicForms />
        <div className="prFoot">
          <Link href="/">← CICADA home</Link>
          <a href="#press">Press kit ↑</a>
        </div>
      </div>
    </main>
  );
}
