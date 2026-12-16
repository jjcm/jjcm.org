const works = [
  [
    "robot-ii",
    "Robot II",
    "robot2Large",
    "A portrait with translucent circular displays projected across a mechanical jaw",
  ],
  [
    "bee-girl",
    "Bee Girl",
    "girlLarge",
    "A figure in a yellow skirt surrounded by a fine geometric grid",
  ],
  [
    "listen",
    "Listen",
    "listenLarge",
    "A profile emerging from crimson clouds and gold leaves",
  ],
  [
    "robot-i",
    "Robot I",
    "robot1",
    "A reclining figure with blue circuitry visible beneath the face",
  ],
  [
    "kaena",
    "Kaena",
    "kaenaLarge",
    "A suspended figure filled with blue and gold fragments",
  ],
  [
    "fruity-center",
    "Fruity Center",
    "finished2",
    "A bracelet on an outstretched arm in a patch of daisies",
  ],
];
const entries = works.map(([id, title, file, alt]) => ({
  id,
  title,
  alt,
  image: "/assets/art/" + file + ".jpg",
  text: `<div class="art-strip" aria-label="Browse artwork">${works
    .map(
      ([key, name, src]) =>
        `<a href="#${key}" aria-label="${name}" ${key === id ? 'aria-current="true"' : ""}><img src="/assets/art/${src}.jpg" alt=""></a>`,
    )
    .join("")}</div>`,
}));
