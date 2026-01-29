const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

// Configuration
const config = {
  title: 'React Mastery Curriculum',
  author: 'Production Engineer Level Training',
  outputDir: path.join(__dirname, '../dist'),
  tempDir: path.join(__dirname, '../temp'),
  chapters: [
    // Part I: Fundamentals
    { file: '../01-fundamentals/01-components-deep-dive.md', title: 'Chapter 1: Components Deep Dive' },
    { file: '../01-fundamentals/02-props-patterns.md', title: 'Chapter 2: Props - Patterns & Anti-patterns' },
    { file: '../01-fundamentals/03-state-heart-react.md', title: 'Chapter 3: State - The Heart of React' },
    { file: '../01-fundamentals/04-jsx-internals.md', title: 'Chapter 4: JSX Internals & Compilation' },
    { file: '../01-fundamentals/05-event-handling.md', title: 'Chapter 5: Event Handling in React' },
    { file: '../01-fundamentals/06-conditional-rendering.md', title: 'Chapter 6: Conditional Rendering' },
    { file: '../01-fundamentals/07-lists-keys-reconciliation.md', title: 'Chapter 7: Lists, Keys & Reconciliation' },
    
    // Part II: Lifecycle & Hooks
    { file: '../02-lifecycle-hooks/08-class-lifecycle.md', title: 'Chapter 8: Class Component Lifecycle' },
    { file: '../02-lifecycle-hooks/09-intro-hooks.md', title: 'Chapter 9: Introduction to Hooks' },
    { file: '../02-lifecycle-hooks/10-use-state.md', title: 'Chapter 10: useState Deep Dive' },
    { file: '../02-lifecycle-hooks/11-use-effect.md', title: 'Chapter 11: useEffect Deep Dive' },
    { file: '../02-lifecycle-hooks/12-use-context.md', title: 'Chapter 12: useContext Deep Dive' },
    { file: '../02-lifecycle-hooks/13-use-reducer.md', title: 'Chapter 13: useReducer Deep Dive' },
    { file: '../02-lifecycle-hooks/14-use-memo-callback.md', title: 'Chapter 14: useMemo & useCallback' },
    { file: '../02-lifecycle-hooks/15-use-ref.md', title: 'Chapter 15: useRef & useImperativeHandle' },
    { file: '../02-lifecycle-hooks/16-custom-hooks.md', title: 'Chapter 16: Building Custom Hooks' },
    { file: '../02-lifecycle-hooks/17-hooks-rules.md', title: 'Chapter 17: Rules of Hooks' },
    
    // Part III: Advanced React
    { file: '../03-advanced-react/18-portals-fragments.md', title: 'Chapter 18: Portals & Fragments' },
    { file: '../03-advanced-react/19-error-boundaries.md', title: 'Chapter 19: Error Boundaries' },
    { file: '../03-advanced-react/20-lazy-suspense.md', title: 'Chapter 20: Code Splitting & Suspense' },
    { file: '../03-advanced-react/21-concurrent-features.md', title: 'Chapter 21: Concurrent React Features' },
    { file: '../03-advanced-react/22-server-components.md', title: 'Chapter 22: React Server Components' },
    { file: '../03-advanced-react/23-refs-forwarding.md', title: 'Chapter 23: Refs & Forwarding' },
    { file: '../03-advanced-react/24-profiler-devtools.md', title: 'Chapter 24: Profiling & DevTools' },
    { file: '../03-advanced-react/25-strict-mode.md', title: 'Chapter 25: React Strict Mode' },
    
    // Part IV: State Management
    { file: '../04-state-management/26-context-patterns.md', title: 'Chapter 26: Advanced Context Patterns' },
    { file: '../04-state-management/27-redux-fundamentals.md', title: 'Chapter 27: Redux Fundamentals' },
    { file: '../04-state-management/28-redux-toolkit.md', title: 'Chapter 28: Redux Toolkit (RTK)' },
    { file: '../04-state-management/29-middleware-thunks.md', title: 'Chapter 29: Middleware & Async Thunks' },
    { file: '../04-state-management/30-zustand-jotai.md', title: 'Chapter 30: Zustand & Jotai' },
    { file: '../04-state-management/31-state-machines.md', title: 'Chapter 31: State Machines with XState' },
    
    // Part V: Performance
    { file: '../05-performance/32-react-memo.md', title: 'Chapter 32: React.memo & PureComponent' },
    { file: '../05-performance/33-re-optimization.md', title: 'Chapter 33: Re-render Optimization' },
    { file: '../05-performance/34-virtual-scrolling.md', title: 'Chapter 34: Virtual Scrolling' },
    { file: '../05-performance/35-web-vitals.md', title: 'Chapter 35: Web Vitals & Performance' },
    { file: '../05-performance/36-bundle-optimization.md', title: 'Chapter 36: Bundle Optimization' },
    { file: '../05-performance/37-memory-leaks.md', title: 'Chapter 37: Memory Leaks & Prevention' },
    
    // Part VI: Testing
    { file: '../06-testing/38-testing-fundamentals.md', title: 'Chapter 38: Testing Fundamentals' },
    { file: '../06-testing/39-jest-rtl.md', title: 'Chapter 39: Jest & React Testing Library' },
    { file: '../06-testing/40-integration-testing.md', title: 'Chapter 40: Integration Testing' },
    { file: '../06-testing/41-e2e-testing.md', title: 'Chapter 41: E2E Testing with Cypress' },
    { file: '../06-testing/42-visual-testing.md', title: 'Chapter 42: Visual Regression Testing' },
    
    // Part VII: Advanced Patterns
    { file: '../07-advanced-patterns/43-hoc-patterns.md', title: 'Chapter 43: Higher-Order Components' },
    { file: '../07-advanced-patterns/44-render-props.md', title: 'Chapter 44: Render Props Pattern' },
    { file: '../07-advanced-patterns/45-compound-components.md', title: 'Chapter 45: Compound Components' },
    { file: '../07-advanced-patterns/46-control-props.md', title: 'Chapter 46: Control Props Pattern' },
    { file: '../07-advanced-patterns/47-custom-validators.md', title: 'Chapter 47: Custom Validators' },
    
    // Part VIII: Ecosystem
    { file: '../08-ecosystem/48-react-router.md', title: 'Chapter 48: React Router Deep Dive' },
    { file: '../08-ecosystem/49-forms-formik.md', title: 'Chapter 49: Forms & Formik' },
    { file: '../08-ecosystem/50-styled-components.md', title: 'Chapter 50: Styled Components' },
    { file: '../08-ecosystem/51-animations-framer.md', title: 'Chapter 51: Animations with Framer Motion' },
    { file: '../08-ecosystem/52-data-fetching.md', title: 'Chapter 52: Data Fetching Patterns' },
    { file: '../08-ecosystem/53-websockets.md', title: 'Chapter 53: WebSockets & Real-time' },
    { file: '../08-ecosystem/54-pwas.md', title: 'Chapter 54: PWAs with React' },
    
    // Part IX: Real-World
    { file: '../09-real-world/55-authentication.md', title: 'Chapter 55: Authentication Patterns' },
    { file: '../09-real-world/56-authorization.md', title: 'Chapter 56: Authorization & RBAC' },
    { file: '../09-real-world/57-internationalization.md', title: 'Chapter 57: Internationalization (i18n)' },
    { file: '../09-real-world/58-error-handling.md', title: 'Chapter 58: Global Error Handling' },
    { file: '../09-real-world/59-logging-monitoring.md', title: 'Chapter 59: Logging & Monitoring' },
    { file: '../09-real-world/60-a-b-testing.md', title: 'Chapter 60: A/B Testing' },
    { file: '../09-real-world/61-analytics-tracking.md', title: 'Chapter 61: Analytics & Event Tracking' },
    
    // Part X: Build & Deployment
    { file: '../10-build-deployment/62-cra-vite-nextjs.md', title: 'Chapter 62: CRA vs Vite vs Next.js' },
    { file: '../10-build-deployment/63-styling-solutions.md', title: 'Chapter 63: Styling Solutions Compared' },
    { file: '../10-build-deployment/64-production-deployment.md', title: 'Chapter 64: Production Build & Deployment' },
    
    // Part XI: Architecture
    { file: '../11-architecture/65-project-structure.md', title: 'Chapter 65: Project Structure & Organization' },
    { file: '../11-architecture/66-design-patterns.md', title: 'Chapter 66: Design Patterns in React' },
    { file: '../11-architecture/67-typescript-react.md', title: 'Chapter 67: TypeScript with React' },
    { file: '../11-architecture/68-scalability-patterns.md', title: 'Chapter 68: Scalability Patterns' },
    
    // Appendices
    { file: '../appendices/69-interview-questions.md', title: 'Appendix A: Interview Questions Bank' },
    { file: '../appendices/70-common-bugs.md', title: 'Appendix B: Common Bugs Catalog' },
    { file: '../appendices/71-cheat-sheets.md', title: 'Appendix C: Cheat Sheets' },
    { file: '../appendices/72-further-reading.md', title: 'Appendix D: Further Reading' }
  ]
};

