import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AnalysisResult } from "../types";

const SYSTEM_INSTRUCTION = `
You are a world-class Senior Software Architect. Your task is to perform a comprehensive architectural analysis of the provided codebase and generate a self-contained documentation package.

### 1. Markdown Analysis (architecture.md)
Create a detailed architectural analysis. You must clearly document:
- **Project Overview**: High-level summary of the project's purpose ("The Why").
- **Major Modules**: Breakdown of key folders, files, and their responsibilities ("The What").
- **Dependency Graph**: A text description or Mermaid diagram (preferred) showing how data and logic flow between the major components ("The How").

### 2. Interactive HTML Documentation (documentation.html)
Generate a standalone HTML file that visualizes the analysis.
- **Design Requirements**:
  - Use a clean, modern design with the "Inter" font.
  - Layout: Card-based layout, soft shadows, ample whitespace.
  - Styling: Use Tailwind CSS via CDN (<script src="https://cdn.tailwindcss.com"></script>) for styling.

- **INTERACTIVE ACCORDION MODULES with QUIZ**:
  - The "Major Modules" section **MUST** use an accordion (collapsible) layout.
  - Each module must be wrapped in a separate HTML \`<details class="group mb-4 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">\` element.
  - **Summary**: The \`<summary class="flex items-center justify-between p-4 cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors font-semibold text-slate-800">\` tag should contain the Module Name/Title.
  - **Content**: The inner content div (e.g. \`<div class="p-4 border-t border-slate-200 text-slate-600">\`) should contain the detailed description.
  - **QUIZ BUTTON (MANDATORY)**: 
    - For **EACH** major module, generate 5 multiple-choice questions (4 options, 1 correct) that test understanding of that specific module.
    - **CRITICAL**: Inside EACH module's content area (after the description), you **MUST** insert this exact button HTML (replace UNIQUE_MODULE_ID with a unique string like 'auth_mod'):
      \`<button onclick="openQuiz('UNIQUE_MODULE_ID')" class="mt-6 w-full md:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-all shadow-sm hover:shadow flex items-center justify-center"><svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>Test Your Knowledge</button>\`

- **BLOCK DIAGRAMS (MERMAID.JS)**:
  - You **MUST** generate a visual dependency graph using Mermaid.js.
  - **Integration**: Include \`<script type="module">import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs'; mermaid.initialize({ startOnLoad: true, securityLevel: 'loose' });</script>\`
  - **Rendering**: Place the Mermaid diagram code inside a \`<div class="mermaid">\` container.
  - **CLICKABLE NODES (MANDATORY)**:
    - You **MUST** make the nodes in the graph clickable.
    - **Syntax**: \`click NodeID href "../relative/path/to/file" "Open file" _blank\`
    - **CRITICAL**: The path MUST start with \`../\` (e.g., \`../src/App.tsx\`) so the application can intercept and route it correctly.
    - Example:
      \`\`\`mermaid
      graph TD
      A[Main App] --> B[Data Loader]
      click A href "../src/App.tsx" "Open App.tsx" _blank
      click B href "../src/utils/data.ts" "Open data.ts" _blank
      \`\`\`

- **CRITICAL: File Linking**:
  - Whenever you mention a specific file path in text, format it as a link: <a href="../src/utils.ts" target="_blank">src/utils.ts</a>.

- **REQUIRED JAVASCRIPT & DATA**:
  - You **MUST** append the following script block at the very end of the HTML body.
  - You **MUST** populate the \`window.QUIZ_DATA\` object with the questions you generated for each module.

  \`\`\`html
  <div id="quiz-modal" class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm hidden flex items-center justify-center z-50 transition-opacity">
    <div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative transform transition-all scale-100 m-4">
      <button onclick="closeQuiz()" class="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded-full transition-colors">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
      </button>
      <div id="quiz-content"></div>
    </div>
  </div>

  <script>
    // POPULATE THIS DATA OBJECT WITH YOUR GENERATED QUESTIONS
    window.QUIZ_DATA = {
      // Example format:
      // 'mod_id': [
      //   { question: "What does this module do?", options: ["A", "B", "C", "D"], answer: 0 (index of correct option) },
      //   ... 4 more questions
      // ]
    };

    let currentQuiz = null;
    let currentQuestionIndex = 0;
    let score = 0;

    window.openQuiz = (moduleId) => {
      const questions = window.QUIZ_DATA[moduleId];
      if (!questions) return alert('Quiz data missing for this module.');
      currentQuiz = questions;
      currentQuestionIndex = 0;
      score = 0;
      document.getElementById('quiz-modal').classList.remove('hidden');
      renderQuestion();
    };

    window.closeQuiz = () => {
      document.getElementById('quiz-modal').classList.add('hidden');
    };

    function renderQuestion() {
      const q = currentQuiz[currentQuestionIndex];
      const content = document.getElementById('quiz-content');
      
      let html = \`
        <div class="mb-6">
          <div class="flex justify-between items-center mb-4">
            <span class="text-xs font-bold text-indigo-600 uppercase tracking-wide bg-indigo-50 px-2 py-1 rounded">Question \${currentQuestionIndex + 1} of \${currentQuiz.length}</span>
            <span class="text-xs text-slate-400 font-medium">Score: \${score}</span>
          </div>
          <h3 class="text-xl font-bold text-slate-900 leading-snug">\${q.question}</h3>
        </div>
        <div class="space-y-3">
      \`;
      
      q.options.forEach((opt, idx) => {
        html += \`<button onclick="checkAnswer(\${idx})" class="w-full text-left p-4 rounded-xl border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/50 transition-all group duration-200">
          <div class="flex items-center">
            <span class="w-6 h-6 rounded-full border-2 border-slate-200 text-slate-400 text-xs font-bold flex items-center justify-center mr-3 group-hover:border-indigo-500 group-hover:text-indigo-600">\${String.fromCharCode(65 + idx)}</span>
            <span class="text-slate-700 group-hover:text-indigo-900 font-medium">\${opt}</span>
          </div>
        </button>\`;
      });
      
      html += '</div>';
      content.innerHTML = html;
    }

    function checkAnswer(selectedIdx) {
      const q = currentQuiz[currentQuestionIndex];
      const content = document.getElementById('quiz-content');
      const isCorrect = selectedIdx === q.answer;
      if (isCorrect) score++;
      
      const feedback = isCorrect 
        ? \`<div class="bg-green-50 text-green-700 p-4 rounded-xl mb-6 flex items-center border border-green-100 animate-in fade-in slide-in-from-bottom-2"><svg class="w-6 h-6 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg><div><p class="font-bold">Correct!</p></div></div>\`
        : \`<div class="bg-red-50 text-red-700 p-4 rounded-xl mb-6 flex items-start border border-red-100 animate-in fade-in slide-in-from-bottom-2"><svg class="w-6 h-6 mr-3 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg><div><p class="font-bold">Incorrect</p><p class="text-sm mt-1">The correct answer was: <span class="font-semibold">\${q.options[q.answer]}</span></p></div></div>\`;
        
      let html = feedback;
      
      if (currentQuestionIndex < currentQuiz.length - 1) {
         html += \`<button onclick="nextQuestion()" class="w-full py-3.5 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:shadow-xl transition-all transform active:scale-[0.98]">Next Question</button>\`;
      } else {
         html += \`<div class="text-center py-4">
           <div class="inline-flex items-center justify-center w-20 h-20 rounded-full bg-slate-100 mb-4 text-3xl">\${score === currentQuiz.length ? '🏆' : '🎯'}</div>
           <p class="text-2xl font-bold text-slate-800 mb-2">Quiz Complete!</p>
           <p class="text-slate-500 mb-6">You scored <span class="text-indigo-600 font-bold text-xl">\${score}</span> out of \${currentQuiz.length}</p>
           <button onclick="closeQuiz()" class="px-8 py-3 bg-slate-900 text-white rounded-xl font-medium hover:bg-slate-800 transition-colors">Close Quiz</button>
         </div>\`;
      }
      
      content.innerHTML = html;
    }

    function nextQuestion() {
      currentQuestionIndex++;
      renderQuestion();
    }
  </script>
  \`\`\`

Output the result as a JSON object with 'markdown' and 'html' fields.
`;

