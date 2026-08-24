import React from 'react';
import {
  HelpCircle,
  Download,
  FileSpreadsheet,
} from 'lucide-react';

interface NavbarProps {
  activeTab: 'dashboard' | 'audit' | 'licenses' | 'kb' | 'guide';
  setActiveTab: (tab: 'dashboard' | 'audit' | 'licenses' | 'kb' | 'guide') => void;
  databaseCount?: number;
  licensesCount?: number;
  excessCount?: number;
  hasAnalyzedItems: boolean;
  onExportExcel: () => void;
  onExportCsv: () => void;
  onOpenGuideModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  hasAnalyzedItems,
  onExportExcel,
  onExportCsv,
  onOpenGuideModal,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Bar: Brand, Sub-brand & Utility Actions */}
        <div className="flex items-center justify-between h-16 border-b border-slate-100">
          {/* Logo and System Identification */}
          <div
            className="flex items-center space-x-3 cursor-pointer select-none py-1 group"
            onClick={() => setActiveTab('dashboard')}
            title="SAM License Audit - Início"
          >
            <div className="w-9 h-9 rounded-md bg-[#0072BC] flex items-center justify-center text-white shadow-xs font-black text-base tracking-tighter shrink-0">
              SAM
            </div>
            <div className="flex flex-col">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base text-slate-900 tracking-tight">
                  SAM License Audit
                </span>
                <span className="text-[11px] font-semibold text-[#0072BC] bg-sky-50 px-2 py-0.5 rounded border border-sky-100 uppercase tracking-wider">
                  OCS Inventory
                </span>
              </div>
              <span className="text-xs text-slate-500 hidden sm:inline">
                Controle, Auditoria e Gestão de Licenças de Software
              </span>
            </div>
          </div>

          {/* Right Action Utilities */}
          <div className="flex items-center space-x-2">
            {hasAnalyzedItems && (
              <div className="hidden sm:flex items-center space-x-1.5 mr-2">
                <button
                  id="btn-export-excel-nav"
                  onClick={onExportExcel}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0072BC] text-xs font-semibold rounded-md border border-slate-300 flex items-center space-x-1.5 transition-colors shadow-2xs"
                  title="Exportar dados para Excel (.xlsx)"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Exportar Excel</span>
                </button>
                <button
                  id="btn-export-csv-nav"
                  onClick={onExportCsv}
                  className="px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-medium rounded-md border border-slate-300 flex items-center space-x-1 transition-colors shadow-2xs"
                  title="Exportar dados para CSV"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>CSV</span>
                </button>
              </div>
            )}

            <button
              id="btn-guide-help"
              onClick={onOpenGuideModal}
              className="px-3 py-1.5 text-xs text-slate-600 hover:text-[#0072BC] hover:bg-slate-50 rounded-md transition-colors flex items-center space-x-1.5 border border-transparent hover:border-slate-200"
              title="Ajuda e Documentação da Metodologia SAM"
            >
              <HelpCircle className="w-4 h-4 text-[#0072BC]" />
              <span className="font-medium">Ajuda</span>
            </button>
          </div>
        </div>

        {/* Navigation Bar (Corporate tab navigation, no buttons, clean underline active state) */}
        <nav className="flex items-center space-x-6 sm:space-x-8 overflow-x-auto scrollbar-none text-sm -mb-px">
          {/* 1. Dashboard (Nova Primeira Opção) */}
          <button
            id="nav-tab-dashboard"
            onClick={() => setActiveTab('dashboard')}
            className={`py-3 font-medium transition-colors whitespace-nowrap border-b-2 ${
              activeTab === 'dashboard'
                ? 'text-[#0072BC] border-[#0072BC] font-semibold'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:border-slate-300'
            }`}
          >
            Dashboard
          </button>

          {/* 2. Auditoria */}
          <button
            id="nav-tab-audit"
            onClick={() => setActiveTab('audit')}
            className={`py-3 font-medium transition-colors whitespace-nowrap border-b-2 ${
              activeTab === 'audit'
                ? 'text-[#0072BC] border-[#0072BC] font-semibold'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:border-slate-300'
            }`}
          >
            Auditoria
          </button>

          {/* 3. Licenças */}
          <button
            id="nav-tab-licenses"
            onClick={() => setActiveTab('licenses')}
            className={`py-3 font-medium transition-colors whitespace-nowrap border-b-2 ${
              activeTab === 'licenses'
                ? 'text-[#0072BC] border-[#0072BC] font-semibold'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:border-slate-300'
            }`}
          >
            Licenças
          </button>

          {/* 4. Base de Softwares */}
          <button
            id="nav-tab-database"
            onClick={() => setActiveTab('kb')}
            className={`py-3 font-medium transition-colors whitespace-nowrap border-b-2 ${
              activeTab === 'kb'
                ? 'text-[#0072BC] border-[#0072BC] font-semibold'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:border-slate-300'
            }`}
          >
            Base de Softwares
          </button>

          {/* 5. Metodologia */}
          <button
            id="nav-tab-guide"
            onClick={onOpenGuideModal}
            className="py-3 font-medium transition-colors whitespace-nowrap border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
          >
            Metodologia
          </button>
        </nav>
      </div>
    </header>
  );
};

