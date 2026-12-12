# EntryPoint Builder

A 100% client-side, interactive skill tree planner for the Roblox game **Entry Point**, usable on both PC as `.rbxl` and Mobile as [Web.](https://gold-tophat.github.io/entrypoint-builder/)

> **Version 0.6** - Supports the **Entry Point Legacy** skill tree (*Freelancer's Cut* support is not included yet), includes a Web Port.

---

# Demo
*These are demos for the .rbxl, however the website version works closely and almost the same.*
| Auto Build Statistics | JSON Import & Export |
| :---: | :---: |
| <img width="420" alt="buildimportandstatisticsdemo" src="https://github.com/user-attachments/assets/4a9eba89-5ac8-4a5e-92b5-8131b6e9eb00" /> | <img width="420" alt="buildimportdemo" src="https://github.com/user-attachments/assets/bfb2ce1e-149d-4f1a-8f66-6e32b6af2e5f" /> |

| Build Settings & Sandbox Mode | Multi-Term Filtering |
| :---: | :---: |
| <img width="420" alt="buildsettingsdemo" src="https://github.com/user-attachments/assets/a9d976da-eb7d-4473-9671-427c49ff5b5f" /> | <img width="420" alt="buildfilterdemo" src="https://github.com/user-attachments/assets/0b20cea4-c9ce-4bc1-ac9a-295d4d2ec91a" /> |



---

# Features

* **Auto-Noding:** Click any perk anywhere on the tree to automatically find and unlock the shortest path (via BFS) from your current build. Click an unlocked perk again to refund it (with automatic dependency/orphan checks).
* **JSON Build Sharing:** Exports and imports builds via JSON for easy sharing across Discord and forums.
* **Filtering:** Search comma-separated perk names (e.g., `speedhack, out of sight`) or toggle category filters (`Weapon`, `Class`, `Unique`) to highlight matching nodes across the tree.
* **Detailed Build Statistics:** Automatically calculates your hybrid class title, current level, spent points, unlocked Major Perks/Masteries, and stacked minor perk bonuses.
* **Accurate Tooltips & Cinematic Mode:** Hover any node to view perk descriptions and affected weapons, or press `F2` to hide the HUD for clean screenshots.
* **Website:** A website so you don't have to open up Roblox Studio, this includes mobile support.
  * **Autosaving:** Local autosaving is included, in the case you refresh your builder page by accident.
  * **Link Sharing:** Automatically generates a link for you to share on sites like Discord and renders a preview card.
  * *Notice: The Website designs will not match with the .rbxl, this is due to html limitations.*

---

# Planned Features
* **Freelancer's Cut Support:** Support for the newer engine of Entry Point that Cishshato is developing is soon.

---

# Getting Started
"How do you open the builder?"

### .rbxl (PC only)
1. Download the latest `.rbxl` file from the repository (or **Releases**).
2. Open the `.rbxl` file in **Roblox Studio**.
3. Press **Play** in the top-left corner (blue triangle) and start building.

*(Everything runs 100% client-side, no server setup, API keys, or external plugins required.)*

### Website (PC, Mobile)
1. [Open EntryPoint Builder.](https://gold-tophat.github.io/entrypoint-builder/)
2. That's about it.

---

# Controls
Actually, there are two separate keybinds for the website and .rbxl.

### .rbxl/Website PC
| Input | Action |
| :--- | :--- |
| **Left Click (Node)** | Auto-path & unlock perk / Refund unlocked perk |
| **Click + Drag** / **`WASD`** / **Arrow Keys** | Pan across the skill tree canvas |
| **Scroll Wheel** / **`+`** / **`-`** | Zoom in and out (centered on cursor) |
| **`R`** | Reset canvas zoom and position |
| **`F2` / `X`** | Toggle Cinematic Mode (hide/show HUD) |

### Website Mobile

| Input | Action |
| :--- | :--- |
| **Tap (Node)** | View node's perk description |
| **Tap (While Node Selected)** | Auto-path & unlock perk / Refund unlocked perk |
| **Drag** | Move canvas position |
| **Pinch** | Zoom in and out |
| **4x Tap (Empty Canvas)** | Toggle Cinematic Mode (hide/show HUD) |


---

# Credits & Disclaimer

* **Developed by:** `@gold.tophat` / `@eui_c` (Discord / Roblox) - solo project, free and open-source forever.
* **Inspiration:** Inspired by [Deepwoken Builder](https://deepwoken.co).
* **Disclaimer:** Not affiliated with Cishshato. *Entry Point* perk icons, names, and descriptions belong to Cishshato.

---

# License

Original code and UI framework are licensed under the **GNU General Public License v3.0 or later (`GPL-3.0-or-later`)** - see the [LICENSE](LICENSE) file for details.

