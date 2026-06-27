import { useState } from 'react';
import { FileCode, Folder, Download, CheckCircle, FileText, ChevronRight, Play, Server, Layers } from 'lucide-react';
import JSZip from 'jszip';
import { Technology, SandboxFile } from '../types';
import { getSandboxRepoFiles } from '../data/repoFiles';

interface RepoGeneratorProps {
  technologies: Technology[];
  activeTech: Technology;
}

export default function RepoGenerator({ technologies, activeTech }: RepoGeneratorProps) {
  const [selectedFilePath, setSelectedFilePath] = useState('README.md');
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  // Combine files for active technology
  const repoFiles = getSandboxRepoFiles(activeTech.id, activeTech.name);

  // Flatten helper to locate a file's content
  const findFileByPath = (files: SandboxFile[], path: string): SandboxFile | undefined => {
    for (const file of files) {
      if (file.path === path) return file;
      if (file.type === 'dir' && file.children) {
        const found = findFileByPath(file.children, path);
        if (found) return found;
      }
    }
    return undefined;
  };

  const activeFile = findFileByPath(repoFiles, selectedFilePath) || repoFiles[0];

  // Download a single file individually
  const downloadSingleFile = (file: SandboxFile) => {
    const blob = new Blob([file.content || ''], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Compile and export the entire 7-technology sandbox as a structured ZIP file
  const downloadFullZip = async () => {
    setIsExporting(true);
    setExportSuccess(false);

    try {
      const zip = new JSZip();
      const rootFolder = zip.folder('sandbox');

      // Add files for each technology
      technologies.forEach(tech => {
        const techFolder = rootFolder?.folder(tech.id);
        const files = getSandboxRepoFiles(tech.id, tech.name);

        // Recursive file adder
        const addFilesToZip = (folderObj: any, fileList: SandboxFile[]) => {
          fileList.forEach(file => {
            if (file.type === 'file') {
              folderObj.file(file.name, file.content);
            } else if (file.type === 'dir' && file.children) {
              const subFolder = folderObj.folder(file.name);
              addFilesToZip(subFolder, file.children);
            }
          });
        };

        if (techFolder) {
          addFilesToZip(techFolder, files);

          // Add individual chapters folders (00 to 10) in the zip structure
          Object.keys(tech.lessons).forEach(lessonKey => {
            const lesson = tech.lessons[lessonKey];
            const chapterFolder = techFolder.folder(lessonKey);

            // Create detailed README.md for that specific chapter
            const readmeContent = `# Chapter ${lessonKey} - ${lesson.title.split('-').slice(1).join(' ')}

## Objectives
${lesson.objectives.map(o => `* ${o}`).join('\n')}

## Prerequisites
${lesson.prerequisites.length > 0 ? lesson.prerequisites.map(p => `* ${p}`).join('\n') : '* None.'}

## Duration
* ${lesson.duration} Minutes

## Commands to Execute
${lesson.commands.map(c => `### ${c.description}\n\`\`\`bash\n${c.command}\n\`\`\`\nExpected Output:\n\`\`\`\n${c.expectedOutput}\n\`\`\``).join('\n\n')}

## Core Explanation
${lesson.explanation}

## Common Mistakes
${lesson.commonMistakes.map(m => `* ${m}`).join('\n')}

## Cleanup Protocols
${lesson.cleanup}

## Hands-on Exercises
${lesson.exercises.map(e => `* ${e}`).join('\n')}

## Challenge: ${lesson.challenge.title}
${lesson.challenge.description}

* Hints:
${lesson.challenge.hints.map(h => `  * ${h}`).join('\n')}
* Expected resolution commands:
${lesson.challenge.correctCommands.map(cc => `  \`${cc}\``).join('\n')}

## Verification Checklist
${lesson.verificationChecklist.map(vc => `* [ ] ${vc}`).join('\n')}
`;

            chapterFolder?.file('README.md', readmeContent);

            // Add standard starter scripts for simulated exercise validation
            if (lessonKey === '05-debugging') {
              chapterFolder?.file('break_system.sh', '#!/bin/bash\ntouch .system_broken\necho "Failure injected!"');
              chapterFolder?.file('verify_fix.sh', '#!/bin/bash\nif [ -f .system_broken ]; then exit 1; else exit 0; fi');
            }
          });

          // Add operational administrative scripts inside technology folder
          techFolder.file('reset.sh', tech.resetScript);
          techFolder.file('cleanup.sh', tech.cleanupScript);
          techFolder.file('verify.sh', tech.verifyScript);
          techFolder.file('seed.sh', tech.seedScript);
        }
      });

      // Add root environment documentation configs
      rootFolder?.file('package.json', JSON.stringify({
        name: "bootcamp-sandbox",
        version: "1.0.0",
        description: "Deliberate systems engineering practice repository",
        private: true,
        scripts: {
          "verify": "find . -name 'verify.sh' -exec {} \\;",
          "reset": "find . -name 'reset.sh' -exec {} \\;",
          "cleanup": "find . -name 'cleanup.sh' -exec {} \\;"
        }
      }, null, 2));

      // Generate the package and trigger browser save
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'engineering-practice-sandbox.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportSuccess(true);
    } catch (error) {
      console.error('Error compiling sandbox workspace zip:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const renderFileTree = (files: SandboxFile[], depth = 0) => {
    return files.map((file, idx) => {
      const isSelected = file.path === selectedFilePath;
      const paddingLeft = `${depth * 16 + 8}px`;

      if (file.type === 'file') {
        return (
          <button
            key={idx}
            onClick={() => setSelectedFilePath(file.path)}
            style={{ paddingLeft }}
            className={`w-full flex items-center space-x-2 py-1.5 text-[11px] font-mono rounded text-left transition-colors border ${
              isSelected
                ? 'bg-blue-600/10 border-blue-500/20 text-blue-400 font-semibold'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/40 border-transparent'
            }`}
          >
            <FileCode className="w-3.5 h-3.5 text-slate-500" />
            <span className="truncate">{file.name}</span>
          </button>
        );
      } else {
        return (
          <div key={idx} className="space-y-1">
            <div
              style={{ paddingLeft }}
              className="flex items-center space-x-2 py-1 text-[11px] text-slate-300 font-mono font-bold"
            >
              <Folder className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500/20" />
              <span>{file.name}</span>
            </div>
            {file.children && (
              <div className="space-y-0.5">
                {renderFileTree(file.children, depth + 1)}
              </div>
            )}
          </div>
        );
      }
    });
  };

  return (
    <div className="flex flex-col h-full bg-[#1E293B] border border-slate-800/80 rounded overflow-hidden shadow-2xl text-slate-100">
      {/* Exporter Header */}
      <div className="p-6 border-b border-slate-800 bg-[#1E293B]/60 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div>
          <div className="text-xs text-emerald-400 font-mono font-bold uppercase tracking-widest">Workspace Compiler Engine</div>
          <h2 className="text-lg font-bold text-white mt-1 uppercase tracking-wide">Repository File Exporter</h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Export the complete 7-technology deliberate practice bootcamp as a structured local workspace package.
          </p>
        </div>
        <button
          onClick={downloadFullZip}
          disabled={isExporting}
          className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 font-bold uppercase tracking-widest text-xs rounded transition-colors shadow-lg hover:shadow-emerald-600/10 flex items-center justify-center space-x-2 text-white disabled:opacity-40 shrink-0"
        >
          {isExporting ? (
            <span className="animate-pulse">Compiling Repository ZIP...</span>
          ) : exportSuccess ? (
            <>
              <CheckCircle className="w-4 h-4 text-white" />
              <span>Export Successful!</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Download Full Sandbox ZIP</span>
            </>
          )}
        </button>
      </div>

      {/* Exporter Body splits */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 overflow-hidden">
        {/* Left pane: File Explorer */}
        <div className="p-6 border-r border-slate-800/60 flex flex-col justify-between overflow-y-auto space-y-4">
          <div className="space-y-3">
            <span className="text-[10px] font-bold text-slate-500 uppercase font-mono tracking-widest block font-bold">Local File Tree Preview:</span>
            <div className="bg-[#0F172A] border border-slate-800/85 p-4 rounded space-y-1">
              <div className="flex items-center space-x-2 text-[10px] text-white font-mono font-bold mb-3 border-b border-slate-900 pb-2">
                <Server className="w-3.5 h-3.5 text-blue-400" />
                <span>~/sandbox/{activeTech.id}/</span>
              </div>
              <div className="space-y-1">
                {renderFileTree(repoFiles)}
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-950/40 border border-slate-850 rounded space-y-2">
            <h4 className="text-[10px] font-bold text-white flex items-center space-x-1.5 font-mono uppercase tracking-widest">
              <Layers className="w-3.5 h-3.5 text-blue-400" />
              <span>Zip Bundle Contents:</span>
            </h4>
            <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
              The full download includes all 11 chapters for all 7 technologies (77 chapters total!), pre-configured with operational shell automation scripts.
            </p>
          </div>
        </div>

        {/* Right 2 columns: Embedded Code Viewer */}
        <div className="md:col-span-2 p-6 flex flex-col justify-between overflow-y-auto bg-slate-950/10 space-y-4">
          <div className="flex-1 flex flex-col space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase font-mono tracking-widest flex items-center space-x-1">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                <span>Preview: {activeFile?.name}</span>
              </span>
              {activeFile?.type === 'file' && (
                <button
                  onClick={() => downloadSingleFile(activeFile)}
                  className="px-2.5 py-1 bg-[#0F172A] hover:bg-slate-800 text-slate-300 border border-slate-700 rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors"
                >
                  <Download className="w-3 h-3 text-slate-400" />
                  <span>Save file</span>
                </button>
              )}
            </div>

            <div className="flex-1 bg-[#0F172A] border border-slate-800/85 p-4 overflow-auto min-h-[300px] font-mono text-xs text-slate-300 leading-relaxed whitespace-pre select-text selection:bg-blue-900/40">
              {activeFile?.content || '# Folder directory. Click files above to inspect content.'}
            </div>
          </div>

          {/* Quick instructions on how to run locally */}
          <div className="p-4 bg-emerald-950/10 border border-emerald-900/20 rounded">
            <h4 className="text-xs font-bold text-emerald-400 flex items-center space-x-1.5 font-mono uppercase tracking-widest">
              <Play className="w-3.5 h-3.5" />
              <span>How to execute locally (macOS/Linux):</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 font-mono text-[10px] text-slate-300">
              <div>
                <span className="text-slate-500 block font-bold uppercase tracking-wider text-[9px]">1. Unzip Sandbox Repo:</span>
                <code>unzip engineering-practice-sandbox.zip</code>
              </div>
              <div>
                <span className="text-slate-500 block font-bold uppercase tracking-wider text-[9px]">2. Run local diagnostics:</span>
                <code>cd sandbox/{activeTech.id} && ./verify.sh</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
