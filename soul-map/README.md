# Evolve Earth 0 to 8

One page per center, 00 to 08. The address is the mirror: `/04/35825` is a heart with one digit per element
(earth, water, fire, wind, space). 0 is asleep, 5 is balanced, 9 is blinded.

| Want to change | Edit | Then |
|---|---|---|
| The 135 readings | `src/readings.txt` | `php soul-map/build.php` |
| The feed cards | `src/items.txt` | same |
| Names, questions, buttons, order of elements shown | `src/config.php` | same |
| The scale, or which element is which digit | `RULES` in `address.js` and the constants in `lib/SoulMap.php` | same, then `node soul-map/tests/parity.mjs` |

`00/` to `08/`, `soul-map/data.js` and `404.html` are written by the build. Don't edit them by hand.

A person's own numbers sit after a `#`, which browsers never send. Their random ID stays in their browser and is never in an address.
A shared address is a plain path and shows only the numbers in it.

GitHub Pages: works as it is. A PHP host: copy `src/htaccess-for-php-host.txt` into `.htaccess` and `index.php` answers each address itself.
Cloudflare: `deploy/ee-map`, started by hand.
