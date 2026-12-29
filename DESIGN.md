# Design

Transport signage. A network is a line with stops, so the site looks like one: black sign header, signal yellow, nine numbered stops.

- **Type:** Barlow Condensed for signs (headings), Barlow for reading. Monospace only for commands.
- **Yellow** `#ffc900` marks where you are and the main action. It never encodes data.
- **Data colours** are four, in fixed order: blue, orange, teal, plum. They pass colour-vision checks in both themes, on the figure panel.
- **Verdicts** always have a shape as well: square regular, diamond tolerated, cross discarded.
- **Figures** sit on a grey panel. Questions and worked examples have an outline and no fill.
- **Parameters come first** in a figure, above the legend and the drawing, so the numbers are read before the picture. Buttons that step through a sequence stay beside what they advance.
- **SVG** is drawn at its real pixel width, so text stays at 14 px on a phone. Labels never overlap or leave the frame.
- Long formulas break at an operator. Wide tables scroll inside their box with a shadow on the hidden side.
- Copy is short and plain. A caption never repeats what the figure shows.
