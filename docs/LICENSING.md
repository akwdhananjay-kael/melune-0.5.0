# Licensing: decision needed from the project owner

The software licence has **not been chosen**, so this repository currently has no LICENSE file and, legally, others have no permission to reuse the code. The project notes say MIT or Apache-2.0 are under consideration. Both are permissive and fit self-hosting and contributions:

| | MIT | Apache-2.0 |
|---|---|---|
| Length | very short | longer |
| Patent grant from contributors | not explicit | explicit, with retaliation clause |
| Notices to keep | copyright + licence | copyright + licence + NOTICE, marked changes |

Either works. Apache-2.0 is the safer choice if patents may matter; MIT is the simplest. To adopt one: copy its official text from https://opensource.org/license/mit or https://www.apache.org/licenses/LICENSE-2.0.txt into `LICENSE`, put your name and year in the copyright line, add `"license": "MIT"` (or `"Apache-2.0"`) to package.json, and update the About screen's Open source row.

The licence covers **software only**. Music is separate: this project grants no rights to any recordings or compositions, the server hosts none, and each provider's content is governed by that provider's licence and terms. The sample catalogue is invented demo data. Fonts (Sora, Manrope) are under the SIL Open Font License. I am not a lawyer; consider a quick check by one before release.
