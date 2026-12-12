import "./code.css";
export const metadata = {
  title: "CICADA Code · IIM Sambalpur",
  description:
    "Practice programming and compete in IIM Sambalpur coding rounds.",
};
export default function CodeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="cc">{children}</div>;
}
