# Jacob Miller’s portfolio

Serve this directory with `python3 -m http.server 8158 --bind 127.0.0.1` and open http://127.0.0.1:8158/. All image assets are local. Playing the keynote requires YouTube. The page opens at the top of Linen. The anchors #linen, #figma, #atlassian, #microsoft, #navy and #opera open individual roles.

Edit the timeline and portrait assignments in work.js. The illustrations come from the two standalone background images in the Linen design. Copy draws on [Jacob’s résumé](https://jjcm.org/resume/) and [portfolio](https://jjcm.org/portfolio/). The opera section uses Jacob’s account of working for San Diego Opera. The project images come from Linen’s City Jazz Festival demo, Jacob’s Bowtie screenshots and his Bing prototype recordings. The Figma keynote uses a click-to-load YouTube embed.

## Linen maps

The six mirrored WebP files are the exact inputs for Linen’s normal and height maps. The shader samples each triple with identical coordinates. Without WebGL 2 the page keeps the wipe with static lighting.

To regenerate with Node 22 or later, set LINEN_TOKEN to the build token in your environment. The script uploads the listed portraits to Linen and saves job receipts in a private temporary directory for resuming interrupted downloads. Use a fresh directory if the inputs change. Keep the receipts out of the website.

```sh
jobs=$(mktemp -d)
node tools/linen.mjs "$jobs" 40 35 30 25 20 15
cp "$jobs"/*.png assets/
```

On mobile the portrait uses 25dvh. Serve the page over HTTPS or localhost for device orientation events. Tap Enable tilt if prompted. Hold the phone in a comfortable reading position for the first sensor reading, then tilt to adjust the light. Touch input is available when sensors are unavailable.

## Project demos

The embedded Linen canvas in assets/linen/ bundles the homepage component from diffui-linen/frontend/landing/components/diffui-landing-canvas-hero.js with its local demo images. It includes portfolio-specific page selection and thumbnail controls. The demo uses prepared options and makes no generation requests. The founder story draws on the Linen pitch walkthrough and angel deck, with updated growth and hiring details from Jacob.

The Bing gallery uses the five original sports recordings from jjcm.org/videos/ and locally stored poster frames. Windows 8 images come from jjcm.org/images/portfolio/. The recordings play inline when visible, with manual playback for reduced motion.

## Personal projects and art

Run the server from the repository root so /projects/ and /art/ can share the header and styles. The résumé lives at /resume/ with /resumev2/ as a compatibility alias. The live server maintains the legacy blog and portfolio separately.

The project archive includes screenshots of Makefaster, Firefighter, and Non.io. Mashup.fm is rendered from the [original Photoshop mockup](https://github.com/jjcm/mashupfm/tree/master/design). The SOPA Blackout screenshot uses the [original campaign source](https://github.com/jjcm/sopablackout). The Lama Rama video and artwork and the six pieces in the gallery come from Jacob’s existing site.

The 12-page browser reader adapts the layered artwork and movement settings in the original [portfolio](https://jjcm.org/portfolio/). The illustration files are stored locally in assets/book. The reader supports mouse and touch. The native app’s narration is separate.
