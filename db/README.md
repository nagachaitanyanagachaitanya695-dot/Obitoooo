# Database

Optional. Without `DATABASE_URL` the site works normally and inquiries go through WhatsApp.

- **Versions:** each change is a numbered file in `migrations/`. `npm run db:migrate` applies the new ones, `npm run db:status` lists them. Production deploys do this by themselves before building. Never edit a file that has been applied; add the next number.
- **Connections:** at most `DB_POOL_MAX` (default 5) per server instance. Use the provider's *pooled* URL for `DATABASE_URL`, and the direct one for `DATABASE_URL_UNPOOLED` (used only by migrations).
- **Read replicas:** put their URLs in `DATABASE_REPLICA_URLS`, separated by commas. Reads go there and fall back to the main database if a replica is down.

# Private console

Needs `ADMIN_PATH`, `ADMIN_USER`, `ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET` in Vercel. Make a new hash with
`echo -n 'new password' | npm run -s admin:hash`. None of these may be committed: this repository is public.
