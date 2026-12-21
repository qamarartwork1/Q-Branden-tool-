# Design brain: rules, routes, license notes, and capability comparison

Checked 2026-12-21. This note records the local feature work and public source pages reviewed for the reference-tool audit. It is an engineering inventory, not legal advice.

## What this branch implements

The brief-to-design feature is a deterministic local rules engine, not an AI model and not an image-generation service. It returns three editable directions from existing Q Branding template data, applies an explicit domain palette, typography treatment, and texture choice, and shows the rules used. The route planner sends the user to the existing card, poster, or signage workflow and calculates the corresponding size from the app's print-spec functions.

The branch does not include a retrieval-ranked design Q&A interface, a free model, or model-endpoint configuration. It therefore satisfies the no-paid-API/no-key constraint for these local features, but it is not a model-backed design brain. The print-vector limitations and missing CMYK/Boolean capabilities are listed below rather than hidden.

The engine exposes eight source-labelled rules. It distinguishes the app's 3 mm card bleed default from a universal printer standard; computes pixels from mm ÷ 25.4 × selected DPI; gives WCAG 2.2 web-text contrast thresholds with a warning that they are not print-proof guarantees; and openly marks true CMYK output, general Boolean path editing, AI model inference, and full vector-scene editing as missing. The CMYK note is grounded in the PDF exporter's `/DeviceRGB` declaration and Adobe's color-profile guidance. It also notes that canvas RTL direction still needs visual proof for shaping and fit.

## Measurable capability comparison

These are counts of controls or supported routes in the checked code, not a quality score or benchmark:

| Measure | Q Branding on this branch | How counted |
| --- | ---: | --- |
| Editable concept directions from one brief | 3 | Fixed deterministic directions returned by the local engine |
| Design rules exposed in code | 8 | `DESIGN_RULES` entries, with source/scope and limitations |
| Existing color/template choices | 11 | `TEMPLATES` in `src/types/card.ts` |
| Arabic typography systems | 4 | `TYPOGRAPHY_SYSTEMS` |
| Poster layouts | 6 | `POSTER_LAYOUTS` |
| Business-card print presets | 3 | `CARD_SIZE_PRESETS` |
| Signage presets | 7 | `SIGNAGE_PRESETS` |
| Route plans | 3 | Card, A4 poster, signage |
| Export paths evidenced by app code | PNG, PDF, SVG | PNG and PDF render/export paths; print SVG embeds a raster artboard and uses vector trim guides |

The current app is a print-focused branded layout studio with template selection, configurable business data, and high-resolution exports. It is not a general Photoshop/Illustrator replacement: there is no general pixel-selection/retouch engine, full vector-path or Boolean editor, reusable component system, native-project-format interchange, or AI model in this feature. Current PDF page images are `/DeviceRGB`, so the CMYK soft-proof UI and printed color bar are not proof of CMYK file output. The current print-art SVG wrapper should not be presented as fully editable vector artwork: the SVG contains the rendered PNG plus separate trim-guide geometry.

| Reference | Verified published capabilities relevant to comparison | Honest gap vs Q Branding |
| --- | --- | --- |
| GIMP | Raster/image editing project; root license notice says core code is GPL unless a part says otherwise, with separate library, icon, and data terms | Q Branding targets branded layouts and print specs, not general raster retouching |
| Krita | Digital painting/raster-art project; repository root `COPYING` is GPLv3 text, but per-file and dependency notices still need review | No painting/brush engine in Q Branding |
| Inkscape | Vector editor; official licensing page identifies GPLv2 for its software and says creators own files they make, subject to derivative-work rights | Q Branding has no general path-editing workspace |
| GIMP-PS / GimpPs | A GIMP 2.10 configuration/theme project; repo metadata lists GPLv3 | Q Branding's interface is not a copied GIMP theme and this branch copied no theme assets |
| Graphite | Its repo describes source as MIT or Apache-2.0 at contributor's option unless otherwise noted. Official feature page describes current alpha as vector-first with limited experimental raster tools and a procedural graphics engine | Q Branding has no node engine and does not claim Graphite-style nondestructive authoring |
| Penpot | The repo's LICENSE is MPL 2.0. Product feature page describes SVG-based vector editing, layout, prototypes, and design-system features | Q Branding does not offer Penpot's collaborative product-design or component/token workflows |
| Photopea | The linked GitHub repository says Photopea itself is not fully open source and that the repo is for issues, requests, and discussion | The issue repo is not source permission; no Photopea code was used |
| Adobe Illustrator / Photoshop | Adobe help pages document prompt-driven vector and image-generation features, variations, and generative-credit/internet dependencies | Q Branding's brief engine is local, deterministic, and template-based, not comparable to those models or their breadth |

