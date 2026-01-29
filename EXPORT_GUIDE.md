# Export & Reading Experience Guide

This guide explains how to get the best reading experience from this React Mastery curriculum.

---

## 📖 Reading Options

### Option 1: VS Code with Markdown Preview (Best for Development)

**Setup:**
1. Install VS Code extensions:
   - **Markdown Preview Enhanced** (shd101wyy.markdown-preview-enhanced)
   - **Markdown All in One** (yzhang.markdown-all-in-one)
   
2. Open any `.md` file

3. Press `Ctrl+K V` (Windows/Linux) or `Cmd+K V` (Mac) for side-by-side preview

**Features:**
- Live preview
- Table of contents
- Code syntax highlighting
- Jump to definitions
- Search across files

---

### Option 2: Export to PDF

#### Method A: Using Markdown Preview Enhanced (Recommended)

1. Install **Markdown Preview Enhanced** in VS Code

2. Open any `.md` file

3. Right-click in preview → **"Chrome (Puppeteer)" → "PDF"**

4. Customize settings in preview:
   ```
   Right-click → "Customize CSS"
   ```
   
   Add custom styling for print:
   ```css
   @media print {
     .markdown-preview {
       font-size: 11pt;
       line-height: 1.6;
     }
     code {
       font-size: 9pt;
       page-break-inside: avoid;
     }
     h1, h2, h3 {
       page-break-after: avoid;
     }
   }
   ```

5. Export all chapters to PDF, then merge using:
   - **PDFtk** (Command line): `pdftk *.pdf cat output react-mastery-complete.pdf`
   - **Adobe Acrobat** (GUI)
   - **Online tools**: smallpdf.com, ilovepdf.com

#### Method B: Using Pandoc (Advanced)

```bash
# Install Pandoc: https://pandoc.org/installing.html

# Export single file
pandoc 01-components.md -o 01-components.pdf --pdf-engine=xelatex

# Export all files to single PDF
pandoc README.md 01-fundamentals/*.md 02-lifecycle-and-hooks/*.md \
  -o react-mastery-complete.pdf \
  --pdf-engine=xelatex \
  --toc \
  --number-sections \
  -V geometry:margin=1in \
  -V fontsize=11pt \
  -V documentclass=book
```

#### Method C: Using Typora

1. Download **Typora** (typora.io)
2. Open `.md` file in Typora
3. File → Export → PDF
4. Professional, book-like formatting

---

### Option 3: Static Documentation Site

#### Using Docsify (Easiest)

```bash
# Install docsify-cli
npm i docsify-cli -g

# Initialize in react-mastery folder
docsify init .

# Serve locally
docsify serve .
```

Visit `http://localhost:3000` for beautiful documentation.

**Features:**
- Search
- Sidebar navigation
- Mobile responsive
- No build step

#### Using VitePress (Modern)

```bash
# Install VitePress
npm install -D vitepress

# Initialize
npx vitepress init
```

Configure `.vitepress/config.js`:
```js
export default {
  title: 'React Mastery',
  description: 'Production-grade React curriculum',
  themeConfig: {
    sidebar: [
      {
        text: 'Fundamentals',
        items: [
          { text: 'Components', link: '/01-fundamentals/01-components' },
          // ... more items
        ]
      }
    ]
  }
}
```

```bash
# Serve locally
npm run docs:dev

# Build for production
npm run docs:build
```

#### Using Docusaurus (Full-featured)

```bash
npx create-docusaurus@latest react-mastery-site classic
```

Move all `.md` files to `docs/` folder and configure.

---

### Option 4: E-book (EPUB/MOBI)

#### Using Pandoc

```bash
# Convert to EPUB
pandoc README.md 01-fundamentals/*.md 02-lifecycle-and-hooks/*.md \
  -o react-mastery.epub \
  --toc \
  --epub-cover-image=cover.png \
  --metadata title="React Mastery" \
  --metadata author="Your Name"

# Convert EPUB to MOBI (for Kindle)
# Install Calibre: https://calibre-ebook.com/
ebook-convert react-mastery.epub react-mastery.mobi
```

---

## 🎨 Better Reading Experience Tips

### 1. Custom CSS for Markdown Preview

Add to VS Code settings (`settings.json`):

