[![Dhrumil Rana · AI Systems Engineer](assets/cover.jpg)](https://dhrumilrana25.github.io/)

# Dhrumil Rana · Portfolio

[Visit the site](https://dhrumilrana25.github.io/) · [Production work](https://dhrumilrana25.github.io/#work) · [Projects](https://dhrumilrana25.github.io/#projects) · [GitHub profile](https://github.com/dhrumilrana25/dhrumilrana25)

A static portfolio about the systems behind conversational AI. The interactive sculpture is a small WebGL renderer built for this page. The content, project links and documents work independently of the renderer.

## Explore the model

Drag the sculpture or focus it and use the arrow keys. **Home** restores the viewing angle. The controls beneath the model switch between a trefoil, a figure eight and a rosette. Pause holds the model still while keeping manual rotation available.

The renderer sweeps a rounded cross section along each curve and shades the surface with ribbed reflections. It builds each mesh on first use, caps the drawing resolution and stops the animation outside the viewport. Reduced motion starts paused. A local still takes over when WebGL is unavailable.

## Run locally

From the repository root, start a static server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost on port 8000](http://127.0.0.1:8000/). No package install or build step is needed.

| File | What to change |
| --- | --- |
| [index.html](index.html) | Work history, project copy, document links and sharing metadata |
| [style.css](style.css) | Responsive layout, typography, focus styles and motion preferences |
| [sculpture.js](sculpture.js) | Parametric curves, mesh generation and shaders |
| [site.js](site.js) | Navigation, local time in Texas, model controls and rendering lifecycle |
| [assets](assets/) | Project illustrations, monogram, poster, social preview and Inter fonts under the [SIL Open Font License](assets/OFL.txt) |

## Release checks

GitHub Pages publishes the root of `main`. Before publishing, try the mobile menu, open each case study, cycle through all three sculptures and check the still image with JavaScript disabled. Verify both the [résumé](Dhrumil_Resume.pdf) and [link prediction paper](Link_Prediction_Embeddings.pdf) after deployment.