// Create directories
async function ensureDirectories() {
  await fs.promises.mkdir(config.outputDir, { recursive: true });
  await fs.promises.mkdir(config.tempDir, { recursive: true });
}

// Generate table of contents
function generateTOC() {
  let toc = '# Table of Contents\n\n';
  
  const parts = [
    'Part I: Fundamentals',
    'Part II: Lifecycle & Hooks',
    'Part III: Advanced React',
    'Part IV: State Management',
    'Part V: Performance',
    'Part VI: Testing',
    'Part VII: Advanced Patterns',
    'Part VIII: Ecosystem',
    'Part IX: Real-World',
    'Part X: Build & Deployment',
    'Part XI: Architecture',
    'Appendices'
  ];
  
  let currentPart = 0;
  let chapterCount = 1;
  
  config.chapters.forEach((chapter, index) => {
    if (index === 0 || index === 7 || index === 16 || index === 24 || 
        index === 30 || index === 36 || index === 41 || index === 46 || 
        index === 51 || index === 58 || index === 64 || index === 68) {
      toc += `\n## ${parts[currentPart]}\n\n`;
      currentPart++;
    }
    
    toc += `${chapterCount}. [${chapter.title}](#${chapter.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')})\n`;
    chapterCount++;
  });
  
  return toc + '\n---\n\n';
}

