# Codex Development Guide — Human Digestive System / Tahun 3

## 1. Execute the project, not just propose code

Build a working Edcloud science tool in the current workspace using HTML, CSS and vanilla JavaScript. Read `Edcloud-Science-Tool-Development-Guide(1).md` if supplied (also accept its name without `(1)`). Follow that guide and the requirements below. Inspect existing files first; preserve working functionality. Implement, run available tests, and report actual results. Do not invent test results or claim production readiness without verification.

Suggested repository name: `tools-HumanDigestiveSystem-ScienceYear3`.

## 2. Reference project and branding (mandatory)

- UI/layout reference: https://github.com/production248/tools-SmartGeometryLab-MathYear2
- Official logo: https://github.com/production248/tools-SmartGeometryLab-MathYear2/blob/main/edcloud-app-icon.png
- Raw logo: https://raw.githubusercontent.com/production248/tools-SmartGeometryLab-MathYear2/main/edcloud-app-icon.png
- Inspect README.md, index.html, index-preview.html, styles.css, app.js, shared-components-loader.js and relevant assets. Reuse actual CSS variables, fonts, header, activity tabs, buttons, guide components and feedback where applicable. If frontend-design skill is installed, use it without overriding brand requirements.
- Use the original local `edcloud-app-icon.png` for header logo, favicon and app icon. Do not generate, modify or substitute a logo. If reference access fails, report it and use supplied local reference files; do not invent a new brand design.
- Cream-yellow overall UI, chocolate-brown experiment panel, warm yellow primary buttons, rounded cards; follow actual reference styling. Keep the visual focus on the experiment. No score, stars, leaderboard, or unnecessary challenge mode.
- Retain production authorization and shared-component integration per reference. Keep local preview separate from production. Never remove authorization for deployment convenience, embed credentials, or put tokens in URLs/logs/storage. If dependencies or authorized environment are unavailable, report unverified integration.

## 3. Curriculum scope

Year 3 Science, Unit 3 Manusia / 人类 / Humans. SJKC textbook digestion section starts at printed p.40 (summary p.48); SK textbook digestion section starts at p.49 (process and sequence pp.49–53, interfering behaviours p.54). Use the supplied textbooks if available, and distinguish curriculum content from simulation design. One shared codebase for SK/SJKC.

SK textbook sequence: Mulut → Esofagus → Perut → Usus → Dubur. SJKC sequence: 口腔 → 食道 → 胃 → 小肠 → 大肠 → 肛门. Internally implement six stages for both. SK shows Usus as a parent group containing Usus kecil and Usus besar; show five main sequence items if SK curriculum mode is selected, with two intestine sub-stages. SJKC shows six. Curriculum mode and language are independent; default SK BM, SJKC Chinese (use explicit initialization configuration, not browser language alone).

| BM | 中文 | EN |
|---|---|---|
| Mulut | 口腔 | Mouth |
| Esofagus | 食道 | Oesophagus |
| Perut | 胃 | Stomach |
| Usus kecil | 小肠 | Small intestine |
| Usus besar | 大肠 | Large intestine |
| Dubur | 肛门 | Anus |

Teaching goals: identify organs and their order; explain how food changes; understand nutrient absorption and remaining water absorption; understand undigested residue leaving the body. Digestion is not simply absorption; food is broken down and nutrients are absorbed. Small intestine absorbs most nutrients and also water; large intestine absorbs remaining water. Rectum stores stool before elimination through anus. Keep additional anatomy terms optional, not required memorization. Do not depict each food's exact chemistry or actual digestion time. Particle colours and timing are simplified educational representations. Internal processes are involuntary; controls operate the simulation, not the student's real organs.

## 4. Assets — nine approved source images

Scan actual file names and formats, including duplicate extensions, before coding. Preserve originals in assets/source; make normalized working copies, with extensions matching actual bytes. Do not regenerate approved images without a concrete need.

