# Little Stars

**[View live demo ↗](https://claritisoftek.github.io/little-stars/)** · [Admin preview](https://claritisoftek.github.io/little-stars/admin/)

The GitHub Pages demo runs in your browser. Try the classroom gallery, bus animation and sample tour request. The admin preview is a screenshot. No forms send personal details to a server.

A preschool website that takes parents from exploring the classroom to requesting a tour. Staff can update the site and manage inquiries in the same application.

**Node.js 24 · JavaScript · Three.js · Cloudflare Workers · D1 · R2**

![Little Stars homepage](docs/preview.jpg)

[Mobile view](docs/mobile.jpg) · [Admin panel](docs/admin.jpg) · [License](LICENSE)

## Try it locally

Use Node.js 24.2 or later with npm.

```sh
npm ci
npm run dev
```

Open [the homepage](http://127.0.0.1:5173/) and [the editor](http://127.0.0.1:5173/admin). Local development simulates an owner on the loopback interface. Keep the server on your own machine and use sample data only.

1. Open a program to see the age range and classroom activities.
2. Request a tour with fictional contact details.
3. Visit the staff inbox at `/admin` and change the inquiry status. Update a program description and reload the homepage.

## How it works

The school bus scene lives in [motion.js](motion.js). It is bundled separately from the content editor. The [request handler](server.js) validates the application and stores it in D1, where staff can follow up. Tour requests require manual confirmation.

Local SQLite data and uploads stay in `.local/`. To require a local password, set `LOCAL_ADMIN_PASSWORD` and use the username `admin`. Run `npm run build` followed by `npm test` to test the packaged Worker with a temporary database.

## Hosting

The build writes `dist/server/index.js`. The hosted version expects a trusted Sites gateway that authenticates users and replaces the identity header. Keep the Worker behind that gateway. Bind D1 as `DB` and R2 as `BUCKET`, apply the [migrations](drizzle/) and set the private `ADMIN_EMAIL` binding in the hosting environment.

For Sites deployments, copy [hosting.example.json](hosting.example.json) to `.openai/hosting.json` and set your own project ID before building. Local builds work without that file. See [operator notes](docs/operations.md) for more details.

## Build the Pages demo

Run `npm ci` and `npm run pages` with Node.js 24.2 or newer. Serve `dist/pages/` through a local HTTP server to preview the site. The `gh-pages` branch holds the published static files. The full application and its backend remain on `main`.

## License

Copyright © 2026 claritisoftek. The original application code is licensed under the [GNU General Public License](LICENSE), version 3 or any later version (`GPL-3.0-or-later`). It is provided without warranty.

Three.js and the bundled fonts retain their own licenses. See the [third-party notices](licenses/). The illustrations and product imagery were generated for this portfolio demonstration.
