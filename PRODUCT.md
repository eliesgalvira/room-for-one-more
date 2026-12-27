# Product

A student has a written final in network infrastructure and wants to pass it well. The exam asks for numbers and short reasons, on paper, in 2 h 15 min.

## Order

Lessons follow the marks each topic took in ten past finals: policing 22, access 19, Wi-Fi air time 18, rings 14, SDH 13, contention 8, Ethernet 6. IP and transport took none of their own. They are lessons 8 and 9, marked "labs only". The mock final rounds the weights to quarter marks.

Each lesson goes: one idea, a figure to play with, a worked example to uncover step by step, what to learn by heart, problems.

## Conventions

Where textbooks differ, the site follows the exam and says so on the page.

- Leaky bucket: the first packet finds `X' = 0` and counts as tolerated. `X' = L` still passes.
- Two buckets: each keeps its own memory, and the verdicts are crossed at the end. ATM standards update both only if both accept.
- Jumping window: the excess is charged to the next window. A discarded packet leaves no debt.
- 802.11g frame: `26 µs + 4 µs · ⌈(22 + 8 · bytes) / 4R⌉`. 802.11b uses the short preamble, 96 µs.
- A-MSDU: LLC/SNAP is counted once per batch. The standard repeats it for every packet.
- SDH utilisation: container tributary rates over the line rate, with 34.368 Mbit/s for a VC-3. The other reading, with the rates customers asked for, is taught beside it. Every question says which one it wants.
- Transmission errors in the saturation model: with basic access a spoiled data frame costs as much as a collision. With RTS/CTS it costs a whole exchange.
- TCP window that fills a link: RTT is propagation only, so it covers RTT plus one segment.
- Ring cut: loopback at the cut by default, reroute at the source as the alternative.

## Not here

No accounts, no analytics, no saved progress. A mock paper survives a reload of its tab and nothing else. The site never names a university, a course or a teacher, and all statements are its own. No drill or test may reuse the numbers of a past exam: choose pools that cannot produce them.
