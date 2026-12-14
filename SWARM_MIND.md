# Swarm Mind · AI & Data Science

[Student lab](https://cicada-iim-sambalpur.vercel.app/divisions/ai) · [Lead desk](https://cicada-iim-sambalpur.vercel.app/divisions/ai#lead) · [Complete source](https://github.com/Krish-Belani/CICADA-techclub/archive/refs/heads/main.zip)

## Using the lab

1. Start with 20 taps. Before each tap the predictor counts earlier choices after matching sequences of up to three taps. Ties try shorter histories and ultimately default to left. All taps stay on this page.
2. In Feed It, pick a category before drawing. The first stroke starts 20 seconds. Space toggles the keyboard pen and the arrows move it. Institute members can opt in, submit, review their drawings and delete them. New drawings are pending. Two independent votes settle a label if they agree. Split cases accept further votes with reasons. Reports hide a drawing for lead review. Only accepted work contributes to the pseudonymous rankings.
3. In Open the Brain, record examples for at least two classes or use a published training set. With three examples per class, one of each is held out for local validation. Fit a dense network on the CPU with TensorFlow.js. The loss chart tracks each epoch. The heat map removes one pixel at a time and measures the drop in the winning score. The filters show four first-layer weight maps.
4. In Stranger Test, start with only your drawings. Hand a friend the device, have them select a label and draw it, then test. Record the new style, retrain and test on another fresh example.
5. In Sabotage, two teams share a device. Use three or more examples per class. Red changes up to five labels in a local copy. Blue reads the confusion matrix and guesses the target. Predict a sketch and try changing its prediction with extra strokes. Reset discards the copy.
6. In Magic Wand, trace distinct gestures for Dawn, Rain and Fireflies. The pad captures touch, pen, mouse or keyboard input. The model uses 24 resampled positions relative to the start and scaled by path length. Draw another stroke and cast the spell.
7. Click the guide on each stage for a 30-second exercise. Expand the explanation for a Python example and quiz. Verified members get 15 Campus XP once per perfect stage quiz and one badge, up to 90 XP. Guest practice earns no XP.

## Hosting

- Sign in with your verified club account. The lead desk is available from the lab and Admin Operations for administrators or confirmed members of verified-members with the ai-lead role. Existing admins can assign that role through Appwrite Teams. Keep the member's other roles. This release grants no one new access.
- Edit two to six object or scene prompts and the quizzes in the desk. Never ask for real people. Renamed prompts are new classes. Publish a matching model after changing categories.
- Training requires at least 50 distinct approved raster images in every category, including at least 30 training and three locked test images. A deterministic hash of each packed image locks approximately 20% to testing across versions. Each class uses up to 80 training images and 20 test images. Test images are passed without labels to the lead's browser. The API compares returned predictions to the locked labels and rejects changed dataset signatures. The lead's browser is trusted to run the supplied training code. Scores from different versions may use different samples.
- Train new molt runs 20 epochs in the lead's browser. Review the comparison, then publish. The active pointer changes only after both JSON files and the version record have been written. Restore a previous version from the timeline. The public download through swarmBundle includes the weights and anonymous packed training images. The API excludes removed or reported examples even on rollback. Previous downloads cannot be recalled. Existing weights do not unlearn an example until retrained.
- For Showdown Night, have members open the lab and select Showdown Night on their phones. Project the lead's screen. Start a round, keep it open, and allow the six-second countdown. An approved sketch is revealed over 20 seconds. The artist sits out. Players guess once. With a matching active model the lead browser uses the halfway sketch to enter a machine guess. Without a model the race is human-only. Correct guesses rank by server receipt time. Network latency counts. Each viewer subscribes to one Appwrite table and recovers from missed updates every 12 seconds. Keep workshops below 250 connections including other club traffic. Pilot with a small group first.

## Setup and test checklist

1. Use Node 24, run `npm ci` and keep the existing Next.js and Appwrite settings. Read [Phase A](PHASE_A.md) and [database setup](DATABASE_SCHEMA.md). Swarm uses the existing cicada database, assets bucket and api function. No GPU, paid model endpoint or new service is needed.
2. Apply the four private tables documented in the schema. Package from functions with `tar --exclude=node_modules -czf ../api.tgz runtime.mjs identity.mjs api`. Deploy to the existing api function with Node 22 and entrypoint api/main.mjs, preserving existing permissions, build command and scopes. Leave judge unchanged. Include functions/api/pixels.mjs in frontend builds.
3. Run `npm run lint`, `npm test`, `npx tsc --noEmit`, `npm run build`, then `npm start`. With Chromium installed, run `BASE_URL=http://localhost:3000 node tests/swarm-browser.mjs`. It intercepts Appwrite with isolated fixtures and never seeds production.
4. Publish the Next.js project through Vercel. Verify the guest lab and login using the production domain.
5. Check the following before holding a large workshop.

- [ ] Play a predictable round and check the displayed count. Test keyboard, touch and reduced motion.
- [ ] Submit with consent. Confirm self-votes and duplicate votes fail. Split two votes, add a reason, break the tie and verify ranking.
- [ ] Report a sketch. Check that it disappears from the next download. Review it, then delete it from the owner's account.
- [ ] Run both private and shared training. Check that sabotage leaves shared data unchanged.
- [ ] Train a candidate, publish, re-open in another browser and roll back. Try to publish as a normal member and verify denial.
- [ ] Complete a quiz twice and check for only one award. Run a timed race across two accounts and verify that late guesses are rejected.
