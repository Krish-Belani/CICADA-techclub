# Club Arcade

Visit /divisions/game-dev from the division list or Game Development in Orbit. The arcade uses the existing CICADA typography and colour tokens. The renders use original scenery, procedural armour and WebGL 2. The two background images live in public/arcade. No outside game assets or online game service accounts are needed for local play.

## Batch Rumble

Pick a katana for speed, a greatsword for power or a spear for reach. The camera locks onto the other fighter. W/S close and open distance, A/D circle, Space jumps, left Shift dodges in the held direction, F and G attack, and H guards. Guard within five steps of impact to parry. Both fighters start with 200 HP. A ground dodge takes 14 physics steps and needs 42 steps between starts. Your fighter tucks in but remains vulnerable to contact. The thin line below health refills when dash is ready. Escape pauses and resumes. All controls have touch equivalents.

Local player two uses arrows, Enter, right Shift and J/K/L. In an online room each player uses the first keyboard layout on their own device. Finish a round by knockout or lead on health at 90 seconds. Ties are draws.

1. Both members sign in to CICADA. In Online, the first player selects Create room and privately shares the displayed code.
2. The other member enters the code in Online and selects Join room. Invitations expire after five minutes and admit a single different account. Both players can choose a weapon before the host starts.
3. Keep the host tab active. The host starts, pauses and rematches. Use Leave room to exit. A lost connection needs a new code.

Appwrite api authenticates membership, stores encrypted session descriptions and claims the guest seat. The random code stays with the players. SHA-256 derives separate room references and AES-GCM keys. WebRTC uses Google STUN to discover a direct path. Players can see network addresses at the transport layer. There is no TURN relay. Firewalls and restrictive NAT configurations may prevent a match. The host runs simulation and sends snapshots. Guest controls are sent on change and periodically refreshed. This is unranked practice, with no trusted result submission.

## Learning and interactions

F1 Lights Out is a solo start exercise. The active control accepts pointer down, Space and Enter. Its practice API accepts no writes. Reaction times are estimates and include device effects. The current page keeps the last 50 valid attempts.

Edit lesson text, analogies, glossary, career links, quiz answers and the starter in content/gamedev-explainers.ts. Open How this works then Show me in the game. Dev mode highlights one system at a time. Back to lesson restores keyboard focus. Timing, reach and simulated lag controls are offline experiments. The Elo calculator and batch matrix are examples. No club standings are read or updated.

The segmented tab glides, small switches stretch, the timer rolls and copy buttons confirm success. Existing navigation keeps its own transitions. Precision game controls stay anchored. There are no destructive lists, social reactions or theme switches on this page. Reduced motion removes cosmetic motion, camera shake, and sparks. Audio starts off.

## Checks

Run npm run lint, npx tsc --noEmit, npm test and npm run build. With a local server on port 3211, run node tests/arcade-ui.mjs. BASE and CHROME override the site origin and Chromium executable. The two-client test in tests/arcade-browser.mjs uses fixture member records and requires WebRTC connectivity between browser contexts. Test genuine production access with two different approved accounts. Check wrong codes, full rooms, disconnect, rematch, different weapons and both screens after a strike. Do not use student credentials in test fixtures.