| Image | Preferred basename (extension follows actual format) |
|---|---|
| 1 | digestive-system-overview |
| 2 | digestive-mouth-cross-section |
| 3 | digestive-oesophagus-cross-section |
| 4 | digestive-stomach-cross-section |
| 5 | digestive-small-intestine-cross-section |
| 6 | digestive-large-intestine-cross-section |
| 7 | digestive-rectum-anus-cross-section |
| 8 | digestive-food-stages-asset-sheet |
| 9 | digestive-science-lab-background |

All images are 16:9 rendered assets, not actual 3D meshes. Source overview may be named `Human_digestive_system_education…_88593bb1.jpg`; mouth may have `.jpg.jpg`; stomach, food sheet and lab may have timestamped PNG names. Match by actual content and avoid renaming bytes to the wrong format. If assets are missing, report exact names. Do not fabricate substitutes without approval.

- Image 8: 3 rows x 5 columns; rows grape, biscuit, rice; columns intact, chewed fragments, bolus, semi-liquid mixture, residue. Extract 15 individual transparent PNG/WebP assets using actual bounding boxes with generous margins; preserve disconnected crumbs and rice grains. Do not erase white rice or tooth pixels by global white threshold. Use careful masks, edge-connected background removal plus manual correction if needed. Verify alpha, halos, shadows and edges. Keep original sheet.
- Image 1: retain complete model, crop unnecessary side white space in derived asset if helpful. Use a carefully verified silhouette mask if overlaying on lab; retain translucent blue body and anatomical details. If masking quality is poor, use a clean white anatomy display panel rather than a badly cut-out image.
- Images 2–7: retain source framing; white clinical-style scene panel is acceptable. Use layer masks, organ-specific overlays and calibrated coordinates. Do not force white-background closeups into lab scene if compositing looks unnatural. Lab image mainly supports overview/intro; subtle dimming may help readability.
- Create a scene manifest defining original dimensions, normalized coordinate hotspots, paths, masks, anchors and crop bounds per image. Use an SVG viewBox or equivalent transform matching image object-fit; overlay alignment must remain correct on resize/fullscreen. Do not guess coordinates without inspecting actual images. Verify small-to-large intestine connection and rectum outlet visually before placing paths. In image 7 the opening is closed-looking; use a minimal simulated opening mask or a simplified inset rather than depicting residue crossing intact body tissue.

## 5. Layout and common controls

Title: Pengembaraan Sistem Pencernaan / 人体消化之旅 / Digestive System Adventure. Two activity tabs only in V1: Kenali Organ Pencernaan / 认识消化器官 / Explore Digestive Organs; Perjalanan Makanan / 食物消化之旅 / Food Journey. Defer eating-habits activity to V2; no extra image generation now.

Desktop: reference header; activity tabs; main experiment panel with overview model on left and larger close-up on right, or a responsive equivalent with closeup dominant. Labels must not obscure organs. Show current stage and short teaching sentence. Bottom compact transport controls: Previous, Auto Play/Pause/Resume, Next, Reset. Keep contextual action near closeup, not scattered over multiple panels. On phones stack panels and controls without overflow; ensure large touch targets. Preserve fullscreen and exit, global sound, student guide, teacher guide. No duplicate progress panels.

All UI, instructions, organ labels, feedback and accessible names in BM/Chinese/English. Use separate translation dictionary. Language change must not reset stage, food, progress or playback. Use optional speech synthesis only if usable voices available; no fake audio availability. Provide text regardless. Use explicit language mapping ms-MY, zh-CN (or appropriate installed Chinese voice), en-GB; cancel previous speech on new request.

## 6. Mode A — Explore organs

Default view: full model with six accurate interactive hotspots. Click/tap or keyboard-select an organ: highlight only that organ (mask/outline, not a generic circle over the body), gently dim others, show corresponding closeup and a short function description. Allow show/hide labels. No mandatory quiz, score or continuous challenges. Optional gentle reveal of function on click is sufficient. Use images 2–7 as detail views. Keep all hotspots usable at mobile sizes and when labels hidden.

