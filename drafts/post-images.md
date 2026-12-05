# Post artwork

For a new post, put the original image under `static/assets/img/` and reference
its public path in the Markdown front matter. For example, if the Personas
screenshot is saved as `static/assets/img/content/personas.png`, use:

```yaml
image: /assets/img/content/personas.png
image_alt: VS Code showing the Personas extension
```

The article displays the source image, the archive crops it as a thumbnail,
and the build creates a social card with the image and title. Use a local PNG
or JPEG for the source. Omit the image for a text-only entry and social card.

Add `thumbnail_image` for a hand-cropped thumbnail or `social_image` for a
finished share card. Each override takes its own public image path and can be
used independently.
