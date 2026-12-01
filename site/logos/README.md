# Operator logos

This folder holds the SVG logo files that the home page shows on project cards. The Docker Compose stack mounts it read only at `/logos` (`LOGO_DIR_HOST`, default `./logos`). In development, set `LOGO_DIR` to the path of this folder.

## Rules

- Name each file `<registry name>.svg`. The name must match the registry name form (`^[a-z0-9][a-z0-9._-]{0,62}$`).
- The file must be a regular file, not a symbolic link, and at most 64 KiB.
- The file must be one `<svg>` element. XML comments are allowed. The site writes a new SVG text for the page, without them.
- The site accepts only the elements and the attributes of the list in `lib/logos.ts`: shapes, gradients, masks, clip paths and paint. It refuses a file with any other part, for example a script, a style sheet, a `class` or `style` attribute, a link, a picture, an entity (`&...;`) or an XML declaration.
- `url(...)` can only be a `url(#id)` reference. The site adds a prefix to each `id`, so two logos can use the same `id`.
- For a color that follows the theme, use `currentColor` (the text color) or `light-dark(<light>, <dark>)`. A browser without `light-dark()` shows black.
- `tenant-docsite` keeps the built-in TDS mark. Any other registry name with no accepted file shows the bead.

## Ownership

Each logo in this folder belongs to its owner. The MIT License of this repository does not cover third-party product names or logos.
