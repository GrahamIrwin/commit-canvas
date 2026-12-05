# Commit Canvas

Draw on your GitHub contribution graph for any year since 1970, then copy the git commands that paint it.

**Use it:** https://grahamirwin.github.io/commit-canvas/

## How it works

1. Pick a year and click or drag squares on the grid, or type some text and press **Draw text** to stamp it
   on in a 7-row pixel font (letters, numbers, `! ? . , ' - :` and `♥`). The address bar link saves the
   drawing, so you can share it.
2. Enter your GitHub username. The page looks up your account and uses your private
   `ID+username@users.noreply.github.com` email, which always counts toward your graph.
3. Create an empty repo with the name shown (public, no README).
4. Copy the Bash or PowerShell commands and paste them into a terminal. They clone the repo, make
   one commit per lit day per "commits per day" (dated midday UTC so each lands on the right square), and push once.

Your contributions in that year mix into the picture, so an empty year works best.
**To undo, delete the repo.** The squares disappear with it.

The page is styled like Windows 98, dark by default; tick **Classic colours** in the status bar for the
original grey and teal.

## Development

Everything is in `index.html` with no build step or dependencies. Open it in a browser to run it.

`node check.mjs` tests the grid layout, link encoding and text placement, then runs the generated Bash and
PowerShell scripts against a local bare repo and checks every drawn day got its commits.
The PowerShell half needs Windows.

## Roadmap

- Work out how GitHub picks its four shades, then add shaded drawing.
- Image import: shrink a picture to the grid and map brightness to the four shades.
