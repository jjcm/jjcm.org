const base = "/assets/projects/";
const entries = [
  {
    id: "makefaster",
    title: "Makefaster",
    label: "makefaster.dev",
    image: base + "makefaster.jpg",
    alt: "Makefaster performance research homepage",
    text: `<p>I spent about $10,000 in Fable API credits trying to speed up the frontends of the top 200 GitHub repositories. I wanted to know which changes kept paying off across very different codebases.</p>
 <p>I took the most common wins and turned them into Makefaster. It’s a skill that lets a coding agent run a research loop on your site. The agent tries an optimization, measures the result, and uses what it learns to decide what to try next.</p>`,
    links: [
      ["Makefaster.dev", "https://makefaster.dev/"],
      ["Launch post", "https://x.com/pwnies/status/2099204649127673873"],
    ],
  },
  {
    id: "firefighter",
    title: "Firefighter",
    label: "firefighter.sh",
    image: base + "firefighter.jpg",
    alt: "Firefighter landing page with a room on fire",
    text: `<p>How much responsibility would you hand to an AI agent? I took that question to an uncomfortable extreme with Firefighter.</p><p>It’s an experiment in letting an agent continuously patch a server. It runs with root access and makes changes without waiting for a person to confirm each one. That makes it possible to respond quickly. It also means a bad decision can take down the entire machine.</p>`,
    links: [
      ["Firefighter.sh", "https://firefighter.sh/"],
      ["Source", "https://github.com/jjcm/firefighter"],
    ],
  },
  {
    id: "nonio",
    title: "Non.io",
    image: base + "nonio.jpg",
    alt: "Non.io explaining how subscriptions support creators",
    text: `<p>I spent four years building a social news site around a different way to pay creators. Anyone could browse for free. To vote or post, you subscribed for at least $2 a month.</p>
 <p>One dollar kept the site running. At the end of the month, the rest went to the people whose work you’d upvoted. Your votes doubled as a running list of the artists, writers, and musicians you wanted to support.</p>
 <p>I built the Go backend and JavaScript frontend myself and bootstrapped the site. A launch on Hacker News brought it to 2,000 users, with around 100 paying subscribers at its peak.</p>`,
    links: [
      ["About Non.io", "https://non.io/about"],
      ["Hacker News", "https://news.ycombinator.com/item?id=36296695"],
      ["Source", "https://github.com/jjcm/nonio"],
    ],
  },
  {
    id: "mashup",
    title: "Mashup.fm",
    image: base + "mashup.jpg",
    alt: "Mashup.fm playlist, track queue and room chat",
    caption: "An early interface mockup from my Photoshop file.",
    text: `<p>I wanted a way to listen to music with friends when we weren’t in the same room. Everyone could bring a playlist, but nobody got to take over the stereo.</p><p>Mashup.fm played one song from each person’s queue in turn. If three of us were listening, I’d hear two of my friends’ picks before my next song came up.</p>`,
    links: [["Source", "https://github.com/jjcm/mashupfm"]],
  },
  {
    id: "books",
    title: "Children’s books",
    label: "children’s books",
    text: `<p>For <em>The Girl Who Dreamed of Africa</em>, I tried little games and animations on the page. When I tested them with families, parents told me their kids were paying more attention to the games than to the story.</p>
 <p>I kept the sense of depth and added a read-aloud option to the native app. I commissioned the illustrations and narration, designed the interface, and prototyped the movement in HTML and JavaScript.</p>
 <p>To give illustrators a way to test their own layers, I built Bookmaker. Artists could preview the movement in a browser and export the page for the app.</p>`,
    media: `<div class="reader"><div class="spread" role="img"></div><div class="paging"><button type="button" id="back">← Previous</button><span aria-live="polite"></span><button type="button" id="forward">Next →</button></div></div>`,
    caption:
      "The web prototype. Move the pointer or drag across the illustration to shift its layers.",
    links: [["Bookmaker", "https://github.com/jjcm/bookmaker"]],
  },
  {
    id: "sopa",
    title: "SOPA Blackout",
    image: base + "sopa.png",
    alt: "The original SOPA Blackout site and WordPress plugin",
    caption:
      "The January 2012 campaign page, rendered from the original source.",
    text: `<p>On January 18, 2012, websites went dark to protest SOPA and PIPA. I wanted a small site to be able to join the protest as easily as a big one.</p><p>I made a JavaScript snippet and a WordPress plugin that blacked out participating sites for the day and directed visitors to their representatives. The script received 2.5 million requests that day. I also ended up doing live interviews about the protest.</p>`,
    links: [["Campaign source", "https://github.com/jjcm/sopablackout"]],
  },
  {
    id: "llamarama",
    title: "Lama Rama",
    text: `<p>My first game art project was a collaboration with friends. I drew the sprites, environments, logos, and interface, from the opening screen to caves, deserts, and icebergs.</p><p>The hardest thing to explain was how to swing a character on a rope by turning your wrist. We taught that motion by asking the player to pour a cup of tea with their phone.</p>`,
    media: `<div class="game"><video controls playsinline preload="none" poster="${base}lama.jpg" src="${base}lama.mp4" aria-label="Early Lama Rama gameplay"></video><div class="stills">${["Intro", "Controls", "Desert", "Caves", "Snow", "RamaEnvironmentsHero", "Original"].map((f, i) => `<a href="${base}lama${f}.png"><img loading="lazy" src="${base}lama${f}.png" alt="Lama Rama ${["title", "tutorial", "desert", "caves", "snow", "environment art", "original logo"][i]}"></a>`).join("")}</div></div>`,
    caption:
      "Early gameplay and original artwork. Select a still to enlarge it.",
  },
];
