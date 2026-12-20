# Reference notes — OpenSim optics

## Evidence gathered with REA and the built-in browser

- REA controlled-browser capture: `ev_0134d5d9da428e089161b937689efa39a17328267256b7533a294581395f5dc0` (full bundle captured outside this repo during the task).
- The practical page has an outer page and a separate player iframe. The live player title is **Optics Bench — Concave and Convex Mirrors and Lenses, u–v Method**.
- The first-use guide describes a metre scale, uprights, mirror/lens holder, object needle, image needle, candle and screen. The user can drag uprights; the eye view moves sideways to inspect parallax; the image needle is adjusted until there is no parallax.
- The player exposes practical/experiment choices, an index rod, ray visibility, eye movement, a reading action, Theory, Record, Predict and a timed Exam mode. Its built-in guided tour has 12 stops.
- The separate PhET Geometric Optics page has two entry screens: Lens Screen and Mirror Screen. Praxis implements those ray-optics controls itself in 3D rather than embedding PhET.
- The live source catalogue reports 144 labs: 68 Physics, 33 Chemistry, 22 Mathematics and 21 Biology; 97 Class 11 and 47 Class 12. The local index metadata was captured from the page's rendered catalogue anchors.
- REA also statically inventoried the downloaded OpenSim page JavaScript. That analysis explicitly notes incomplete graph coverage due to a member-mutation resource limit; it is not used to claim simulation runtime behavior. The live-browser observation above is the basis for the practical workflow.

## Praxis implementation choices (not claims about the source)

- Praxis uses its own typography, colors, navigation, and three.js scene. It does not embed OpenSim or PhET.
- The bench includes its own orbitable 3D apparatus, draggable uprights, reference scale inset, parallax teaching inset, illuminated mesh-box object, screen image, observation table, graph, guided tour, prediction questions, save/share controls and mock exam.
- Readings are accepted only when the image needle has no parallax or the real image is focused on the screen. The reported graph/focal length is computed from the entered scale readings; it does not read the hidden target focal length.
- Catalogue entries without a Praxis rebuild are labelled and link to their source rather than being presented as local simulations.
