const entries = [
  [
    "fruity-center",
    "Fruity Center",
    "finished2",
    "A bracelet on an outstretched arm in a patch of daisies",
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
    "kaena",
    "Kaena",
    "kaenaLarge",
    "A suspended figure filled with blue and gold fragments",
  ],
].map(([id, title, file, alt]) => ({
  id,
  title,
  image: "/assets/art/" + file + ".jpg",
  alt,
}));
