[![Dhrumil Rana · Founding Engineer at NovaChatAI](assets/cover.jpg)](https://dhrumilrana25.github.io/)

# Dhrumil Rana · Portfolio

[Visit the site](https://dhrumilrana25.github.io/) · [Experience](https://dhrumilrana25.github.io/#experience) · [Résumé](https://dhrumilrana25.github.io/Dhrumil_Resume.pdf?v=20261223b) · [Production work](https://dhrumilrana25.github.io/#work) · [Projects](https://dhrumilrana25.github.io/#projects) · [GitHub profile](https://github.com/dhrumilrana25/dhrumilrana25)

I’m a Founding Engineer at NovaChatAI. Previously, I worked on data platforms at Databricks and support automation at Accenture. I built this site to show how I approach three decisions that come up in conversational AI. Follow a single fictional reply from a corrected name to a delayed receipt. The example runs in your browser and never contacts a messaging service.

| Model | What to try | What it illustrates |
| --- | --- | --- |
| [Conversation memory](https://dhrumilrana25.github.io/#memory) | Correct a name, then ask the system to forget it. | Source messages, semantic search and verification against the current record |
| [MCP server](https://dhrumilrana25.github.io/#mcp) | Approve a draft, edit it and check that approval expires. | The point where a tool request needs permission and human review |
| [Message delivery](https://dhrumilrana25.github.io/#delivery) | Simulate a missing receipt, then let the receipt arrive. | Why a worker checks for confirmation before repeating a send |

[Production measurements](https://dhrumilrana25.github.io/#results) include the monitoring query I optimized in PostgreSQL, the time to refresh a batch of chats, and the sample sizes behind both comparisons.

[Try Agentic Cleanse](https://dhrumil-cleanse.streamlit.app/) to review a Groq-generated plan and apply the transformation to sample orders.

## Explore the models

Drag a model or focus it and use the arrow keys. **Home** restores the original view. Use the layers control to expand the model. Correcting a fact, approving an MCP request or holding a retry changes the corresponding 3D scene. Pause stops automatic motion and keeps manual rotation available.

I built the geometry and shaders in WebGL. The labels follow the same 3D coordinates as the parts they describe. Each scene loads on first use, limits the drawing resolution and pauses offscreen. Reduced motion starts paused. Each model has a local still image for browsers without WebGL. All three explanations remain readable without JavaScript.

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
| [sculpture.js](sculpture.js) | Model geometry, animation and WebGL shaders |
| [site.js](site.js) | Model controls, navigation, browser interactions and rendering lifecycle |
| [workflow.js](workflow.js) | Local draft revisions, approval state and delivery decisions |
| [tests/workflow.test.js](tests/workflow.test.js) | Regression tests for the reply simulator |
| [assets](assets/) | Project illustrations, monogram, model stills, social preview and locally hosted [Inter](assets/OFL.txt) and [Manrope](assets/manrope-OFL.txt) fonts |

## Test the reply simulator

Run the tests with Node.js 20 or newer. No dependencies or credentials are needed.

```sh
node --test tests/workflow.test.js
```

A direct link to delivery starts with a preapproved example. After a correction, edit or decline, switching tabs must never approve the draft. A late receipt must resolve an uncertain attempt without repeating it.

## Release checks

GitHub Pages publishes the root of `main`. Before publishing, try the mobile menu, open each case study, cycle through all three models and check the still image with JavaScript disabled. Verify both the [résumé](Dhrumil_Resume.pdf) and [link prediction paper](Link_Prediction_Embeddings.pdf) after deployment.
