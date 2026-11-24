# Spell

## Vocabulary dictionary

Spell's shared vocabulary library is organized by themes. Teachers search Merriam-Webster's Learner's Dictionary when adding individual words and choose the meaning that fits. Expressions, idioms, and phrasal verbs can be added manually with a teacher-written meaning and example. Students browse only the vocabulary curated by their teacher.

Saved vocabulary meanings supply the words and clues used in student challenges. Challenge rounds keep a snapshot of their selected entries so a later edit does not change an active invitation.

To enable dictionary lookups, request an API key for the Learner's Dictionary and set `MERRIAM_WEBSTER_LEARNERS_API_KEY` in your local `.env` file and in the production service's environment variables. Keep the key private and do not commit `.env`.

Dictionary lookups happen when a teacher searches for a word. Spell saves the selected meaning with that vocabulary entry, so learners can read it in Spell and challenges can reuse it without another dictionary request. The learner entry credits Merriam-Webster's Learner's Dictionary.

The free non-commercial terms currently limit use to 1,000 queries per day for this reference. They also restrict automated or recorded queries unless Merriam-Webster approves them in writing. Confirm that this on-demand website integration is permitted before configuring a production API key. See [Merriam-Webster API terms](https://dictionaryapi.com/info/terms-of-service).
