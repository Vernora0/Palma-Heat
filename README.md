# Palma Heat

A single-player 3D driving game set in Palma Bay. Race a rival along the coast, jump the canal, outrun patrols or take a speedboat through the bay.

## Play

Extract the ZIP, then double-click **index.html** in the main folder. The game runs offline in a browser with WebGL 2. Everything you need to play is in that one file.

## First drive

Hold **W** to reach the first gold gate, then brake for the left turn at Sunset Boulevard. Press **M** to pick one of six jobs, switch to **Free roam** or see all controls.

| Keys | Action |
| --- | --- |
| WASD or arrows | Drive or walk |
| Shift / Space | Boost / handbrake, or sprint / jump on foot |
| F / R | Enter or exit a vehicle / recover on the road |
| G / C / V | Garage / camera / photo mode |
| N / Q | Switch time of day / change graphics quality |

Touch controls and standard gamepads are supported. Progress is saved in your browser.

## Build from source

To change the game, install [Node.js LTS](https://nodejs.org/) and run `npm ci` once. Edit the files in `src/`, then run `npm run build` to update `index.html` and `dist/Palma-Heat.html`. Both files run on their own.

You can also run `npm start` to rebuild and play at [127.0.0.1:3000](http://127.0.0.1:3000/).

## License

Palma Heat is released under the [MIT License](LICENSE). [Third-party notices](THIRD_PARTY_NOTICES.txt) cover Three.js (MIT), Barlow and Barlow Condensed (OFL 1.1), and Yellowtail (Apache 2.0).
