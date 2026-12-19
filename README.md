# Human Rewilding Clinic

Mere Cui, CDP Colloquium 2, Fall 2026

A speculative neighborhood clinic in near-future New York. During reversible dormancy, residents share care with living partners and staff adjust the work as those partners' conditions change.

- `index.html` brings together the project brief, description, methods, system diagram, storyboard, prototypes, data, materials and references.
- `review.html` contains the 25-page illustrated visit from the December 10 review. Use the left and right arrow keys to change pages. Press `I` for the visit index and `F` for full screen. The Project link returns to the main page.
- `prototype/index.html` is the interactive Three.js study. Its linked scenes include Lin’s home, the clinic, the shared kitchen and the room's living air-treatment system.
- `assets/project-image.webp` is the thumbnail for the class website.
- `assets/routing-scenarios.csv` contains the two synthetic traces used in the working experiment.
- `assets/review-poster.pdf` is the 24 × 36 inch final review poster.
- `archive.html` opens the main project documentation for earlier bookmarks.

## Local preview

Run this command from the project directory and open `http://127.0.0.1:4196/`.

```sh
python3 -m http.server 4196 --bind 127.0.0.1
```

The project is a static website. The visual scenes, fonts, images and model are stored with the site so that it works under a GitHub Pages repository subdirectory.

## Heat-routing model

```sh
node --test prototype/model.test.js
```

The model compares how the clinic’s cooling routes change in sun and overcast conditions. The thermal quantities are parameters of the fictional case. The illustrated skin suit is a proposed installation for next semester. Physiological feasibility and real cooling performance would require separate validation.

The first-person diary entries belong to Lin, the fictional resident. Lucy McRae and other visual and research sources are credited in the project documentation. Nanum Pen Script's Open Font License is in `assets/fonts/OFL.txt`; Three.js and texture credits are in `prototype/`.
