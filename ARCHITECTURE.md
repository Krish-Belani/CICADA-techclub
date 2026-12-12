# Architecture

The statically rendered Next.js App Router page presents the club identity and navigation. Its sections use stable home, about, divisions and events anchors. A native modal hosts the arena, directory, projects, student dashboard, contact, registration and administration views.

The landing page uses Manrope, Space Grotesk and IBM Plex Mono, locally bundled through Fontsource. The palette is sunset orange #FF733E, deep sea blue #031526 and foam white #F1F9FA. The hero combines a WebP render with a Three.js point cloud, an SVG wave and Framer Motion. Reduced motion skips particle rendering.

## Trust boundaries

Account creation goes through the Next.js /api/access handler. It validates the institute domain and forwards the credentials to Appwrite without a privileged key. The browser signs in through Appwrite, then completes verification with an emailed code. Bootstrap requires the authenticated api function. Only api may add the current verified institute user to verified-members. Both functions check the active account, session provider, email, verification and confirmed team membership on protected requests. Administrative actions require the additional cicada-admins team.

The browser reads public content, scores and explicitly shared directory fields. Raw profiles, chat and personal history pass through the function gate. A content-free chat signal wakes the authenticated client, with polling as a fallback. Photos are cropped in the browser, decoded, validated and re-encoded in the function. Only public photos are directly readable. The function issues private or member photo bytes according to the owner’s visibility choice.

The judge uses a bounded recursive-descent parser for arithmetic. It accepts two numeric variables, parentheses, unary minus and basic arithmetic. There is no dynamic code execution. Each challenge has twelve deterministic tests. The server retains attempts and upserts a public score per student, challenge and contest. These practice exercises are open source. Do not use them as private exam questions.

## Content policy

Four editable divisions are starting suggestions. The user supplied no authorized roster, event dates, results, contact email or project claims. Empty states and the in-app contact form cover these gaps. Staff must verify content before publishing.
