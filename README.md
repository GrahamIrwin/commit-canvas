# Commit Canvas

Draw on your GitHub contribution graph for any year since 1970, then copy the git commands that paint it.

**Use it:** https://grahamirwin.github.io/commit-canvas/

![Commit Canvas, a Windows 98 style window: 2001's contribution grid with HELLO WORLD typed in with the text tool, the four shade swatches, and the Image section with its sample patterns, size, threshold and light pixels options](docs/images/screenshot-text.webp)

![The Waves sample pattern drawn across 2001 in all four greens, with the warning that only 46% of the squares (60 of 131) use the darkest shade, so GitHub may show the rest darker](docs/images/screenshot-shades.webp)

![In classic grey: the repo fields filled in from a GitHub username with its private noreply email, the steps to follow, and the Bash commands that clone the repo, commit each day's commits and push](docs/images/screenshot-commands.webp)

## How it works

1. Pick a year and draw on the grid with any of GitHub's four greens (keys 1–4 switch shades). You can also
   type text and press **Draw text** to stamp it on in a 7-row pixel font (letters, numbers, `! ? . , ' - :`
   and `♥`), or open or drop an image, which is shrunk to the grid with dark pixels getting the most commits.
   **Sample** loads a geometric pattern. The address bar link saves the drawing, so you can share it.
2. Enter your GitHub username. The page looks up your account and uses your private
   `ID+username@users.noreply.github.com` email, which always counts toward your graph.
3. Create an empty repo with the name shown (public, no README).
4. Copy the Bash or PowerShell commands and paste them into a terminal. They clone the repo, make
   the commits for each day (dated midday UTC so each lands on the right square), and push once.

Your contributions in that year mix into the picture, so an empty year works best.

### Shades

GitHub shades each day by its share of the year's busiest day: up to 1/4 is the lightest green, up to 1/2
the next, up to 3/4 the next, and above that the darkest. "Darkest shade" sets the commits for the darkest
green and the lighter ones get about 1/8, 3/8 and 5/8 of it (1, 3, 5 and 8 by default).

GitHub also ignores the busiest days when they're rare, which shifts everything else darker. Testing on
real profiles: drawings where 95% of squares were the darkest shade came out exactly right; with 10% the
lighter shades came out too dark. The page warns when the darkest shade covers under half the squares.
**To undo, delete the repo.** The squares disappear with it.

The page is styled like Windows 98, dark by default; tick **Classic colours** in the status bar for the
original grey and teal.

## Development

Everything is in `index.html` with no build step or dependencies. Open it in a browser to run it.

`node check.mjs` tests the grid layout, link encoding, text placement, shade counts, image conversion, then runs the generated Bash and
PowerShell scripts against a local bare repo and checks every drawn day got its commits.
The PowerShell half needs Windows.

`python docs/figures/screenshots.py` retakes the screenshots above into `docs/images/` (needs Playwright with
Chromium, and looks up a username on GitHub's public API).
