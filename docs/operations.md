# Little Stars

A preschool website with a Three.js animation, a responsive public page and an owner editor at /admin. The hosted version uses Cloudflare Workers, D1 for page content and inquiries, and R2 for uploaded images. The Sites gateway signs in the owner. The server checks that the verified email matches the ADMIN_EMAIL secret for every admin operation. Keep the worker behind this trusted gateway.

## Local development

Use Node 24 or newer. Run npm ci, then npm run dev. Open http://127.0.0.1:5173/ and /admin. The loopback development server simulates an authenticated owner for testing. Set LOCAL_ADMIN_PASSWORD to require HTTP basic authentication with the username admin. Keep this server local. Development records and photos are stored in .local, separate from production.

## Build and test

Run npm run build then npm test. The build creates the self-contained Worker in dist/server/index.js, copies .openai/hosting.json when present and the drizzle migrations. Tests use an in-memory SQLite database and DOM event simulations. The deployed runtime uses DB and BUCKET bindings and the ADMIN_EMAIL secret.

## Before sharing

Use School details to confirm the phone, address and email. Replace the example content as needed. The Homepage editor accepts a direct HTTPS video URL or plays the included 3D bus animation. Under App & tours, leave app links empty for an email inquiry button, or enter the school's real app store links. Requests appear in the admin inbox. Change their status after following up with families. No automated email, payments or reservation confirmations are sent.
