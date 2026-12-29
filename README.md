# SentinelDrone AI
`npm install && npm run dev` · tests: `npm test` · deploy: push to GitHub and import in Vercel.
Optional env: `GEMINI_API_KEY` (and `GEMINI_MODEL`). Without it, Q&A uses the local engine.

Limits: frames are simulated text; parsing is keyword-based; vehicles are matched by colour and type, not identity.
