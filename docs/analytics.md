# Vercel measurement

The baseline had no SDK or mount and the public script returned 404. Dashboard status unknown. In Vercel select the production project, Analytics, Web Analytics, enable if available on the existing plan. Review [limits](https://vercel.com/docs/analytics/limits-and-pricing) and [custom events](https://vercel.com/docs/analytics/custom-events) before enabling PUBLIC_ANALYTICS_EVENTS=true and rebuilding. Default is pageviews only. No purchase required by the code.

Base injects once on production www indexable documents. Same-origin script and connect policies remain. In a clean browser inspect Network for one successful insights script and one view per full navigation, no CSP error or view on missing pages. Compare dashboard totals after ingestion. Test with blockers off in a separate test profile. Verify paths and UTM allowlist in payloads. Never include contact fields in URLs.

## Event definitions

Once per document and target. resume_view is HTML load, resume_download is a PDF click (intent only). github_click and linkedin_click are outbound profile or social interactions. project_open records case study loads and drawer openings. project_repository_click records GitHub repo paths, live_demo_click labeled demos. contact_click opens the contact path, email_click launches mail. article_open records a local article load or Medium link click. article_complete means the local end marker entered the viewport. film_start means desktop fresh frame past intro or phone playback. film_complete means reaching credits, including skips. scroll_50, scroll_75 and scroll_90 use scrollable distance. No claim of reading time or successful delivery.

Properties are target and referral. Test ?utm_source=linkedin&utm_medium=social&utm_campaign=launch. Allowlisted source overrides referrer. Group chatgpt, perplexity, claude, gemini and copilot as AI referrals, Google and Bing as search candidates, GitHub and LinkedIn as social. Missing data is direct or unknown. Internal navigation can lose acquisition source. Use provider entry reports for acquisition. Referrers cannot reliably distinguish AI answers within search or prove human visits. Keep verified crawler requests in host logs separately.

For the same time and segment divide unique visitors with project_open, resume_download or contact_click by eligible visitors for each conversion rate. For article completion divide unique local completions by unique local opens. If only event totals exist label ratios as events per view. Avoid summing overlapping audiences.

## Release verification boundaries

The production build does not enable custom events unless PUBLIC_ANALYTICS_EVENTS is true. The browser suite opts in solely for a locally intercepted SDK boundary. The attribution tests include social networks, major search and AI hostnames, direct, internal and lookalike origins. Referral labels on events describe the current document. They do not follow a visitor across pages. The script strips arbitrary query strings from its URL field, retaining only allowlisted UTM values. A missing referrer with no UTM is direct or unknown. UTMs can be spoofed. Inspect verified bot requests in Vercel logs and exclude synthetic test visits from conversion reporting where possible. No browser-side rule proves a human identity or reliably separates organic clicks from paid links on the same host.
