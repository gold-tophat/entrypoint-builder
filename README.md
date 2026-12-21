# <img src="./docs/assets/logo.svg" alt="EntryPoint Builder Logo" width="32" height="32" align="absmiddle" /> EntryPoint Builder

A 100% client-side, interactive skill tree planner for the Roblox game **Entry Point**, usable on both PC as `.rbxl` and Mobile as [Web.](https://entrypoint-builder.pages.dev)

> **Version 1.2** - Supports the **Entry Point Legacy** and **Entry Point Freelancer's Cut** skill tree, includes a Web Port.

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
* **Filtering:** Search comma-separated perk names (e.g., `speedhack, climber`) or toggle category filters (`Weapon`, `Class`, `Unique`) for Legacy and (`Minor`, `Major`) for FC to highlight matching nodes across the tree.
* **Detailed Build Statistics:** Automatically calculates your hybrid class title, current level, spent points, unlocked Major Perks/Masteries, and stacked minor perk bonuses.
* **Accurate Tooltips & Cinematic Mode:** Hover any node to view perk descriptions and affected weapons, or press `F2` to hide the HUD for clean screenshots.
* **Community Builds:** Want to send a short-link to your friend, or even share it across the whole EP community? Here you go.
  * **Notice**: The .rbxl will not allow you to publish builds for security reasons.
* **Website:** A website so you don't have to open up Roblox Studio, this includes mobile support.
  * **Autosaving:** Local autosaving is included, in the case you refresh your builder page by accident.
  * **Link Sharing:** Automatically generates a link for you to share on sites like Discord and renders a preview card.
  * *Notice: The Website designs will not match with the .rbxl accurately, this is due to HTML/CSS limitations.*
* **Freelancer's Cut Support:** Released v1.0, support for Combat Trainings, all features above are included.
  * **Wiki:** Alongsides that, it also has a built-in Wiki.
  * **Combat Training:** Accurate Combat Training, 8 points maximum.

---

---

# Getting Started
"How do you open the builder?"

### .rbxl (PC only)
1. Download the latest `.rbxl` file from the repository (or **Releases**).
2. Open the `.rbxl` file in **Roblox Studio**.
3. Press **Play** in the top-left corner (blue triangle) and start building.

*(Everything runs 100% client-side, no server setup, API keys, or external plugins required.)*

### Website (PC, Mobile)
1. [Open EntryPoint Builder.](https://entrypoint-builder.pages.dev)
2. That's about it.

---

# Controls
Actually, there are two separate keybinds for the website and .rbxl.

### .rbxl/Website PC
| Input | Action |
| :--- | :--- |
| **Left Click (Node)** | Auto-path & unlock perk / Refund unlocked perk |
| **T (Node)** | Opens the wiki for that node if it has an entry. |
| **Click + Drag** / **`WASD`** / **Arrow Keys** | Pan across the skill tree canvas |
| **Scroll Wheel** / **`+`** / **`-`** | Zoom in and out (centered on cursor) |
| **`R`** | Reset canvas zoom and position |
| **`F2` / `X`** | Toggle Cinematic Mode (hide/show HUD) |

### Website Mobile

| Input | Action |
| :--- | :--- |
| **Tap (Node)** | View node's perk description |
| **Tap (Node Wiki Tooltip)** | Opens the wiki for that node if it has an entry. |
| **Tap (While Node Selected)** | Auto-path & unlock perk / Refund unlocked perk |
| **Drag** | Move canvas position |
| **Pinch** | Zoom in and out |
| **4x Tap (Empty Canvas)** | Toggle Cinematic Mode (hide/show HUD) |

---

# FAQ

**Q: Who and what is this for?**  
**A:** I know I'm not the only Entry Point player who got tired of counting perk points manually in art programs. I believe that builders for games like this should be more common.

**Q: Is the .rbxl file safe? Does it contain any malware or backdoors?**  
**A:** Yes, it is 100% safe, there aren't any malicious code bits, the .rbxl code is open-sourced and licensed to allow you to view and read the Luau scripts yourself.

**Q: Should I use the Website or the .rbxl?**  
**A:** Use the Website if you plan on sharing builds through links instead of codes, or are on mobile. Use the .rbxl if you wish to modify the Luau scripts directly or for offline access.

**Q: Why doesn't the Website look 100% identical to the .rbxl?**  
**A:** Roblox UI elements don't translate one-to-one into standard HTML/CSS, so the web port adjusts the layout for performance and mobile users while still keeping all the same features.

**Q: Can I share builds between the Website and the .rbxl?**  
**A:** Yes, this is an intended feature of the Builder, if you exported a builder code on the Website and wished to import it into the .rbxl (and vice versa) you can.

**Q: Does EntryPoint Builder have an official Discord/Community/Other Social Media?**  
**A:** Besides the Community Builds feature, no. Moderating social media for me is a waste of time, but I do give permission for anyone out there to create community servers.

**Q: Why not just register your own website instead of using GitHub?**  
**A:** No purpose, the only benefit is a custom domain which I couldn't care less about

**Q: Can I contribute or report a bug?**  
**A:** Yes you can. Submit a pull-request or contact me on Discord with details. You may contact me if it is for a feature suggestion or bug report. Title your reports clearly or your report may not be handled.
 
---

# Credits & Disclaimer

* **Developed by:** `@gold.tophat` / `@eui_c` (Discord / Roblox) - solo project, free and open-source forever.
* **Inspiration:** Inspired by [Deepwoken Builder](https://deepwoken.co).
* **Disclaimer:** Not affiliated with Cishshato. *Entry Point* perk icons, names, and descriptions belong to Cishshato.

---

# License

Original code and UI framework are licensed under the **GNU General Public License v3.0 or later (`GPL-3.0-or-later`)** - see the [LICENSE](LICENSE) file for details.

