# Guion Maestro de Vídeo 3D Ultrarrealista — "El Estudio de Hamza"

Guía completa y *prompts* listos para copiar en **Google Veo 3, Kling, Runway Gen-4, Sora o Luma Dream Machine** y convertir el resultado en la secuencia real `frame_0001.webp … frame_0180.webp` de `copiaporthabitacion/`.

---

## 0. Reglas de Oro Antes de Generar (para que encaje perfecto con tu web)
- **Relación de aspecto:** `16:9` (`1920×1080` o `4K`), `24 fps` o `30 fps`.
- **Tipo de movimiento:** siempre **velocidad constante de brazo robótico (*motion-control camera rig*)**, **sin cámara en mano, sin cortes, sin transiciones rápidas y sin zoom bruscos**.
- **Por qué en inglés:** todos los modelos de vídeo IA actuales obedecen con mucha mayor fidelidad los términos técnicos de cámara, lente e iluminación en inglés.
- **Truco profesional:** un solo clip largo de 15–20 s suele deformar objetos al pasar por 8 espacios distintos. El resultado de calidad cine se consigue con el **Método B (7 clips cortos de 5 s encadenados usando el último fotograma del clip anterior como primer fotograma del siguiente)** y luego uniéndolos con `ffmpeg`.

---

## A. PROMPT MAESTRO ÚNICO (Plano Secuencia Continuo · 10–15 s)
*Úsalo si quieres generar una primera prueba rápida completa en Veo 3 / Sora / Kling 10s:*

```text
Photorealistic 3D architectural interior cinematography, shot on Sony VENICE 2 with a 35mm prime lens at f/2.8, mounted on a smooth robotic motion-control camera rig moving at a constant, steady, ultra-smooth speed with zero handheld shake, zero cuts, and zero jumps. No people, no hands, no readable text, no logos, no watermarks anywhere.

ENVIRONMENT & LIGHTING BIBLE (consistent throughout the entire continuous room):
A cohesive, cozy, ultra-modern European engineering home studio at dusk. Warm matte dark-charcoal plaster walls (#1B1815) accented with vertical dark walnut acoustic wood slat panels, a continuous thick dark walnut wooden workbench wrapping seamlessly around the studio perimeter at waist height, warm 2700K tungsten practical desk lamps and subtle recessed golden under-shelf LED strips casting soft volumetric pools of amber light, realistic wood grain, brushed anodized aluminum, matte black steel, subtle natural shadows, shallow depth of field, Octane/Corona architectural realism, calm uncluttered luxury minimalism.

CONTINUOUS CAMERA CHOREOGRAPHY (one unbroken rightward panoramic sweep):
[0.0s–1.8s — Main PC Desk & Subtle Zoom-Out]: The camera starts framed straight-on at eye level facing a sleek frameless matte-black ultrawide PC monitor resting on a brushed aluminum stand in the center of the walnut desk; the monitor display is completely clean, dark solid matte charcoal (blank, no wallpaper, no icons). Below the monitor on a dark wool felt desk mat sit a minimalist mechanical keyboard with one warm amber Escape key, a matte-black wireless mouse, a warm ceramic espresso mug on the right, and a matte-black brass architectural desk lamp on the left glowing softly. The camera smoothly dollies backward 0.6 meters (gentle zoom-out) and begins panning steadily clockwise to the right.

[1.8s–4.5s — Electronics & PCB Hardware Workshop]: Panning seamlessly right along the same continuous walnut workbench, we glide past vertical walnut acoustic wall slats into a clean electronics hardware workshop zone: a muted deep-teal antistatic ESD mat with subtle grid lines holding a custom green-and-copper PCB board and single-board computer, a realistic modern benchtop digital oscilloscope displaying a crisp glowing amber sine wave, a compact precision soldering station and digital multimeter, and a dark matte wall pegboard neatly holding precision screwdrivers, calipers, and small solder spools under an articulated warm workshop lamp.

[4.5s–7.2s — HomeLab & Mini Server Rack Corner]: Continuing the unbroken rightward camera pan along the same room, we arrive at a whisper-quiet matte-graphite 12U compact home-lab server rack resting neatly on the studio credenza, featuring brushed dark aluminum rails, neatly routed matte-black Ethernet patch cables, subtle tiny glowing amber and soft emerald status LEDs, and a sleek vertical dark Linux console monitor beside it glowing softly against indirect warm wall lighting.

[7.2s–9.8s — Cybersecurity SOC & Dual-Monitor Station]: Gliding smoothly further right, the camera reveals a refined dual-monitor cybersecurity monitoring desk with two thin-bezel matte-black displays on an aluminum arm showing ultra-clean, dark abstract warm-amber radar arcs and subtle network telemetry bars (no neon green matrix clichés), a compact brushed-metal hardware firewall appliance below, a dark keyboard, and a small physical USB security key.

[9.8s–12.2s — Software Architecture & Local AI Corner]: The steady rightward rotation passes a sleek dark-tinted frosted glass architecture board mounted on the charcoal wall with subtle minimalist amber geometric node-connection lines, a space-gray aluminum laptop on an angled stand, and a compact matte-black small-form-factor local AI desktop cube with a thin warm amber LED bar.

[12.2s–15.0s — Reading Library to Sunset Studio Window]: Continuing effortlessly right, the camera glides past two floating walnut bookshelves with warm under-shelf LED lighting, neatly stacked hardcover engineering books in charcoal, sand, and terracotta tones, a small minimalist indoor plant in a dark ceramic pot, and finishes smoothly facing a large matte-black steel-framed architectural studio window framing a serene golden-amber twilight sunset over soft distant hills, warm golden dusk light streaming softly across a clean walnut meeting table with two ceramic coffee cups. Ultra-clean, photorealistic, cinematic 24fps.
```

