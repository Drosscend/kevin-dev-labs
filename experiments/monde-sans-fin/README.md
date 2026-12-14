# Un monde sans fin

Traversée en pixel art d'un monde où la nature règne. La caméra avance sans jamais
s'arrêter et revient à son point de départ au bout de 256 secondes, sans raccord visible.
Tout est dessiné par le code au chargement : aucune image, aucun son.

## Lancer

```bash
bun install
bun dev
```

## Le monde

Six biomes fondus l'un dans l'autre, dans cet ordre :

1. **Jungle** : sous-bois, troncs géants, lianes, lucioles, jaguar, singes
2. **Temple perdu** : pyramides à degrés, têtes colossales, palmiers, toucans, aras
3. **Automne** : forêts rousses, aqueducs, cerfs, feuilles mortes
4. **Hiver** : pins givrés, forteresse sur son éperon rocheux, renard, lièvre, neige
5. **Printemps** : arbres en fleurs, prairies, lapins, papillons, pétales
6. **Bois mystique** : arbres violets, champignons lumineux, esprits, îles flottantes

## Le code

- `src/main.js` : les plans, la lumière, la palette et la caméra
- `src/world.js` : les biomes et le relief du sol
- `src/paint-far.js` : ciel, planètes, montagnes, ruines lointaines
- `src/paint-near.js` : collines, forêt, sol, premier plan
- `src/fauna.js` : animaux, oiseaux, nuages, étoiles
- `src/kit.js` : arbres et feuillages
- `src/palette.js` : les couleurs
- `engine/` : le moteur [pixelcore](https://github.com/xikhar/pixelcore), licence MIT,
  copié tel quel. Seul écart : `gfx/shaders/composite.glsl.js` coupe la lumière de
  contour (deux lignes `vec3(0.0)`), contournement pour Direct3D 11.
