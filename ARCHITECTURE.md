# Architecture

The statically rendered Next.js App Router page presents the club identity and navigation. Its sections use stable home, about, divisions and events anchors. A native modal hosts the arena, directory, projects, student dashboard, contact, registration and administration views.

The landing page uses Manrope, Space Grotesk and IBM Plex Mono, locally bundled through Fontsource. The palette is sunset orange #FF733E, deep sea blue #031526 and foam white #F1F9FA. The hero combines a WebP render with a Three.js point cloud, an SVG wave and Framer Motion. Reduced motion skips particle rendering.

## Trust boundaries

The browser sends email and password directly to Appwrite Auth. The browser SDK reads permitted rows and subscribes to content and chat updates. Channels share signed-in visibility. Chat refreshes periodically as a fallback. Students send writes to authenticated Appwrite Functions. The shared runtime resolves identity using the supplied Appwrite JWT and uses a short-lived function key for database operations. Administrative actions check confirmed membership of the administrator team under the caller’s own session.

The judge uses a bounded recursive-descent parser for arithmetic. It accepts two numeric variables, parentheses, unary minus and basic arithmetic. There is no dynamic code execution. Each challenge has twelve deterministic tests. The server retains attempts and upserts a public score per student, challenge and contest. These practice exercises are open source. Do not use them as private exam questions.

## Content policy

Four editable divisions are starting suggestions. The user supplied no authorized roster, event dates, results, contact email or project claims. Empty states and the in-app contact form cover these gaps. Staff must verify content before publishing.
