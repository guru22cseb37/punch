# 🥊 FRIEND PUNCH

An interactive, funny, arcade-style browser punching game where you can upload your friend's photo and punch away your stress!

## ✨ Features

- **3 Game Modes**
  - **⏱️ 60s Arcade**: Classic 60-second countdown with combo multipliers, critical hits, and progressive damage stages.
  - **🧘 Zen Mode (∞)**: Stress-free endless punching with no timer.
  - **🥷 Fruit Ninja Mode**: Your friend's photo launches upward from the bottom in spinning arcs—click or tap to punch them mid-air!
- **5 Hilarious Weapons**
  - 🥊 **Boxing Glove** (`POW!`, `BAM!`, `KO!`)
  - 🩴 **Flying Slipper** (`THWACK!`, `CHAPPAL!`)
  - 🐟 **Slap Fish** (`SPLASH!`, `SLAP!`)
  - 🍳 **Frying Pan** (`CLANG!`, `BONK!` with metallic clang audio)
  - 🐔 **Rubber Chicken** (`SQUEAK!`, `BAWK!` with squeaky toy audio)
- **Custom Photo Upload**: Supports `JPG`, `PNG`, and `WEBP` with automatic circular framing and non-destructive comic damage overlays (Stages 1–4).
- **Funny Speech Bubbles**: Dramatic and sarcastic reactions pop up as you punch.
- **Arcade Audio & Effects**: Web Audio API sound effects, custom round-end audio, Canvas particle bursts, screen shake, impact flash, and `localStorage` best-score persistence.
- **Responsive & Accessible**: Works on desktop and mobile (mouse click, touch tap, and Spacebar), with Mute, Pause/Resume, Fullscreen, and Web Share API + clipboard fallback.

## 🎮 How to Play

1. Open `index.html` in any modern browser.
2. *(Optional)* Click **Upload Photo** to use your friend's picture.
3. Choose a **Game Mode** and **Weapon**, then punch using **Click**, **Tap**, or **Spacebar**!

## 🛠️ Tech Stack

- **HTML5**
- **CSS3** (Responsive layout, keyframe animations)
- **Vanilla JavaScript** (Canvas API, Web Audio API, `localStorage`, Web Share API)

## 📁 Project Structure

```text
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    ├── default.jpeg
    ├── default-friend.svg
    └── Ommala Daiiiexplore ringtone fp.mp3.mpeg
```
