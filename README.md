# Car Bowl Kick

Drive the No. 07 car in two events at Apex Motorpark. Use the low scoop to send a steel drum through the uprights or commit to a line and send ten giant pins flying.

**[Download the playable index.html](https://github.com/tbenitz/Car-Bowl-Kick/raw/refs/heads/main/index.html)** and open it in Chrome. The full game fits in one file, including the 3D barrel, stadium, car, fonts and sound engine. It works offline and requires WebGL 2.

![Car Bowl Kick cover art](cover.webp)

## Controls

| Action | Keyboard |
| --- | --- |
| Accelerate | W or ↑ |
| Steer | A and D or ← and → |
| Brake | S or ↓ |
| Reset before the lock line or kick | R |
| Pause or resume | Escape or P |
| Sound | M |
| Choose bowling or field goals at the menu | 1 or 2 |

Touch controls appear on touch devices. After each run, choose **Replay** to see the impact from the side. Press Space to return to the scorecard.

## Car Bowling

Aim the chevrons at the pins. The instant the tip of the scoop crosses the yellow lock line, the car commits to its heading and coasts to the rack. The car moves to a different starting position each frame. Take short steering taps early in the approach so you have room to straighten out.

A game lasts ten frames. A strike adds the next two rolls as a bonus. A spare adds the next roll. Frame ten awards extra rolls to complete either bonus. The running score includes known bonuses, and the scorecard fills each total when all its bonus rolls are settled. A perfect game scores 300.

## Field Goals

Take five kicks from 25, 32, 40, 48 and 56 yards. Each good kick earns three points. Build up speed, steer toward the blue barrel and release the steering keys when lined up. For an angled kick, hitting the left side of the drum sends it to the right and vice versa.

The barrel launches automatically when the scoop reaches it. Speed, approach angle and the contact point determine the flight. The scoring check accounts for the tumbling barrel's width and height as it crosses the posts. A drum that hits the ground first, rattles an upright or clips the bar earns zero.

## Hosting and source

For GitHub Pages, use **Deploy from a branch**, **main**, **/ (root)**. No build step is required for hosting. Personal bests are stored in the browser when storage is available.

The checked-in `index.html` is generated. To edit, work in the JavaScript modules, `style.css` and `shell.html`. To rebuild or run the tests with a local development setup, run `npm install`, then `npm test` and `npm run build`. The tests cover scoring, steering lock, pin collisions and kick trajectories. Players only need the HTML file.

## Credits

- [Barrel 03](https://tbenitz.github.io/Photoreal-Nature-3D/#barrel_03) by [Serhii Khromov on Poly Haven](https://polyhaven.com/a/barrel_03), CC0. The original GLB from Photoreal-Nature-3D is embedded in the game and scaled for play.
- Three.js, cannon-es, Anton and Barlow are distributed under the licenses in [LICENSES.txt](LICENSES.txt).
- The car, pins, arena, and sound effects are built in code. The menu uses generated cover artwork.