// Process markdown content
function processMarkdown(content) {
  // Add page breaks between chapters
  return content + '\n\n<div style="page-break-after: always;"></div>\n\n';
}

// Generate HTML from Markdown
async function generateHTML() {
  console.log('Generating HTML from Markdown...');
  
  let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${config.title}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            max-width: 900px;
            margin: 0 auto;
            padding: 20px;
            color: #333;
        }
        h1, h2, h3, h4, h5, h6 {
            color: #2c3e50;
            margin-top: 2em;
            margin-bottom: 1em;
        }
        h1 {
            border-bottom: 2px solid #3498db;
            padding-bottom: 10px;
        }
        h2 {
            border-bottom: 1px solid #bdc3c7;
            padding-bottom: 5px;
        }
        code {
            background-color: #f8f9fa;
            padding: 2px 6px;
            border-radius: 3px;
            font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
            font-size: 0.9em;
        }
        pre {
            background-color: #f8f9fa;
            padding: 15px;
            border-radius: 5px;
            overflow-x: auto;
            border: 1px solid #e9ecef;
        }
        pre code {
            background-color: transparent;
            padding: 0;
        }
        blockquote {
            border-left: 4px solid #3498db;
            padding-left: 20px;
            margin: 20px 0;
            color: #7f8c8d;
        }
        table {
            border-collapse: collapse;
            width: 100%;
            margin: 20px 0;
        }
        th, td {
            border: 1px solid #ddd;
            padding: 12px;
            text-align: left;
        }
        th {
            background-color: #f8f9fa;
            font-weight: bold;
        }
        .page-break {
            page-break-after: always;
        }
        @media print {
            body {
                font-size: 12pt;
            }
            .page-break {
                page-break-after: always;
            }
        }
    </style>