---

## B. MÉTODO PROFESIONAL ENCADENADO (8 Keyframes + 7 Clips de 5 s *Start → End Frame*)
*Este es el método que produce calidad de estudio sin que la IA mezcle ni deforme objetos.*

### Paso 1 — Genera las 8 imágenes clave (en Midjourney / Flux / Gemini / Whisk)
Pega **este bloque base** al inicio de cada una de las 8 escenas para garantizar que **todas pertenezcan a la misma habitación**:

```text
[BASE STYLE — PREFIX FOR ALL 8 KEYFRAMES]
Photorealistic 3D architectural interior photograph, Sony A7R IV, 35mm f/2.8 lens, straight-on eye-level architectural perspective, Octane/Corona photorealistic rendering. Cozy minimalist modern European engineering studio at twilight. Matte warm dark-charcoal plaster walls with vertical dark walnut acoustic wood slat panels, continuous dark walnut wooden desk spanning horizontally across the lower 24% of the frame, warm 2700K amber desk lamp lighting, natural reflections, real textures, uncluttered Apple/Dieter Rams design, generous clean dark negative space in upper corners. NO people, NO hands, NO readable text, NO logos, NO watermarks. --ar 16:9
```

Añade debajo el detalle de cada escena:

1. **Keyframe 0 (`desk.png` — Escritorio Principal):**
   > `[BASE STYLE] Centered in the upper middle sits a sleek thin-bezel matte-black ultrawide PC monitor on a minimalist brushed aluminum stand with a completely blank solid matte dark-charcoal screen (#151311, no icons, no wallpaper). On the walnut desk below rests a charcoal felt desk mat, minimalist 75% mechanical keyboard with one warm amber Escape key, matte-black wireless mouse, warm ceramic espresso mug on the right, and a matte-black architectural desk lamp with brass accent on the left casting a soft warm amber pool of light.`

2. **Keyframe 1 (`workshop.png` — Taller Electrónico / iQsense 2.0):**
   > `[BASE STYLE] Electronics & PCB hardware workshop bench. On the walnut desk sits a muted deep-teal antistatic ESD mat with subtle grid lines holding a custom green-and-copper PCB board and compact single-board computer, a modern matte-black benchtop digital oscilloscope on the left showing a crisp glowing warm-amber sine wave, a compact precision soldering station and multimeter on the right, and an overhead articulated workshop lamp. Minimalist dark matte pegboard on the back wall neatly organizing precision screwdrivers, calipers, and solder spools.`