The numeric comparison intentionally avoids unsupported claims about relative speed, output quality, or how close a feature is to commercial software. No same-hardware task benchmark was run.

## License inventory and what was reused

| Reference | Source-grounded license finding | What this feature took from it |
| --- | --- | --- |
| GIMP | Project `LICENSE` says the core is GPL unless specifically marked otherwise; it identifies LGPL for libgimp, CC BY-SA icon themes, and a separate CC0/equivalent expectation for artwork data. The `COPYING` file is GPLv3. | No code, images, icons, or theme files copied. Only general workflow ideas informed the capability comparison. |
| Krita | Root `COPYING` contains GPLv3. This is not a substitute for checking notices attached to individual files or bundled dependencies. | No code or assets copied. |
| Inkscape | Official licensing page identifies GPLv2 for Inkscape's program/packages/extensions/source; it says output files belong to their creators unless based on someone else's work. | No source or assets copied. General vector-workflow concept only. |
| GIMP-PS / GimpPs | GitHub repo identifies GPLv3. The project is a GIMP configuration/theme, not an independent permissively licensed engine. | No theme, script, image, or source copied. |
| Graphite | Repo includes MIT and Apache-2.0 license texts and README says contributors may choose either, except where a file says otherwise. | No code or assets copied; procedural/node approach informed the idea to make route logic explicit, but the result is our separately written local rules module. |
| Penpot | Repository root `LICENSE` is MPL 2.0. MPL obligations apply to covered files/modifications; check file notices and dependencies before reuse. | No code or assets copied. |
| Photopea | Its issue/discussion repo explicitly says the editor is not fully open source. The issue repo's content is not a source license for the editor. | No code or assets copied. |

No third-party code or visual assets from these seven references were copied into the feature branch. The work uses existing Q Branding data already in the repository. No root-level project `LICENSE` or `COPYING` was present on the audited main snapshot, although `src/App.tsx` has an Apache-2.0 SPDX header. That file-level header does not establish an app-wide license; the branch makes no project-wide license change and does not claim the whole project is exclusively proprietary or exclusively Ahmed-owned.

## Source ledger

- GIMP root license notice: https://github.com/GNOME/gimp/blob/master/LICENSE
- GIMP root `COPYING`: https://github.com/GNOME/gimp/blob/HEAD/COPYING
- Krita root `COPYING`: https://github.com/KDE/krita/blob/master/COPYING
- Inkscape official licensing page: https://inkscape.org/about/license/
- GIMP-PS / GimpPs repository and license metadata: https://github.com/doctormo/gimpps
- GimpPs `LICENSE`: https://github.com/doctormo/gimpps/blob/master/LICENSE
- Graphite Apache-2.0 text: https://github.com/GraphiteEditor/graphite/blob/HEAD/LICENSE-APACHE
- Graphite MIT text: https://github.com/GraphiteEditor/graphite/blob/HEAD/LICENSE-MIT
- Graphite repository description and exceptions: https://github.com/GraphiteEditor/Graphite
- Graphite current capabilities: https://graphite.art/learn/introduction/features-and-limitations/
- Graphite feature overview: https://graphite.art/features/
- Penpot root `LICENSE`: https://github.com/penpot/penpot/blob/develop/LICENSE
- Penpot product features: https://penpot.app/features
- Photopea issue/discussion repo and project source-status statement: https://github.com/photopea/photopea
- Adobe Illustrator prompt-to-vector workflow: https://helpx.adobe.com/illustrator/desktop/use-generative-ai/generate-scenes-subjects-and-icons.html
- Adobe Photoshop generative features overview: https://helpx.adobe.com/photoshop/desktop/generative-ai/generative-ai-features-overview.html
- W3C WCAG 2.2 contrast minimum: https://www.w3.org/TR/WCAG22/#contrast-minimum
- Adobe Photoshop, change color profiles: https://helpx.adobe.com/photoshop/using/working-with-color-profiles.html
- Q Branding PDF image color space: `src/utils/pdfExport.ts` (`/ColorSpace /DeviceRGB`)

## Limits and follow-up

This is a file/repository-level inventory of the named references, not a complete dependency bill of materials or legal review. The Q Branding repo's global license remains unsettled; do not copy third-party source or advertise app-wide ownership terms until that scope is clarified. The local PWA build validation was impeded by a pre-existing incomplete Ajv install in the shared development dependencies; TypeScript lint passed and the browser-generated PNG was validated separately. The main-branch offline test is separate evidence: cache-warm online, network emulation offline, then reload; it was not a physical-device airplane-mode test.
