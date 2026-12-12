# Architecture

The statically rendered Next.js App Router page presents the club identity and navigation. Its sections use stable home, about, divisions and events anchors. A native modal hosts the directory, projects, profile, contact, registration and administration views.

The landing page uses Manrope, Space Grotesk and IBM Plex Mono, locally bundled through Fontsource. The palette is sunset orange #FF733E, deep sea blue #031526 and foam white #F1F9FA. The hero combines an articulated Three.js cicada with a static WebP fallback, an SVG wave and Framer Motion. Reduced motion skips particle rendering.

## Trust boundaries

Account creation goes through the Next.js /api/access handler. It validates the institute domain and forwards the credentials to Appwrite without a privileged key. The browser signs in through Appwrite, then completes verification with an emailed code. Bootstrap requires the authenticated api function. Only api may add the current verified institute user to verified-members. Both functions check the active account, session provider, email, verification and confirmed team membership on protected requests. Administrative actions require the additional cicada-admins team.

The browser reads public content, scores and explicitly shared directory fields. Raw profiles, chat and personal history pass through the function gate. A content-free chat signal wakes the authenticated client, with polling as a fallback. Photos are cropped in the browser, decoded, validated and re-encoded in the function. Only public photos are directly readable. The function issues private or member photo bytes according to the owner’s visibility choice.

The standalone /code section loads Monaco from the site. Verified requests go through the existing judge function. Practice runs and contest programs execute via Judge0 CE. Tests are generated on the server or loaded from the private competitions table. No runner token, secret case output or private answer is returned in a submission result. Server time controls unlock and scoring. The bounded arithmetic parser remains for prior practice clients. [Competition controls and limits](PHASES_CDE.md).

## Content policy

Five editable divisions are starting suggestions. The user supplied no authorized roster, event dates, results, contact email or project claims. Empty states and the in-app contact form cover these gaps. Staff must verify content before publishing.


## Member pages

The shared club shell checks membership before mounting either /dashboard or /chat. Navigation and rooms reuse one Appwrite client. Read positions are private per account and room. The message view only acknowledges the latest message when the page is visible and scrolled to the bottom. Incoming pulses trigger debounced reads. Visible pages also refresh the message feed every 30 seconds and badge totals every 90 seconds. The chat page refreshes presence every 55 seconds.

The API returns a pseudonym and independent avatar seed. The client draws the avatar locally. A report preserves a message snapshot for review by cicada-admins. No member can write directly to the table. The API checks the team again on admin actions. Dashboard history is owner-scoped, profile progress contains counts only, and coding days follow Indian Standard Time.
