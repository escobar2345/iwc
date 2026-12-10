# Inter-Tertiary Writing Competition — IWC27

The public site for IWC: writers register, submit one poem or short story, readers vote, judges score, and the desk runs the event.

Without a database the site runs in **demo mode** on sample writers. That data stays in the browser and is labelled as a demo. To run the real competition, follow [SETUP.md](SETUP.md).

```bash
npm install
npm run dev
```

Open http://localhost:5173

Demo sign-in (password `demo1234`):

| Email | Role |
|---|---|
| ada@iwc.demo | Writer with a published poem |
| newwriter@iwc.demo | Writer with nothing submitted yet |
| reader@iwc.demo | Reader |
| judge@iwc.demo | Judge |
| admin@iwc.demo | Admin desk |

```bash
npm test
npm run build
```

Event wording (dates, theme, contact email) lives in `src/content/event.js`.
