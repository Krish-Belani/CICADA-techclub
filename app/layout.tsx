import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";
import "./members.css";
export const metadata = {
  title: "CICADA — Technology & AI Club | IIM Sambalpur",
  description:
    "Explore student projects, coding challenges, divisions and events at IIM Sambalpur’s Technology & AI Club.",
  icons: { icon: "/mark.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
