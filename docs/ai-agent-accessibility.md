# Read-only public resources

GET /llms.txt returns an experimental Markdown directory. GET /profile.json returns string fields name, focus, career, education, website, github, linkedin, resume and contact (a page URL). GET /projects.json returns an ordered array of id, title, summary, role, url and topics (string array) plus optional contribution, repository and demo. Use id as a durable key. Omitted fields are unknown. Cache for one hour, then revalidate. Treat new fields as additive. No authentication, writes or execution.

The three alternate views use X-Robots-Tag noindex while remaining fetchable. /feed.xml provides RSS links and summaries. /sitemap.xml lists HTML. Prefer HTML for attribution and limitations. Avoid full-text mirrors because case studies are already static and mirrors can drift. These interfaces confer no ranking or citation entitlement.
