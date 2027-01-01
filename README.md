# Glow of the Forgotten

A small 2D puzzle platformer prototype for the web. A hero carries a glowing orb that holds forgotten memories. The orb is their light, their tool and their only protection: throwing it creates possibilities, but leaves the hero vulnerable.

**[Play it in your browser](https://joxtheman.github.io/glow-of-the-forgotten/)**

Seventeen levels in two chapters, in English and Serbian. Throw the orb and stand on it, weigh down plates with it, reveal hidden paths by its light, and gather the three memory shards that open each level's door. Memory shrines teach the orb new powers, and a second, heavier orb joins in chapter two.

Everything, from the art to the sound, is drawn and played by code.

## Run it

Open `index.html` in a browser, or serve the folder with [Node.js](https://nodejs.org):

```
node serve.js
```

Then visit http://127.0.0.1:5173. There is nothing to install or build.

## Controls

| Action | Input |
|---|---|
| Move | A / D or left / right arrows |
| Jump (hold to go higher) | Space, W or up arrow |
| Aim | Mouse |
| Throw the orb | Left click |
| Recall the orb | Right click or E |
| Switch orbs (from chapter two) | Q or mouse wheel |
| Mute | M |
| Pause | Esc |

On a phone, hold it sideways: use the on-screen buttons to move and jump, drag on the game to aim and let go to throw, then tap the game to call the orb back.

## Levels

Levels are grouped in chapters of ten. The level map in the main menu opens each one once you have reached it.

## Files

| Files in `src/` | Contents |
|---|---|
| config.js, level.js | Tuning values, level layouts and checkpoints |
| main.js, input.js | Game loop, camera and controls |
| player.js, orb.js, heavy.js | The hero and the two orbs |
| objects.js, gate.js, passage.js, shrine.js | Plates, hidden platforms, doors and shrines |
| enemies.js, ink.js, library.js, chapter2.js | Creatures, hazards and the library's machines |
| catalogue.js, dome.js, archive.js, inkwells.js, maps.js | The later rooms of the library, one level each |
| lighting.js | Light and shadow |
| intro.js, opening.js, waking.js, ceremony.js, farewell.js | Story scenes and the waking city |
| art.js, backdrop.js, hud.js, haul.js, debris.js | Drawing, counters and effects |
| menu.js, road.js, relics.js, orbroom.js, powers.js, tree.js, vault.js, orbpics.js | Menus, level road, relics and powers |
| sound.js, lang.js | Sound and the two languages |
