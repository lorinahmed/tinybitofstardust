# Publishing articles

Create articles/your-slug/index.html with this structure. GitHub Pages applies the article layout to HTML files under articles/ that start with YAML front matter.

```html
---
title: "Your article title"
description: "A short summary."
---
<p class="kicker">Research note</p>
<h1>Your article title</h1>
<p>Opening paragraph.</p>
```

Keep figures, data, and demo scripts beside the article. Use relative links for these assets. The layout supplies main, navigation, shared sky, lunar phase and rotating footer. Add a link to the homepage article list when publishing. Preview using Jekyll, since opening the source HTML alone omits the template.
