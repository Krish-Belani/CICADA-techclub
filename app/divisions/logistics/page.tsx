import Logistics from "./Logistics";
import { Stage } from "./Stage";
export const metadata = {
  title: "Logistics & Operations · CICADA",
  description:
    "Explore the CICADA event calendar at IIM Sambalpur, register for workshops and hackathons, propose an event or join the volunteer team.",
};
export default function Page() {
  return (
    <Logistics>
      <Stage />
    </Logistics>
  );
}
