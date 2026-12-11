# 🕰️ The 7½ Deaths of Evelyn Hardcastle: Hour by Hour

> 🔍 *Where was everyone when the clock struck eleven?*

An unofficial, fan-made **interactive map** of Stuart Turton's murder mystery, in **pixel art** or **3D**. Watch the day of the masquerade ball at **Blackheath** unfold room by room: who sits in the library, who sneaks through the woods, who ends up face-down by the reflecting pool. 🎭

### 👉 [Open the pixel map](https://heyjewelbeetle.github.io/7-Deaths-of-Evelyn-Hardcastle-Map/) · [Open the 3D map](https://heyjewelbeetle.github.io/7-Deaths-of-Evelyn-Hardcastle-Map/classic.html)

🎨 **Two looks, same story.** Switch any time with the **Look: Pixel / 3D** buttons at the top:

- 👾 **Pixel**: a lit pixel-art dollhouse seen from above, with day and night lighting
- 🏰 **3D**: an illustrated isometric model you can spin 360°, with both floors stacked

The map remembers the look you picked.

---

## ⚠️ Spoiler warning

This map follows **the whole book**: even the basic view shows who gets hurt, who dies, and when. 📖 Read the novel first if you can!

The final twists stay hidden behind the **Spoilers** button, and the map asks before it shows them. 🙈

---

## ✨ What you can do

| | |
|---|---|
| ⏯️ **Play the day** | Press ▶ and watch everyone walk the halls in step with the story clock |
| 📚 **Go chapter by chapter** | Jump through all 60 chapters and see who narrates each one |
| 👣 **Follow someone** | Tap any figure (or its name in the list) and the camera tracks them, with their full route for the day |
| 🔎 **Character close-up** | Zoom right in on whoever you're following |
| 🏚️ **Two floors** | Switch between the ground floor and the first floor; people climb the stairs and use the doors |
| 🗺️ **The whole estate** | Zoom out to the lake, the forest, the graveyard, the stables, the gatehouse and the wishing well |
| 🌅 **Day and night** | The light follows the clock: dawn, noon, an orange dusk, then lamps glowing in every window 🕯️ |
| 💬 **Who's talking** | Little speech bubbles when characters meet, and *z z* when someone sleeps 😴 |
| 🟡 **Aiden's hosts** | Highlight the bodies Aiden wakes up in |
| 🔴 **Villains** | Highlight the footman and his allies (spoiler!) |
| 🕯️ **19 years earlier** | Replay the morning Thomas died by the lake |
| 🔄 **Spin the house (3D)** | Drag to rotate the model all the way round |
| 👗 **Costumes** | Michael's sun mask, Evelyn's ball gown, and two very different Plague Doctors |

---

## 🎨 How it's drawn

### 👾 Pixel look (`index.html`)

Everything is **procedural pixel art**: no sprite sheets, no pasted pictures. 🧱

- 🏛️ The house is a roofless dollhouse seen from above: marble checkerboard hall, polished ballroom, library shelves, bedrooms with their beds and rugs.
- 🌲 Trees, hedges, headstones and roofs are painted from shapes, forms and materials, then **lit** by the engine.
- 💡 Light and shadows are computed with the **pixelcore** WebGL2 engine (in `engine/`).
- 🛟 On graphics cards that can't build its shaders, the map switches to a 2D canvas fallback with the same art.
- 🧍 Every character is a little pixel figure built from the book's descriptions: hair, clothes, masks, hats, canes and all.

### 🏰 3D look (`classic.html`)

- 🧭 An isometric SVG model of the house and grounds that you can **spin a full 360°**.
- 🪜 Both floors are stacked with stairs and doors, laid out after the book's own map.
- 🛋️ Furniture, beds and sofas in 3D; the sky changes colour with the hour.
- 💥 Little animations for walking, talking, attacks, sleeping and fainting.
- 📱 One self-contained file: no engine, works in any browser.

---

## 🚀 Run it locally

It's a static site with no build step: `index.html` is the pixel look, `classic.html` the 3D one. 🎉

```bash
git clone https://github.com/HeyJewelBeetle/7-Deaths-of-Evelyn-Hardcastle-Map.git
cd 7-Deaths-of-Evelyn-Hardcastle-Map
python3 -m http.server 8000
```

Then open **http://localhost:8000** 🌐

---

## 📌 Notes

- 🔢 Chapter numbers follow the **Brazilian edition** and may differ slightly in yours.
- ⏱️ Times the book doesn't state are marked as approximate.
- 🙏 This is a fan project, **not affiliated** with Stuart Turton or his publishers. All characters and events belong to the novel *The 7½ Deaths of Evelyn Hardcastle* (*The Seven Deaths of Evelyn Hardcastle* in some countries).

---

<p align="center">🎭 Made with love for a book that keeps you guessing 🎭</p>
