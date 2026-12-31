# The closet lives in files, and only feedback lives in the database

Items, Outfits and Gaps are JSON files in this repo. Postgres holds only what the owner does in the app: Verdicts, Wears and Builds. The app has no LLM.

The owner adds clothes through Codex and gets Outfits styled in a chat with an AI assistant. Both work directly on files, so files are the simplest place for that content, and git keeps its history. Feedback comes from a phone, so it needs a hosted store that the assistant can also read when styling the next batch.

The cost is that a new styled Outfit reaches the phone only after a push. The phone can still mix and match in Build at any time.