</head>
<body>
    <h1>${config.title}</h1>
    <p><em>${config.author}</em></p>
`;
  
  // Add table of contents
  html += '<div id="toc">' + generateTOC().replace(/\n/g, '<br>').replace(/#/g, '<h2>').replace(/##/g, '<h3>') + '</div>';
  
  // Process each chapter
  for (const chapter of config.chapters) {
    try {
      const filePath = path.join(__dirname, chapter.file);
      const content = await fs.promises.readFile(filePath, 'utf8');
      
      // Convert markdown to basic HTML
      let chapterHTML = content
        .replace(/^# (.*$)/gim, '<h1>$1</h1>')
        .replace(/^## (.*$)/gim, '<h2>$1</h2>')
        .replace(/^### (.*$)/gim, '<h3>$1</h3>')
        .replace(/^#### (.*$)/gim, '<h4>$1</h4>')
        .replace(/^##### (.*$)/gim, '<h5>$1</h5>')
        .replace(/^###### (.*$)/gim, '<h6>$1</h6>')
        .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
        .replace(/\*(.*)\*/gim, '<em>$1</em>')
        .replace(/`([^`]*)`/gim, '<code>$1</code>')
        .replace(/```([^`]*)```/gims, '<pre><code>$1</code></pre>')
        .replace(/^\> (.*)$/gim, '<blockquote>$1</blockquote>')
        .replace(/^\- (.*)$/gim, '<li>$1</li>')
        .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
      
      html += `<div class="page-break"></div><h1>${chapter.title}</h1>${chapterHTML}`;
    } catch (error) {
      console.error(`Error processing ${chapter.file}:`, error.message);
    }
  }
  
  html += `
</body>
</html>`;
  
  const htmlPath = path.join(config.tempDir, 'book.html');
  await fs.promises.writeFile(htmlPath, html);
  
  return htmlPath;
}

// Generate PDF using Puppeteer
async function generatePDF(htmlPath) {
  console.log('Generating PDF...');
  
  const pdfPath = path.join(config.outputDir, 'React-Mastery-Curriculum.pdf');
  
  try {
    // Try using Puppeteer
    await execAsync(`npx puppeteer print "${htmlPath}" "${pdfPath}" --format A4 --margin-top=20mm --margin-right=20mm --margin-bottom=20mm --margin-left=20mm`);
    console.log(`PDF generated successfully: ${pdfPath}`);
  } catch (error) {
    console.log('Puppeteer failed, trying alternative method...');
    
    // Alternative: Use headless Chrome
    try {
      await execAsync(`google-chrome --headless --disable-gpu --print-to-pdf="${pdfPath}" --print-to-pdf-no-header --virtual-time-budget=10000 "${htmlPath}"`);
      console.log(`PDF generated successfully: ${pdfPath}`);
    } catch (error2) {
      console.error('Failed to generate PDF with Chrome as well');
      console.log('Please install Puppeteer or Chrome to generate PDF');
      console.log('HTML file is available at:', htmlPath);
    }
  }
  
  return pdfPath;
}

// Main function
async function main() {
  try {
    console.log('Starting PDF generation...');
    
    await ensureDirectories();
    const htmlPath = await generateHTML();
    await generatePDF(htmlPath);
    
    // Clean up temp directory
    await fs.promises.rm(config.tempDir, { recursive: true, force: true });
    
    console.log('\n✅ PDF generation complete!');
    console.log(`📁 Output: ${path.join(config.outputDir, 'React-Mastery-Curriculum.pdf')}`);
    
  } catch (error) {
    console.error('❌ Error generating PDF:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { main, config };
