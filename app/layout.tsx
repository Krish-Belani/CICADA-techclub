import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";
import "./members.css";
import "./navigation.css";
import NavigationEffects from "./NavigationEffects";
export const metadata = {
  title: "CICADA — Technology & AI Club | IIM Sambalpur",
  description:
    "Explore student projects, coding challenges, divisions and events at IIM Sambalpur’s Technology & AI Club.",
  icons: { icon: "/mark.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(location.pathname==='/'&&!location.search&&!location.hash&&!sessionStorage.getItem('cicada.intro')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){sessionStorage.setItem('cicada.intro','1');document.documentElement.dataset.intro='1';const skip=()=>{document.documentElement.removeAttribute('data-intro');document.removeEventListener('click',press,true);document.removeEventListener('keydown',press,true)};const press=e=>{if(e.key==='Escape'||e.target.closest?.('.opening button'))skip()};document.addEventListener('click',press,true);document.addEventListener('keydown',press,true);setTimeout(skip,3700)}}catch{}`,
          }}
        />
      </head>
      <body>
        <NavigationEffects />
        {children}
      </body>
    </html>
  );
}