```json
{
  "markdown-preview-enhanced.previewTheme": "github-light.css",
  "markdown-preview-enhanced.codeBlockTheme": "default.css",
  "markdown-preview-enhanced.enableScriptExecution": true
}
```

### 2. Font Recommendations

For code blocks:
- **Fira Code** (with ligatures)
- **JetBrains Mono**
- **Cascadia Code**

For reading:
- **Inter** (modern, clean)
- **Source Sans Pro** (professional)
- **Georgia** (book-like)

### 3. Dark Mode

Most markdown viewers support dark mode:
- VS Code: `Ctrl+K Ctrl+T` → Choose dark theme
- Docsify: Add to `index.html`:
  ```html
  <link rel="stylesheet" href="//cdn.jsdelivr.net/npm/docsify/themes/dark.css">
  ```

---

## 📱 Mobile Reading

### Option A: GitHub
Push to GitHub and read directly on mobile with syntax highlighting.

### Option B: Obsidian Mobile
1. Download **Obsidian** (obsidian.md)
2. Open `react-mastery` as vault
3. Sync with Obsidian Sync or Git
4. Beautiful mobile reading experience

### Option C: Convert to PDF
Use any PDF reader app on mobile.

---

## 🖨️ Print-Friendly Settings

### For Pandoc PDF Export

```bash
pandoc *.md -o react-mastery.pdf \
  -V geometry:a4paper \
  -V geometry:margin=2.5cm \
  -V fontsize=11pt \
  -V linestretch=1.5 \
  -V documentclass=book \
  -V toc-depth=2 \
  --toc \
  --number-sections \
  --highlight-style=tango
```

### For Web Print

Add CSS:
```css
@page {
  size: A4;
  margin: 2cm;
}

@media print {
  a[href]:after {
    content: none !important;
  }
  
  pre, code {
    white-space: pre-wrap;
    word-wrap: break-word;
  }
}
```

---

## 🔖 Recommended Setup

**For Active Learning:**
- VS Code with Markdown Preview Enhanced
- Side-by-side preview
- Take notes in separate `.md` files

**For Reference:**
- Export to PDF for offline reading
- Or use Docsify for searchable online docs

**For Mobile:**
- Obsidian with sync
- Or PDF in your preferred reader

---

## 📦 All-in-One PDF Script

Save as `build-pdf.sh`:

```bash
#!/bin/bash

# Combine all markdown files in order
pandoc \
  README.md \
  01-fundamentals/*.md \
  02-lifecycle-and-hooks/*.md \
  03-advanced-patterns/*.md \
  04-routing/*.md \
  05-state-management/*.md \
  06-side-effects/*.md \
  07-error-handling/*.md \
  08-testing/*.md \
  09-performance/*.md \
  10-tooling/*.md \
  11-architecture/*.md \
  appendix/*.md \
  -o react-mastery-complete.pdf \
  --pdf-engine=xelatex \
  --toc \
  --toc-depth=2 \
  --number-sections \
  -V geometry:a4paper \
  -V geometry:margin=2.5cm \
  -V fontsize=11pt \
  -V linestretch=1.5 \
  -V documentclass=book \
  -V papersize=a4 \
  -V mainfont="Georgia" \
  -V monofont="Fira Code" \
  --highlight-style=tango \
  --metadata title="React Mastery: From Zero to Senior Engineer" \
  --metadata author="Production React Curriculum" \
  --metadata date="$(date +%Y-%m-%d)"

echo "✅ PDF generated: react-mastery-complete.pdf"
```

Make executable: `chmod +x build-pdf.sh`

Run: `./build-pdf.sh`

---

## 🎓 Summary

| Method | Best For | Pros | Cons |
|--------|----------|------|------|
| VS Code Preview | Active learning | Live preview, search | Need VS Code open |
| PDF Export | Offline reading | Portable, printable | Static, no search |
| Docsify | Online docs | Searchable, beautiful | Need web server |
| VitePress | Professional site | Fast, modern | Build step required |
| Obsidian | Personal notes | Graph view, linking | Learning curve |
| EPUB | E-readers | Book-like, reflowable | Limited code formatting |

**Recommended**: Start with **VS Code + Markdown Preview Enhanced**, export to **PDF** for offline backup, and deploy with **Docsify** for easy sharing.
