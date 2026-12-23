# Army Chess miniature figures
Original artwork created for Mini Arcade, using Blender 4.3.2 and the reproducible Python authoring script `create-army-models.py`. No external assets, models, brands, real-world military insignia, textures, or paid dependencies are included.

**License:** CC0 1.0 Universal public-domain dedication applies to the original model mesh art, materials, authoring script, and generated export. https://creativecommons.org/publicdomain/zero/1.0/

## Mobile geometry
Six stylized soldier/chess roles feature unique silhouettes: pawn infantry with field helmet, knight scout with pointed visor helmet, bishop officer with peaked cap and twin rank decorations, rook armored guard with shield, queen commander with feather-like crest and gold sash, and king general with a tall crown crest and gold sash. Distinct player colors are applied to the `team` material at runtime. All geometry is invented toy-like fantasy equipment, not replicas.

| Role | Triangles | Vertices | Height |
| --- | ---: | ---: | ---: |
| Pawn | 460 | 282 | 1.2367 |
| Knight | 460 | 282 | 1.4300 |
| Bishop | 496 | 308 | 1.4008 |
| Rook | 534 | 333 | 1.4692 |
| Queen | 500 | 312 | 1.6677 |
| King | 522 | 327 | 1.7176 |

Each mesh is split into six independently posed rigid parts (`torso`, `head`, `leftArm`, `rightArm`, `leftLeg`, `rightLeg`) with a centered rest-space origin and per-part pivot. Meshes use +Y forward, Z up with the boots at z=0. Faces are indexed triangles with material index (team, metal, dark, gold, leather, face, light). The stylized blade is attached to the right arm; the rook's shield is attached to the left arm. Runtime animation can transform limb meshes at their pivots; no skeletal weights, external animation packs or textures are needed.

`army-models.js` is 82,489 bytes and exports the evaluated Blender triangulation in a script suitable for Android WebView and CommonJS tests. SHA-256: `757c6b6dde51d43926aa76b993bdb9102018dbda3acf440d754fb61916b4f424`.

## Reproduce
```bash
blender -b --factory-startup --python create-army-models.py -- /absolute/output/folder
```
The script creates editable Blender objects with independent origins, an edit-ready `.blend` scene, a material-colored actual Blender render (`army-characters.png`), a compact mesh JSON document and `army-models.js`. The build only packages the small JS export. The rendering software and authoring project are not runtime dependencies.

## Verification
Rendered all six characters in Blender and visually reviewed the lineup. Validated six distinct role keys, all expected part names, finite coordinates and pivots, zero-height base, material/index ranges, and every triangle's nonzero area in Node.js. Tested an aggressively decimated variant but rejected it due to broken limb and insignia silhouettes. Full mesh remains lightweight at approximately 2,972 total unique triangles, and renderer's static model caching avoids continually rebuilding all thirty-two instances.
