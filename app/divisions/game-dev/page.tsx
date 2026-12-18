import Arcade from "./Arcade";
import "./arcade.css";
export const metadata = {
  title: "Game Development · CICADA",
  description:
    "Duel a friend in Batch Rumble, test your starts in F1 Lights Out and explore how both games work.",
};
export default function GamePage() {
  return <Arcade />;
}
