# TypeMotion — Kinetic Typography Studio

TypeMotion is an interactive kinetic typography studio for creating animated text compositions, experimenting with typography, and designing motion-based visual experiences.

## Features

- Interactive typography canvas
- Text and font customization
- Font size, weight, spacing, and alignment controls
- Text color and background customization
- Motion presets and animation effects
- Timeline-based animation workspace
- Keyframe editing
- Layer management
- Animation speed and duration controls
- Live animation preview
- Composition presets
- Undo and redo
- Export supported animation and image formats

## Technology Stack

- Python
- Flask
- Flask Blueprints
- HTML5
- CSS3
- JavaScript
- Bootstrap 5
- CSS Animations and Transforms
- SVG / Canvas
- JSON file-based storage

## Project Structure

```text
TypeMotion/
├── app.py
├── config.py
├── requirements.txt
├── data/
├── blueprints/
│   ├── auth/
│   ├── dashboard/
│   ├── projects/
│   └── editor/
├── templates/
├── static/
│   ├── css/
│   ├── js/
│   └── assets/
└── README.md
```

## Installation

```bash
git clone YOUR_REPOSITORY_URL
cd TypeMotion
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Visit `http://127.0.0.1:5000/`.

## Storage

Uses local JSON files for project information and browser storage for appropriate editor preferences. Animation rendering uses browser technologies without external AI services or API keys.

## Design Direction

A bold experimental visual identity combining near-black backgrounds, warm white typography, pink, electric lime, and violet accents.

## Project Goal

To make kinetic typography creation accessible through an interactive browser-based motion design environment.
