const roles = [
  {
    id: "linen",
    age: 40,
    title: "Linen.ai",
    role: "Founder & CEO",
    dates: "Dec 2025 – Present",
    story: `
      <p>At Figma, I kept hearing the same question from enterprise design teams. Could AI design a new feature that looked like it belonged in their product? Even when we gave a model the rules for a design system, it might still draw its own button instead of using the one the team had spent years refining.</p>
      <p>I started experimenting with diffusion models in early 2024. The results were rough, but I could see how quickly they were improving. By the end of 2025 I was willing to leave Figma and found Linen on the bet that image models would get good enough to design interfaces.</p>
      <figure>
        <a href="assets/work/linen-home.webp"><img src="assets/work/linen-home.webp" width="1440" height="960" alt="Linen’s homepage showing five design directions for a jazz festival"></a>
        <figcaption>The Linen homepage, with a working example of the design canvas.</figcaption>
      </figure>
      <h2>Designing with image models</h2>
      <p>I wanted to see whether the same technique that changes the style of a photograph could take a wireframe and make it look like an existing product. I tried holding the prompt constant and changing only the reference screenshots. The same feature took on a different layout, typography, and visual style for each brand.</p>
      <p>That experiment shaped how I built Linen. A team with an established brand can start with screenshots. A designer starting from scratch can explore several directions in parallel, pick one, and use it as the reference for the rest of the site.</p>
      <figure class="demo">
        <iframe loading="lazy" src="assets/linen/index.html?v=2" title="Linen design canvas showing a festival homepage, lineup, and schedule"></iframe>
        <figcaption>Try the canvas from our homepage. Select a page and switch between its design options.</figcaption>
        <div class="demo-actions"><button type="button" id="replay">Replay demo</button><a href="assets/linen/index.html?v=2" target="_blank" rel="noopener">Open full size ↗</a></div>
      </figure>
      <h2>Building the company</h2>
      <p>As a solo founder I built the editor, the tools that turn a design into code, and the hosting service. I shared the results on Twitter. Our first 500 users came organically, and ten of them paid.</p>
      <p>Speed was a research problem with a very practical consequence. In an early demo, a set of options took 112 seconds to generate. That’s a long time to hold a design idea in your head. I raised capital to build the company and hired an ML engineer to help us distill a larger image model into our own smaller model and post-train it for UI design. The challenge was to cut the wait while preserving the details that made each brand recognizable.</p>
      <p>Linen has since grown to 10,000 users who’ve created hundreds of thousands of designs.</p>
      <a class="more" href="https://linen.ai/">Visit Linen ↗</a>`,
  },
  {
    id: "figma",
    age: 35,
    title: "Figma",
    role: "Principal Product Manager · Manager of PMs",
    dates: "Mar 2021 – Dec 2025",
    story: `
      <h2>Managing product managers</h2>
      <p>I managed the PMs who led Figma Slides, FigJam, and our desktop and mobile apps. I also started Figma’s associate product manager program and helped define how we evaluated and promoted PMs.</p>
      <figure>
        <button class="play" aria-label="Play Jacob Miller’s Schema 2022 opening keynote"><img src="assets/work/schema.jpg" width="1280" height="720" alt=""></button>
        <figcaption>My opening keynote at Schema, London, 2022. <a href="https://www.youtube.com/watch?v=cvFRJZmMGtc">Watch on YouTube ↗</a></figcaption>
      </figure>
      <h2>Features I led</h2>
      <ul class="features">
        <li><h3>Variables</h3>
        <p>I led the launch of <a href="https://help.figma.com/hc/en-us/articles/15339657135383-Guide-to-variables-in-Figma">Variables</a> on Figma’s design systems team. A team can define a color once, reference it across hundreds of components, and give it a different value in dark mode. Designers now use variables billions of times a month.</p></li>
        <li><h3>Component Properties</h3>
        <p>I led the launch of Component Properties. A designer building a button could expose just the label, icon, and visibility controls. Anyone using that button could change those details without digging through its layers or detaching it from the library.</p></li>
        <li><h3>Prompt to design</h3>
        <p>I led Figma’s first AI prompt-to-design feature. Designers could describe an interface in plain language and get an editable starting point on the canvas. That work eventually became Figma Make.</p></li>
      </ul>`,
  },
  {
    id: "atlassian",
    age: 30,
    title: "Atlassian",
    role: "Prototyping Lead · Design Systems Manager",
    dates: "Mar 2016 – Mar 2021",
    story: `
      <p>Atlassian hired me to get designers prototyping in code. I built a team to help designers test ideas in working software. I went on to lead both the design systems team and the development of our internal design tools.</p>
      <h2>Bowtie</h2>
      <p>One of those tools was Bowtie, a desktop app I built so a designer could start with a working copy of a product screen. The calendars, menus, and dialogs already worked. You could change a few lines of HTML and send someone a link for a research session.</p>
      <figure>
        <a href="assets/work/bowtie.webp"><img src="assets/work/bowtie.webp" width="1824" height="1424" alt="Bowtie’s project list and local prototyping server"></a>
        <figcaption>Bowtie running a local prototype.</figcaption>
      </figure>
      <h2>Teaching</h2>
      <p>I taught more than 200 designers how to design in code. In my HTML, CSS, and JavaScript courses, designers learned to build an interaction quickly enough to test it while they were still exploring the idea.</p>
      <h3>In the classroom</h3>
      <p>While I was at Atlassian, I also volunteered in Sydney schools, teaching hundreds of elementary and middle school students how to code. I worked with grades three through six. Once a week, we used Scratch to explore programming through Google and MIT’s CS First program.</p>`,
  },
  {
    id: "microsoft",
    age: 25,
    title: "Microsoft",
    role: "Design Prototyper",
    dates: "Feb 2011 – Mar 2016",
    story: `
      <p>At Microsoft I usually had less than two weeks to turn an idea into something people could try. Over five years I worked on the Windows Start menu, 3D maps, Xbox, and even hardware that didn’t exist yet.</p>
      <h2>Following a game on Bing</h2>
      <p>We wanted fans to be able to follow a game from a mobile search result. Here’s the original experience and the four prototypes we tested along the way.</p>
      <figure class="bing">
        <div class="iteration-controls">
          <button type="button" id="prev">← Previous</button><span id="step"></span><button type="button" id="next">Next →</button>
        </div>
        <div class="iteration">
          <video controls muted loop playsinline preload="none" width="374" height="626" poster="assets/work/bing0.png"></video>
          <div aria-live="polite"><h3></h3><p></p></div>
        </div>
      </figure>
      <h2>Windows 8 Metro apps</h2>
      <p>We were proposing new ways for Windows 8 apps to communicate with each other. I built two demo apps in C# and XAML so we could try the interactions on a tablet. Neither app shipped.</p>
      <figure class="metro">
        <a href="assets/work/transitAppHome.webp"><img loading="lazy" src="assets/work/transitAppHome.webp" width="1215" height="566" alt="London transit tablet app showing stops on a map"></a>
        <a href="assets/work/transitApp.webp"><img loading="lazy" src="assets/work/transitApp.webp" width="1215" height="566" alt="London transit app with a station map and neighborhood photos"></a>
        <figcaption>A fictional London transit app for a Windows tablet.</figcaption>
      </figure>
      <figure class="metro">
        <a href="assets/work/ticketmaster.webp"><img loading="lazy" src="assets/work/ticketmaster.webp" width="1387" height="566" alt="Ticketmaster Metro prototype showing concerts and local venues"></a>
        <figcaption>The Ticketmaster prototype, with events and venues arranged across a horizontally scrolling screen.</figcaption>
      </figure>`,
  },
  {
    id: "navy",
    age: 20,
    title: "Navy Intelligence",
    role: "Developer at SPAWAR",
    dates: "Aug 2007 – Feb 2011",
    story: `
      <p>I built a tracking application for the U.S. Navy that brought ships, submarines, and aircraft in the Pacific together on one map.</p>
      <p>A ship’s position only told part of the story. I brought live news feeds into the application so analysts could see what was happening near each vessel and assess which ships might be at risk.</p>
      <p>I also worked on real-time analysis of network traffic between ships, looking for unusual activity.</p>`,
  },
  {
    id: "opera",
    age: 15,
    title: "Opera Singer",
    role: "San Diego Opera",
    dates: "",
    story: `
      <p>The first job I ever paid taxes on was singing in <em>Hansel and Gretel</em> with San Diego Opera.</p>
      <p>I worked a lot of odd jobs around that time, too. I did landscaping and construction, operated heavy machinery (I’m forklift and manlift certified), and even designed costumes for a ballet.</p>`,
  },
];
const nav = document.querySelector("nav"),
  main = document.querySelector("main");
roles.forEach(({ id, age, title, role, dates, story }, i) => {
  nav.insertAdjacentHTML(
    "beforeend",
    `<a href="#${id}"><small>0${i + 1}</small><span>${title.toLowerCase()}</span></a>`,
  );
  main.insertAdjacentHTML(
    "beforeend",
    `<section id="${id}" data-age="${age}"><article>
    <small>0${i + 1} / 06</small><h1>${title}</h1>
    <div class="byline">${role}<span>${dates}</span></div>${story}
  </article></section>`,
  );
});
const sections = [...main.children];
history.scrollRestoration = "manual";
const initial = document.getElementById(location.hash.slice(1)) || sections[1];
initial.scrollIntoView({ behavior: "instant" });
document.fonts.ready.then(() => {
  if (Math.abs(initial.getBoundingClientRect().top) < 100)
    initial.scrollIntoView({ behavior: "instant" });
});
document.querySelector(".play").addEventListener("click", function () {
  const frame = document.createElement("iframe");
  frame.src =
    "https://www.youtube-nocookie.com/embed/cvFRJZmMGtc?autoplay=1&playsinline=1";
  frame.title = "Schema 2022 London opening keynote by Jacob Miller";
  frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  frame.allowFullscreen = true;
  this.replaceWith(frame);
  if (matchMedia("(max-width:760px)").matches) {
    window.scrollBy({ top: frame.getBoundingClientRect().top - 150 });
  }
  frame.focus({ preventScroll: true });
});

document.querySelector("#replay").addEventListener("click", () => {
  const demo = document.querySelector(".demo iframe");
  demo.src = demo.src;
});

const iterations = [
  [
    "Original search result",
    "Searching for a team gave you a schedule and the last score. We wanted to see how much of the game we could bring into that same space.",
  ],
  [
    "A photo of the action",
    "I added a big photo, highlights, news, and stats. Fans immediately wanted to watch the play in the picture. During live games we couldn’t reliably get a current photo.",
  ],
  [
    "Keeping context",
    "We replaced the photo with a team helmet and expanded details inline. Fans liked staying on the page, but they got lost inside the expanded results.",
  ],
  [
    "A moving helmet",
    "I made the helmet move as you tilted the phone. Only one person noticed, and he said it made him feel sick. That was a useful thing to learn from a prototype.",
  ],
  [
    "Tabs and swiping",
    "Fans could swipe between game details, news, and schedules without losing their place. That tested well, so we handed this version to engineering.",
  ],
];
const bing = document.querySelector(".bing"),
  video = bing.querySelector("video");
let index = 0;
function showIteration(i) {
  index = (i + iterations.length) % iterations.length;
  const [title, body] = iterations[index];
  bing.querySelector("#step").textContent =
    index + 1 + " / " + iterations.length;
  bing.querySelector("h3").textContent = title;
  bing.querySelector("p").textContent = body;
  video.setAttribute("aria-label", "Bing Sports · " + title);
  video.poster = "assets/work/bing" + index + ".png";
  video.src = "assets/work/sports" + index + ".mp4";
  if (!reducedMotion.matches && inView) video.play().catch(() => {});
}
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let inView = false;
showIteration(0);
bing.querySelector("#prev").onclick = () => showIteration(index - 1);
bing.querySelector("#next").onclick = () => showIteration(index + 1);
new IntersectionObserver(
  ([entry]) => {
    inView = entry.isIntersecting;
    if (!inView) video.pause();
    else if (!reducedMotion.matches) video.play().catch(() => {});
  },
  { threshold: 0.35 },
).observe(video);
