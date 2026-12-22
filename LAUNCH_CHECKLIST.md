# Before anyone outside the family uses this

Not built now, on purpose. Do these before a public launch.

- [ ] **Under-18s.** India's DPDP Act 2023 asks for a parent's verifiable consent for children's data and limits tracking them. Get legal advice before allowing them.
- [ ] **Journal privacy.** Rows are private between users, but whoever runs the database can read them. Decide on encryption, or say so plainly.
- [ ] **Email.** Connect an SMTP provider, turn "Confirm email" back on, and test sign up and reset from a normal inbox.
- [ ] **Abuse.** Rate limits and a CAPTCHA on sign up, sign in and reset. Turn on leaked password protection.
- [ ] **Privacy policy and terms**, written for what the app really stores.
- [ ] **Backups.** Move to a paid database plan with daily backups, and practise a restore once.
- [ ] **No third-party analytics** on signed-in pages.
- [ ] **Security headers.** Cloudflare reads `out/_headers`. Check they arrive on the live address.
- [ ] **Let search engines in.** Set `LISTED` to true and `SITE_URL` to the real address in `src/lib/config.ts`, then build. Until then the site asks not to be listed.
- [ ] **Try it on a real iPhone.** Opening the sample for the first time took 20 seconds in the Safari engine used for testing.
- [ ] **Run the security tests against the real project**, with two real accounts.