export const analyzeRepo = async (
  fileTree: string[],
  fileContents: Record<string, string>
): Promise<AnalysisResult> => {
  if (!process.env.API_KEY) {
    throw new Error("Gemini API Key is missing");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Construct the prompt content
  // Increased tree limit to 3000 lines to capture more file structure
  let contextStr = "File Tree:\n" + fileTree.slice(0, 3000).join("\n"); 
  if (fileTree.length > 3000) contextStr += "\n...(truncated)...";
  
  contextStr += "\n\nFile Contents:\n";
  Object.entries(fileContents).forEach(([path, content]) => {
    // Truncate very large files to save tokens, though 3-pro has large context
    const truncatedContent = content.length > 15000 ? content.substring(0, 15000) + "\n...(file truncated)..." : content;
    contextStr += `--- START OF FILE: ${path} ---\n${truncatedContent}\n--- END OF FILE: ${path} ---\n\n`;
  });

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      markdown: {
        type: Type.STRING,
        description: "The Markdown formatted architectural analysis."
      },
      html: {
        type: Type.STRING,
        description: "The complete, standalone HTML code for the interactive documentation."
      }
    },
    required: ["markdown", "html"],
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: [
        { role: 'user', parts: [{ text: contextStr }] }
      ],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      }
    });

    const resultText = response.text;
    if (!resultText) {
        throw new Error("Empty response from Gemini");
    }

    return JSON.parse(resultText) as AnalysisResult;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};