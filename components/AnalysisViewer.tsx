import React, { useState, useEffect } from 'react';
import { AnalysisResult, RepoInfo } from '../types';
import { Download, FileText, ExternalLink } from 'lucide-react';
import JSZip from 'jszip';

interface AnalysisViewerProps {
  result: AnalysisResult;
  repoInfo: RepoInfo;
}

const AnalysisViewer: React.FC<AnalysisViewerProps> = ({ result, repoInfo }) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'markdown'>('preview');
  const [processedHtml, setProcessedHtml] = useState<string>('');

  // Process HTML for the PREVIEW only (fixing relative links to point to GitHub)
  useEffect(() => {
    const baseUrl = `https://github.com/${repoInfo.owner}/${repoInfo.name}/blob/${repoInfo.branch}/`;
    
    // Replace standard HTML links: href="../path/to/file"
    let safeHtml = result.html.replace(/href=(["'])\.\.\//g, `href=$1${baseUrl}`);
    
    // Replace Mermaid diagram links: href "../path/to/file" 
    // Mermaid syntax often is: click NodeId href "../path"
    safeHtml = safeHtml.replace(/href\s+(["'])\.\.\//g, `href $1${baseUrl}`);

    setProcessedHtml(safeHtml);
  }, [result.html, repoInfo]);

  const handleDownload = async () => {
    const zip = new JSZip();
    const folder = zip.folder("repo-analysis");
    
    if (folder) {
      folder.file("architecture.md", result.markdown);
      folder.file("documentation.html", result.html);
    }

    const blob = await zip.generateAsync({ type: "blob" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${repoInfo.name}-analysis.zip`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50 relative z-40">
        <div className="flex space-x-1 bg-slate-200 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('preview')}
            className={`flex items-center px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'preview' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-300/50'
            }`}
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Interactive Preview
          </button>
          <button
            onClick={() => setActiveTab('markdown')}
            className={`flex items-center px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'markdown' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-300/50'
            }`}
          >
            <FileText className="w-4 h-4 mr-2" />
            Markdown Source
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleDownload}
            className="flex items-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
          >
            <Download className="w-4 h-4 mr-2" />
            Download Package
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden relative bg-slate-100 z-0">
        {activeTab === 'preview' ? (
          <iframe
            title="Documentation Preview"
            srcDoc={processedHtml}
            className="w-full h-full border-0 bg-white"
            sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
          />
        ) : (
          <div className="h-full overflow-auto p-6">
            <pre className="whitespace-pre-wrap font-mono text-sm text-slate-700 bg-white p-6 rounded-lg border border-slate-200 shadow-sm max-w-4xl mx-auto">
              {result.markdown}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalysisViewer;