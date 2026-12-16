const siteHeader = document.querySelector("header");
const sitePath = location.pathname.replace(/index\.html$/, "");
const links = [
  ...(sitePath === "/" ? [] : [["Work", "/"]]),
  ["Personal projects", "/projects/"],
  ["Art", "/art/"],
  ["Résumé", "https://jjcm.org/resume/"],
  ["Twitter", "https://x.com/pwnies"],
  ["LinkedIn", "https://www.linkedin.com/in/jjcms/"],
];
siteHeader.innerHTML = `
<a class="signature" href="/" aria-label="Jacob Joseph Cameron Miller · Work">${["Jacob", "Joseph", "Cameron", "Miller"].map((word) => word[0] + "<span><b>" + word.slice(1) + "&nbsp;</b></span>").join("")}</a>
<div class="links">${links.map(([title, href]) => `<a href="${href === "/art/" ? "/art/?v=2" : href}" ${sitePath === href ? 'aria-current="page"' : ""}>${title}</a>`).join("")}</div>`;
