# Deploy on Vercel and connect haragam.dev

## 1. Publish the code

Run `npm run test:all`, then `/quiz`, commit, and publish `main` to GitHub yourself.

## 2. Create the project

1. On vercel.com, sign in with GitHub, then **Add New → Project** and import `haragam22/portfolio`.
2. Leave the build settings alone; `vercel.json` sets them.
3. Add the environment variable `PUBLIC_WEB3FORMS_KEY`, with the value from your local `.env`, for Production and Preview. Without it the build stops with a message.
4. Press **Deploy**, then open the `.vercel.app` address.

## 3. Connect the domain

1. In the project: **Settings → Domains**, add `haragam.dev`, and add `www.haragam.dev` redirecting to it.
2. Vercel shows the DNS records to create. At your registrar, delete any parking or old `A`, `AAAA` or `CNAME` records for `@` and `www`, then add exactly what Vercel shows:
   - `@`: an `A` record
   - `www`: a `CNAME` record (its value is unique to your project)
3. Keep `MX` and `TXT` records if you use email on the domain.
4. Wait until Vercel marks both as valid. The HTTPS certificate is automatic. Browsers open `.dev` addresses only over HTTPS, so a security warning before the certificate is ready is expected.

On 2026-12-27 `haragam.dev` pointed to `91.195.240.94`, which is not Vercel. That is the old `A` record to delete.

## 4. Tell the site its address

1. **Settings → Environment Variables**: add `SITE_URL` = `https://haragam.dev` for Production.
2. **Deployments → latest → Redeploy**. The address is written into the pages at build time, so this step is needed.

## 5. Check

```sh
curl -sI https://haragam.dev/ | grep -iE "HTTP|content-security|strict-transport"
curl -s https://haragam.dev/robots.txt
curl -sI https://haragam.dev/space | grep -iE "HTTP|location"
curl -sI https://www.haragam.dev/ | grep -iE "HTTP|location"
```

Expect 200 with both headers, your domain in the `Sitemap` line, a redirect to `/fly`, and a redirect to the bare domain. Then open the film, one Fly world, a case study and a résumé on a phone. If Web3Forms limits allowed domains, add the new one there.

## Afterwards

- Update the site link on GitHub, LinkedIn, Medium and the résumés, the `onrender.com` links in `README.md`, and the demo link in `content/projects/avyakt.md` (then rebuild the ML data, see `CLAUDE.md`).
- Keep Render running until the new domain works, then suspend it so there is one copy of the site.
- `Strict-Transport-Security` includes subdomains: anything you later host under the domain needs HTTPS.
- The film is about 22 MB per desktop visit. The Hobby plan includes 100 GB a month, roughly 4,500 such visits.