3. **Keyframe 2 (`homelab.png` — Rincón HomeLab & Rack / AriaOS):**
   > `[BASE STYLE] Compact whisper-quiet matte-graphite 12U home-lab server rack neatly positioned on the walnut credenza, brushed dark aluminum rails, 3 server blades, clean patch panel with neatly routed short matte-black Ethernet cables, tiny subtle warm-amber and soft emerald link LEDs glowing softly. Beside the rack sits a sleek vertical dark monitor displaying minimal warm dark telemetry bars (no readable text), soft golden indirect LED strip behind the walnut acoustic wall slats.`

4. **Keyframe 3 (`soc.png` — Puesto SOC & Ciberseguridad / HFS-Sentry):**
   > `[BASE STYLE] Refined dual-monitor cybersecurity desk (no neon clichés). Two thin-bezel matte-black monitors mounted on an aluminum arm displaying ultra-clean dark charcoal abstract telemetry: subtle warm-amber concentric radar arcs on the left screen and minimal amber/emerald traffic bars on the right screen. Below on the walnut desk sits a compact brushed-metal hardware firewall appliance, dark mechanical keyboard on a felt mat, and tiny metallic USB security key.`

5. **Keyframe 4 (`dev_ai.png` — Arquitectura Software & IA Local):**
   > `[BASE STYLE] Minimalist software & local AI engineering desk. Mounted cleanly on the matte charcoal wall is a sleek dark-tinted frosted glass architecture board with subtle glowing warm-amber geometric node-connection lines (no letters or words). On the walnut desk below sits an anodized space-gray aluminum laptop on an angled stand, a compact matte-black small-form-factor local AI GPU cube with a thin warm-amber front light bar, and a dark notebook with brass pen.`

6. **Keyframe 5 (`library.png` — Rincón Biblioteca / Blog):**
   > `[BASE STYLE] Calm editorial studio reading nook. Two floating dark walnut wooden shelves on the matte charcoal wall with warm 2700K under-shelf LED glow, neatly stacked hardcover engineering books in muted charcoal, sand, and terracotta tones (blank minimal spines, no text). On the walnut desk below sits an open blank dot-grid notebook, matte-black pen, sculptural warm ceramic desk lamp, and small minimalist dark-green indoor plant in a stone pot.`

7. **Keyframe 6 (`studio_wall.png` — Pared de Estudio / Trayectoria):**
   > `[BASE STYLE] Serene uncluttered architectural gallery wall of the same studio. Vertical dark walnut acoustic wood slat panels paired with smooth matte warm-charcoal plaster washed gently by warm 2700K architectural up-lighting. Three subtle matte-black minimalist abstract frames softly out of focus in the center background. Below on the low walnut credenza rest only a small dark stone tray and minimal brass accent lamp.`

8. **Keyframe 7 (`sunset_window.png` — Ventanal al Atardecer / Contacto):**
   > `[BASE STYLE] Large sleek matte-black steel-framed architectural studio window framing a serene twilight sunset over soft distant Spanish mountain silhouettes (deep evening indigo sky fading smoothly into warm terracotta and golden amber horizon). Soft golden twilight sunbeams stream across the clean walnut meeting table below where two minimalist ceramic coffee cups rest peacefully.`

---

### Paso 2 — Genera los 7 clips de transición (*Start Frame → End Frame*, 5 segundos cada uno)
En **Kling / Runway Gen-4 / Veo / Luma**, sube `Start Frame` = Keyframe `N` y `End Frame` = Keyframe `N+1`, con este prompt exacto para cada clip:

- **Clip 1 (`desk.png` → `workshop.png`):**
  ```text
  Smooth robotic motion-control camera movement at constant steady speed, zero shake, zero cuts. Starting framed on the matte-black PC monitor and walnut desk, the camera gently dollies backward (subtle zoom-out) and pans steadily clockwise to the right along the continuous dark walnut workbench, passing vertical walnut acoustic wall slats until arriving smoothly centered on the electronics PCB workshop bench with oscilloscope, soldering station, and warm overhead lamp. Maintain identical warm 2700K twilight lighting, realistic shadows, and physical continuity. No people, no morphing artifacts.
  ```
