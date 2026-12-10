# Karnataka 2nd PUC Mathematics Portal (Class 12)

A fast, searchable study portal built for the **Karnataka State Board (KSEAB / DPUE) 2nd PUC Mathematics** syllabus (all 13 chapters across Part I & Part II).

## Features
- **All 13 Chapters (Part I & Part II)** with Karnataka 2nd PUC exam weightage & marks blueprint (`1M`, `2M`, `3M`, `4M`, `5M`, `6M`).
- **Dedicated Formula Sheet** at the start of every chapter covering definitions, theorems, properties, and PUC exam tips (with a Print / Save PDF button).
- **Last-Minute Revision Flowchart** for every chapter to help decide which method/formula to apply in seconds, plus a quick exam checklist.
- **Step-by-Step Solutions** for Worked Examples and Exercise Questions, rendered with KaTeX math typesetting.
- **Instant Global Search (`Ctrl+K` or `/`)** to find any question by exercise number (e.g., `Ex 7.2 Q1`), example (`Example 1`), topic (`Bayes`, `Matrix Method`, `King's Property`), marks, or formula.

## Run Locally
```bash
npm install
npm run dev
```

## Build Production Static Site
```bash
npm run build
```
This outputs a ready-to-host static bundle in `dist/`.

## Host Online for Free (3 Easy Options)
1. **Netlify Drop (Easiest — No CLI needed):**
   - Run `npm run build`
   - Go to [app.netlify.com/drop](https://app.netlify.com/drop) and drag & drop the `dist/` folder to get a live URL immediately.
2. **Vercel:**
   - Run `npx vercel --prod` (uses `vercel.json` automatically).
3. **Cloudflare Pages:**
   - Connect your Git repo with build command `npm run build` and output directory `dist`.