Suggested short teaching text (translate faithfully and keep the textbook terms):
- Mouth: teeth chew food into smaller pieces; tongue mixes food with saliva.
- Oesophagus: muscle contractions push swallowed food towards the stomach.
- Stomach: muscles mix food with gastric juices, breaking it down into a thick mixture.
- Small intestine: digestion continues and nutrients are absorbed into the body.
- Large intestine: remaining water is absorbed and residue forms stool.
- Anus: stool leaves the body through the anus; rectum holds it beforehand.

## 7. Mode B — Food Journey (main interactive activity)

Default MANUAL. Select grape, biscuit or rice, drag food to the mouth (provide tap-to-feed and keyboard alternative), then operate each phase. Actual actions must change progress and visible food state, not just trigger a prerecorded slideshow. Use approved source art. Keep student-facing text short. Allow teacher Auto Play to run the same state transitions automatically. In manual mode, Next only becomes available after current stage completes; Previous restores a deterministic prior stage state and permits replay. Do not require repeated unnecessary popups.

| Stage | Student action | Actual visual behaviour |
|---|---|---|
| 1 Mouth | Drag/tap food into mouth; click Kunyah / 咀嚼 / Chew repeatedly (about five simulated steps) | Lower jaw and teeth move locally, tongue moves subtly, food breaks into progressively smaller fragments, saliva mixes; intact → fragments → bolus. Last step enables swallow/Next. Five is simulation steps, not a recommended real chew count. |
| 2 Oesophagus | Press and hold simulation control; release pauses; keyboard/toggle alternative | Move bolus along calibrated internal path. A travelling contraction wave behind the bolus narrows wall locally and propels it towards stomach. Do not show it simply falling. |
| 3 Stomach | Hold mix control; release pauses | Local stomach wall movement, gastric juice layer within cavity, mixing motion, bolus progressively becomes semi-liquid mixture. Use clipping so food/liquid never leave stomach walls except through outlet. |
| 4 Small intestine | Start absorption simulation (tap/hold as appropriate) | Move mixture through exposed intestinal lumen; golden nutrient particles cross wall toward body/blood transport indication, residue remains and moves onward. Use a localized magnified inset/zoom if image 5 cutaway is too small. Avoid creating a false connection between loops. |
| 5 Large intestine | Start water absorption simulation | Residue progresses through the colon in correct order; blue particles representing remaining water cross wall; residue becomes smaller/firmer, then moves toward rectum. |
| 6 Anus | Tap to simulate elimination | Stool travels through rectum and exits anal opening in a simplified, non-graphic representation. Avoid unrealistic pathway through body silhouette. Show complete route, then success modal once. |

Use a simplified shared stool sprite or procedural rounded brown shape only if the sheet's residue cannot serve; do not use poop emoji, gross effects or exaggerated toilet sounds. State clearly that animations are time-compressed simulations. No real medical claims about nutrient percentages or exact digestion duration.

## 8. Animation implementation (2.5D, not fake full 3D)

- Implement HTML image layers + SVG paths/masks/clipPaths + CSS transforms + Canvas particles where useful; JS controls state/progress. No framework, Three.js or runtime dependencies unless separately approved.
- Layer and isolate only parts that move. Mouth: jaw/teeth/tongue masks, stable anchor; avoid doubled teeth, detached jaw or revealing missing background pixels. Reconstruct small hidden portions only if feasible and verify. If source cannot support convincing movement, use a clearly marked simplified local animation/inset and report what additional layer assets are needed. Do not simply bounce the full image.
- Oesophagus: calibrated path, moving contraction band and local wall deformation; mask the bolus within lumen. Stomach: deform local walls subtly, clip liquid and particles to cavity, blend food sprites progressively. Small/large intestine: animate within visible cutaway, then communicate transitions along overview route; do not draw food across solid tissue. Keep background stationary. Use soft highlights sparingly, not permanent rings or flashing overlays.
- Use smooth frame timing (requestAnimationFrame or suitable Web Animations/CSS with synchronized progress). Keep transitions short; suggested stage demonstration several seconds, adjustable after actual testing. Hold-to-progress must work with pointerdown/up/cancel, lost capture, keyboard and touch. Reduced-motion mode retains essential progress and static changes. No unnecessary animation while idle.
- Deterministic stage state machine: foodSelected, fed, stageIndex, progress, foodForm, playbackMode, paused, completed, runId. Keep one active animation loop; cancel obsolete work on reset, tab switch, previous/next or playback mode change. Protect against rapid repeated taps and overlapping timers. Auto Play uses the same reducer/actions as manual and pauses/resumes exact progress. Manual switch preserves current progress. Switching activity tabs resets other activity and stops its animation/speech/SFX; retain language, school mode and sound preference. Reset restores initial food and stage selection with no residue/particles/modal remaining.

## 9. Sound and background music

Inspect and audition existing assets/sounds, assets/music and reference project resources. Reuse suitable licensed tracks. If missing, use gentle original Web Audio effects or properly licensed local audio; document sources/licenses in assets/CREDITS.md. Do not download copyrighted or unknown-license material or hotlink remote audio. If music cannot be sourced safely, report it rather than faking availability.

SFX: light chew on actual chew action, soft swallow at transfer, gentle mixing sound during stomach mixing, subtle nutrient absorption chime and water absorption sound synchronized to visible particles, restrained completion sound. No gross bowel sounds. BGM: soft instrumental loop without lyrics, default suggested BGM 10–15%, effects 25–40%, tune after audition. Audio only after user gesture. Preload short clips; single BGM instance; no playback stacking. Global Bunyi/声音/Sound control immediately mutes BGM, SFX and narration. Pause/reset/tab change/page hide must cancel or pause appropriate audio and timers; resume appropriately. Completion modal closing must stop its effects and keep result visible.

## 10. Completion, file structure, testing

Completion modal only on actual completion, center screen, large friendly text, X close, gentle bounce/glow/confetti, short success audio. Message BM: Tahniah! Kamu telah menyelesaikan perjalanan makanan. Badan menyerap nutrien yang diperlukan dan menyingkirkan sisa makanan yang tidak tercerna. Chinese: 恭喜！你完成了食物消化之旅。身体吸收所需的营养素，并排出未被消化的食物残渣。 EN: Well done! You have completed the food journey. The body absorbs the nutrients it needs and eliminates undigested food residue. Buttons replay/reset and finish; closing keeps final state. No continuous challenge.

Suggested structure (adapt to actual repo; preserve required shared/auth files):
```
index.html
index-preview.html
edcloud-app-icon.png
css/styles.css
js/app.js
js/content.js
js/scenes.js
js/audio.js
assets/source/
assets/anatomy/
assets/food/
assets/backgrounds/
assets/sounds/
assets/music/
assets/CREDITS.md
README.md
```

Acceptance checklist (actually run and report results):
- Official logo/favicon; reference style and production/preview separation.
- Verify all nine originals are resolved and 15 food sprites correctly cropped, including white rice; no broken resource paths.
- Verify organ hotspots, all three languages, SK grouping and SJKC six-stage sequence. Language switching preserves active state.
- Test each food through all six stages in manual and automatic mode; verify hold/release, pause/resume, previous/next, reset, switching tabs, rapid clicks, keyboard and touch. Ensure no duplicate animations, modal or audio.
- Check stage-specific masks and motion, no floating food outside cavity, no duplicated teeth or incorrect pathways; verify small-intestine zoom and final outlet.
- Test responsive layout, classroom projection, fullscreen, mute, audio gesture restrictions, reduced motion, and console/network errors. Inspect screenshots of representative screens using available browser tools. Check actual audio quality where possible.
- Do not claim tests not run. List missing assets, access limitations, known visual compromises and any additional source-layer requests with exact purpose. Do not remove needed auth/shared files or test source. Clean only confirmed temporary screenshots/results/cache/dependencies not needed at runtime.

Implement now. Prioritize a polished, scientifically accurate manual food journey and reusable explore mode before any extra content. Do not stop at a plan or pseudo-code. If production access or assets are missing, complete what can be safely developed and clearly report blockers.