- **Clip 2 (`workshop.png` → `homelab.png`):**
  ```text
  Smooth robotic motion-control horizontal camera pan clockwise to the right at constant steady speed, zero shake, zero cuts. Gliding smoothly off the electronics PCB workshop bench along the same continuous dark walnut desk and charcoal plaster wall with walnut acoustic slats, arriving seamlessly centered on the matte-graphite 12U HomeLab server rack and vertical Linux console monitor. Consistent warm 2700K tungsten lighting, subtle gently blinking rack LEDs, photorealistic continuity.
  ```
- **Clip 3 (`homelab.png` → `soc.png`):**
  ```text
  Smooth robotic motion-control horizontal camera pan clockwise to the right at constant steady speed, zero shake, zero cuts. Sweeping steadily from the HomeLab mini server rack along the continuous dark walnut desk and charcoal wall, arriving cleanly centered on the refined dual-monitor cybersecurity SOC station with subtle amber telemetry visuals and brushed-metal firewall appliance. Identical warm twilight lighting, crisp realism.
  ```
- **Clip 4 (`soc.png` → `dev_ai.png`):**
  ```text
  Smooth robotic motion-control horizontal camera pan clockwise to the right at constant steady speed, zero shake, zero cuts. Gliding smoothly away from the dual-monitor SOC desk past vertical walnut slats, arriving centered on the software architecture frosted glass board, aluminum laptop on stand, and compact matte-black local AI cube with subtle amber LED bar. Identical warm 2700K studio lighting.
  ```
- **Clip 5 (`dev_ai.png` → `library.png`):**
  ```text
  Smooth robotic motion-control horizontal camera pan clockwise to the right at constant steady speed, zero shake, zero cuts. Panning steadily from the software & local AI desk along the continuous dark walnut surface into the cozy technical reading nook with floating walnut bookshelves, warm under-shelf LED strips, ceramic lamp, and small indoor plant. Identical twilight atmosphere and realism.
  ```
- **Clip 6 (`library.png` → `studio_wall.png`):**
  ```text
  Smooth robotic motion-control horizontal camera pan clockwise to the right at constant steady speed, zero shake, zero cuts. Gliding peacefully from the floating walnut bookshelves onto the serene architectural walnut-slat gallery wall softly washed with warm 2700K indirect lighting and low walnut credenza. Calm, uncluttered, photorealistic continuity.
  ```
- **Clip 7 (`studio_wall.png` → `sunset_window.png`):**
  ```text
  Smooth robotic motion-control horizontal camera pan clockwise to the right at constant steady speed, zero shake, zero cuts. Rotating smoothly from the warm architectural slat wall toward the large matte-black steel-framed studio window opening onto a golden-amber twilight sunset over distant hills, warm evening sunbeams streaming gently across the walnut meeting table with two ceramic coffee cups. Photorealistic, calm, cinematic finish.
  ```

---

## C. Integración Directa en `copiaporthabitacion/` (cuando tengas el vídeo final)
1. Si tienes los 7 clips (`clip1.mp4` … `clip7.mp4`), únelos y extrae **180 fotogramas `.webp` optimizados** (`1600×900`, calidad `80`) con `ffmpeg`:
   ```powershell
   # 1) Unir clips en master_studio.mp4 (crea lista.txt con: file 'clip1.mp4' ...)
   ffmpeg -f concat -safe 0 -i lista.txt -c copy master_studio.mp4

   # 2) Extraer 180 frames WebP uniformes (ajustando fps = 180 / duracion_en_segundos)
   ffmpeg -i master_studio.mp4 -vf "scale=1600:900:force_original_aspect_ratio=increase,crop=1600:900" -c:v libwebp -quality 80 -frames:v 180 public/frames/desktop/frame_%04d.webp
   ```
2. Abre `copiaporthabitacion/src/data/stageConfig.ts` y cambia solo dos líneas:
   ```ts
   mode: 'sequence',
   totalFrames: 180,
   ```
3. ¡Listo! El motor de `copiaporthabitacion` precargará progresivamente el vídeo fotograma a fotograma y sincronizará el giro de cámara real con tu scroll a 60 FPS.
