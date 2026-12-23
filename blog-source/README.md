# Evolve Earth blog source

Markdown masters for evolveearth.com/blog. Built with the shared global-blog engine
(Drive vault: global-blog-code-2026-12-19.zip): `php tools/qa.php` then `php tools/build-static.php`,
and the output for this domain is copied to `/blog` in this repo.
The deploy workflow serves `/blog/*` with feeds at `/blog/feed.xml`, `/blog/atom.xml`, `/blog/feed.json`.
Every post passes copywriting, a separate reviewer pass and the QA gate before it is built.
