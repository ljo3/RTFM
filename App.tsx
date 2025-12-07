import React, { useState } from 'react';
import { Activity, ArrowRight, Github, BookOpen, Search, AlertCircle, CheckCircle2, Loader2, Key } from 'lucide-react';
import { RepoInfo, AnalysisStatus, AnalysisResult, STEPS } from './types';
import * as GithubService from './services/githubService';
import * as GeminiService from './services/geminiService';
import AnalysisViewer from './components/AnalysisViewer';

function App() {
  const [url, setUrl] = useState('');
  const [ghToken, setGhToken] = useState('');
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [repoInfo, setRepoInfo] = useState<RepoInfo | null>(null);
  const [currentRepoInfo, setCurrentRepoInfo] = useState<RepoInfo | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const info = GithubService.parseRepoUrl(url);
    if (!info) {
      setError("Invalid GitHub URL. Please use format: https://github.com/owner/repo");
      return;
    }
    
    setCurrentRepoInfo(info);
    setRepoInfo(info);

    try {
      // Step 1: Fetch Tree
      setStatus(AnalysisStatus.FETCHING_TREE);
      const tree = await GithubService.fetchRepoTree(info, ghToken);
      
      // Step 2: Fetch Contents
      setStatus(AnalysisStatus.FETCHING_CONTENTS);
      const keyFiles = GithubService.selectKeyFiles(tree);
      const contents = await GithubService.fetchFileContents(keyFiles, ghToken);

      // Step 3: Analyze
      setStatus(AnalysisStatus.ANALYZING);
      const filePaths = tree.map(n => n.path);
      const analysis = await GeminiService.analyzeRepo(filePaths, contents);
      
      setResult(analysis);
      setStatus(AnalysisStatus.COMPLETED);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred.");
      setStatus(AnalysisStatus.ERROR);
    }
  };

  const isProcessing = status !== AnalysisStatus.IDLE && status !== AnalysisStatus.COMPLETED && status !== AnalysisStatus.ERROR;

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Sidebar */}
      <aside className="w-80 bg-white border-r border-slate-200 flex flex-col z-10 shadow-sm hidden md:flex">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center space-x-2 text-indigo-600 mb-1">
            <BookOpen className="w-6 h-6" />
            <span className="font-bold text-xl tracking-tight">RTFM</span>
          </div>
          <p className="text-xs text-slate-500">Read the fantastic manual</p>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          
          {/* Status Tracker */}
          {status !== AnalysisStatus.IDLE && (
            <div className="space-y-4">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Analysis Progress</h3>
              <div className="space-y-3">
                {STEPS.map((step, index) => {
                  let stepState: 'pending' | 'active' | 'completed' = 'pending';
                  
                  // Simple logic to determine state based on enum order implicitly
                  const stepOrder = [
                    AnalysisStatus.FETCHING_TREE, 
                    AnalysisStatus.FETCHING_CONTENTS, 
                    AnalysisStatus.ANALYZING, 
                    AnalysisStatus.COMPLETED
                  ];
                  
                  const currentIndex = stepOrder.indexOf(status);
                  const stepIndex = stepOrder.indexOf(step.id);
                  
                  if (status === AnalysisStatus.ERROR && stepIndex === currentIndex) stepState = 'active'; // Failed at this step really, but mark active
                  else if (currentIndex > stepIndex) stepState = 'completed';
                  else if (currentIndex === stepIndex) stepState = 'active';

                  return (
                    <div key={step.id} className="flex items-center space-x-3">
                      <div className={`
                        w-6 h-6 rounded-full flex items-center justify-center border-2 text-[10px] font-bold transition-all duration-300
                        ${stepState === 'completed' ? 'bg-indigo-600 border-indigo-600 text-white' : ''}
                        ${stepState === 'active' ? 'border-indigo-600 text-indigo-600 bg-indigo-50 animate-pulse' : ''}
                        ${stepState === 'pending' ? 'border-slate-200 text-slate-300' : ''}
                      `}>
                        {stepState === 'completed' ? <CheckCircle2 className="w-3.5 h-3.5" /> : index + 1}
                      </div>
                      <span className={`text-sm ${stepState === 'active' ? 'text-indigo-900 font-medium' : 'text-slate-500'}`}>
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Configuration */}
          <div className="space-y-4">
             <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Configuration</h3>
             <div className="space-y-3">
               <div>
                 <label className="block text-xs font-medium text-slate-600 mb-1">GitHub Personal Access Token</label>
                 <div className="relative">
                   <Key className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400" />
                   <input 
                    type="password" 
                    placeholder="Optional (for higher rate limits)"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all placeholder:text-slate-300"
                    value={ghToken}
                    onChange={(e) => setGhToken(e.target.value)}
                   />
                 </div>
                 <p className="text-[10px] text-slate-400 mt-1">Only needed for large or private repos.</p>
               </div>
             </div>
          </div>

        </div>
        
        <div className="p-4 border-t border-slate-100 text-xs text-slate-400 text-center">
          Powered by Gemini 3.0 Pro
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        
        {/* Header / Input Area */}
        <div className="bg-white border-b border-slate-200 px-8 py-5 flex-shrink-0">
          <form onSubmit={handleAnalyze} className="max-w-3xl mx-auto w-full">
             <div className="flex items-center space-x-2 mb-2">
                <Github className="w-5 h-5 text-slate-700" />
                <h1 className="text-lg font-semibold text-slate-800">Analyze Repository</h1>
             </div>
             
             <div className="flex space-x-2">
               <div className="relative flex-1 group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                  </div>
                  <input
                    type="text"
                    className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl leading-5 bg-slate-50 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all sm:text-sm shadow-sm"
                    placeholder="https://github.com/username/repository"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    disabled={isProcessing}
                  />
               </div>
               <button
                type="submit"
                disabled={isProcessing || !url}
                className={`
                  flex items-center justify-center px-6 py-3 border border-transparent text-sm font-medium rounded-xl text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all
                  ${isProcessing || !url ? 'bg-slate-300 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-md'}
                `}
               >
                 {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
               </button>
             </div>
          </form>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden p-6 relative bg-slate-50/50">
          
          {/* Error Message */}
          {error && (
            <div className="absolute top-6 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-lg">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start shadow-lg">
                <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <h3 className="text-sm font-medium text-red-800">Analysis Failed</h3>
                  <p className="text-sm text-red-600 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!result && !isProcessing && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto">
              <div className="w-16 h-16 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center mb-6">
                <Activity className="w-8 h-8 text-indigo-500" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Ready to Map Your Architecture</h2>
              <p className="text-slate-500 leading-relaxed">
                Enter a GitHub repository URL above. We'll scan the codebase, analyze dependencies, and generate comprehensive interactive documentation for you.
              </p>
            </div>
          )}

          {/* Result Viewer */}
          {result && currentRepoInfo && (
            <div className="h-full animate-in fade-in slide-in-from-bottom-4 duration-700">
               <AnalysisViewer result={result} repoInfo={currentRepoInfo} />
            </div>
          )}

          {/* Loading Overlay (if processing but no result yet) */}
          {isProcessing && !result && (
             <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm z-20">
                <div className="text-center">
                  <div className="w-16 h-16 relative mx-auto mb-4">
                     <div className="absolute inset-0 border-4 border-slate-200 rounded-full"></div>
                     <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                  </div>
                  <p className="text-slate-600 font-medium animate-pulse">
                    {STEPS.find(s => s.id === status)?.label || 'Processing...'}
                  </p>
                </div>
             </div>
          )}

        </div>
      </main>
    </div>
  );
}

export default App;