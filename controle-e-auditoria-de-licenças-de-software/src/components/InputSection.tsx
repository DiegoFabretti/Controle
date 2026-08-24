import React, { useState, useRef } from 'react';
import {
  Upload,
  Trash2,
  FileSpreadsheet,
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface InputSectionProps {
  onAnalyze: (rawText: string) => void;
  isAnalyzing: boolean;
  onClear: () => void;
  totalAnalyzed: number;
}

const SAMPLE_OCS_DATA_1 = `AutoCAD 2025
VLC Media Player
7-Zip 23.01 (x64)
Microsoft Teams
Adobe Acrobat Pro 2024
Google Chrome
SketchUp Pro 2025
LibreOffice 7.6.4
Microsoft Visual Studio 2022
CorelDRAW Graphics Suite 2024
WinRAR 6.24 (64-bit)
Microsoft 365 Apps for enterprise
TeamViewer 15.50
Oracle Java SE Development Kit 21
Notepad++ (64-bit x64)
Autodesk Revit 2024 - English
GIMP 2.10.36
Dassault Systemes SolidWorks 2024
CCleaner Free v6.20
OBS Studio 30.0.2
Docker Desktop 4.28
Microsoft Edge
JetBrains IntelliJ IDEA Ultimate 2024.1
Putty release 0.80
Custom ERP Internal Client v3.1`;

const SAMPLE_OCS_DATA_2 = `Autodesk AutoCAD 2024 - English
Autodesk AutoCAD 2025 x64
AutoCAD 2026 Preview
Adobe Photoshop 2024
Adobe Illustrator 2024
MathWorks MATLAB R2024a
Microsoft Windows 11 Enterprise
Microsoft SQL Server Management Studio 20
Microsoft OneDrive
Postman v10.24
Sublime Text Build 4169
Tableau Desktop 2024.1
Oracle VM VirtualBox Extension Pack 7.0
Wireshark 4.2.2
DBeaver Community 24.0.0
Zoom Workplace
BleachBit 4.6.0
Legacy Inventory Scanner Tool v1.0`;

export const InputSection: React.FC<InputSectionProps> = ({
  onAnalyze,
  isAnalyzing,
  onClear,
  totalAnalyzed,
}) => {
  const [inputText, setInputText] = useState<string>('');
  const [dragOver, setDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
  };

  const handleAnalyzeClick = () => {
    if (!inputText.trim()) return;
    onAnalyze(inputText);
  };

  const handleClear = () => {
    setInputText('');
    onClear();
  };

  const handleLoadSample = (sampleText: string) => {
    setInputText(sampleText);
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    const fileName = file.name.toLowerCase();

    if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          const csv = XLSX.utils.sheet_to_csv(firstSheet);
          setInputText(csv);
        } catch (err) {
          console.error('Erro ao ler arquivo Excel:', err);
          alert('Não foi possível ler o arquivo Excel. Verifique o formato.');
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      // Text / CSV / TSV
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setInputText(text);
      };
      reader.readAsText(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const lineCount = inputText
    ? inputText.split(/\r?\n/).filter((l) => l.trim().length > 0).length
    : 0;

  return (
    <section className="bg-white rounded-lg border border-slate-200 p-5 mb-5 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Entrada de Softwares do OCS Inventory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cole a lista de softwares detectados ou importe um arquivo (.txt, .csv, .xlsx).
          </p>
        </div>

        {/* Discreet sample loaders */}
        <div className="flex items-center space-x-2 text-xs">
          <span className="text-slate-400">Exemplos:</span>
          <button
            type="button"
            id="btn-sample-1"
            onClick={() => handleLoadSample(SAMPLE_OCS_DATA_1)}
            className="text-slate-600 hover:text-[#0072BC] hover:underline font-medium"
          >
            Amostra 1
          </button>
          <span className="text-slate-300">•</span>
          <button
            type="button"
            id="btn-sample-2"
            onClick={() => handleLoadSample(SAMPLE_OCS_DATA_2)}
            className="text-slate-600 hover:text-[#0072BC] hover:underline font-medium"
          >
            Amostra 2
          </button>
        </div>
      </div>

      {/* Input Text Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`relative rounded-md border transition-colors ${
          dragOver
            ? 'border-[#0072BC] bg-sky-50/40'
            : 'border-slate-300 bg-white focus-within:border-[#0072BC]'
        }`}
      >
        <textarea
          id="ocs-software-input-area"
          rows={5}
          value={inputText}
          onChange={handleTextChange}
          placeholder="Cole aqui os softwares exportados do OCS..."
          className="w-full p-3.5 font-mono text-xs text-slate-800 placeholder-slate-400 bg-transparent border-0 focus:ring-0 focus:outline-none resize-y min-h-[110px]"
        />

        {lineCount > 0 && (
          <div className="flex items-center justify-between px-3 py-1.5 border-t border-slate-100 bg-slate-50 text-[11px] text-slate-500 rounded-b-md">
            <span>
              {lineCount} {lineCount === 1 ? 'software informado' : 'softwares informados'}
            </span>
            <span className="text-slate-400">Pronto para análise</span>
          </div>
        )}
      </div>

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleFileUpload(e.target.files[0]);
          }
        }}
        accept=".txt,.csv,.tsv,.xlsx,.xls"
        className="hidden"
      />

      {/* Action Toolbar */}
      <div className="flex items-center justify-between gap-3 mt-3">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            id="btn-import-file"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md shadow-2xs flex items-center space-x-1.5 transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            <span>Importar arquivo</span>
          </button>

          {(inputText || totalAnalyzed > 0) && (
            <button
              type="button"
              id="btn-clear-input"
              onClick={handleClear}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors flex items-center space-x-1"
              title="Limpar campos e dados atuais"
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-red-600" />
              <span>Limpar</span>
            </button>
          )}
        </div>

        <button
          type="button"
          id="btn-analyze-softwares"
          disabled={!inputText.trim() || isAnalyzing}
          onClick={handleAnalyzeClick}
          className={`px-5 py-1.5 text-xs font-semibold rounded-md shadow-xs flex items-center justify-center space-x-1.5 transition-all ${
            !inputText.trim() || isAnalyzing
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
              : 'bg-[#0072BC] hover:bg-[#005c99] text-white border border-[#005c99] active:translate-y-[1px]'
          }`}
        >
          {isAnalyzing ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Analisando...</span>
            </>
          ) : (
            <span>Analisar Softwares</span>
          )}
        </button>
      </div>
    </section>
  );
};

