# Maariteal Inbox

Run `node test.mjs` here for in-memory checks. Deploy the inbox directory only on a Workers Free account with SQLite Durable Objects using `npx wrangler deploy`. No DNS changes required. Keep this directory outside public.

Use Worker secrets for ADMIN_KEY (password manager generated random 48-character ASCII string), BOT_TOKEN (dedicated BotFather bot) and CHAT_ID (owner private numeric chat after Start). Never commit credentials. The admin page is at the Worker root. Lock it after use.

Verify an anonymous admin request fails, save a synthetic enquiry from the production origin, verify the private message and delete the test entry. Only then set endpoint in public/contact.js to the verified HTTPS Worker URL ending in /contact. An empty endpoint restores email draft mode. Check all four translations and the site's privacy notice before rollout.

The inbox is intended for low volume. Review retention manually and delete old records. Limits are five submissions per IP per UTC hour and sixty total per hour. Alerts retry up to five attempts. A failed alert does not erase the enquiry.
