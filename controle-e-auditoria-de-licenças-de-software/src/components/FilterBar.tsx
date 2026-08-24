import React from 'react';
import {
  Search,
  Filter,
  AlertTriangle,
  LayoutGrid,
  List,
  X,
  FileSpreadsheet,
  Download,
  Sparkles,
} from 'lucide-react';
import { ExactClassification, ClassificationOrigin } from '../types';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedClassification: ExactClassification | 'ALL' | 'ONLY_LICENSES_REQUIRED';
  onClassificationChange: (c: ExactClassification | 'ALL' | 'ONLY_LICENSES_REQUIRED') => void;
  selectedOrigin: ClassificationOrigin | 'ALL';
  onOriginChange: (o: ClassificationOrigin | 'ALL') => void;
  selectedVendor: string;
  onVendorChange: (v: string) => void;
  selectedSoftwareType: string;
  onSoftwareTypeChange: (t: string) => void;
  isNewOnlyActive: boolean;
  onToggleIsNewOnly: () => void;
  onlyRequiredActive: boolean;
  onToggleOnlyRequired: () => void;
  viewMode: 'grouped' | 'individual';
  onViewModeChange: (m: 'grouped' | 'individual') => void;
  availableVendors: string[];
  availableSoftwareTypes: string[];
  totalFilteredCount: number;
  totalOriginalCount: number;
  newSoftwaresCount?: number;
  onResetFilters: () => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
  onAnalyzeUnknownsWithAi?: () => void;
  isAiAnalyzing?: boolean;
  unknownCount?: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedClassification,
  onClassificationChange,
  selectedOrigin,
  onOriginChange,
  selectedVendor,
  onVendorChange,
  selectedSoftwareType,
  onSoftwareTypeChange,
  isNewOnlyActive,
  onToggleIsNewOnly,
  onlyRequiredActive,
  onToggleOnlyRequired,
  viewMode,
  onViewModeChange,
  availableVendors,
  availableSoftwareTypes,
  totalFilteredCount,
  totalOriginalCount,
  newSoftwaresCount = 0,
  onResetFilters,
  onExportExcel,
  onExportCsv,
  onAnalyzeUnknownsWithAi,
  isAiAnalyzing = false,
  unknownCount = 0,
}) => {
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedClassification !== 'ALL' ||
    selectedOrigin !== 'ALL' ||
    selectedVendor !== 'ALL' ||
    selectedSoftwareType !== 'ALL' ||
    isNewOnlyActive ||
    onlyRequiredActive;

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 mb-4 space-y-3 shadow-2xs">
      {/* Top Row: Search, Quick Filters, View Toggle & Exports */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search input */}
        <div className="relative flex-1 min-w-[240px]">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-3.5 h-3.5" />
          </div>
          <input
            type="text"
            id="input-search-software"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por software, fabricante ou versão..."
            className="w-full pl-9 pr-8 py-1.5 text-xs text-slate-800 placeholder-slate-400 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0072BC] focus:ring-1 focus:ring-[#0072BC] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Action Buttons & Fast Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Main Key Feature: Verificar Licença */}
          <button
            type="button"
            id="btn-filter-only-required"
            onClick={onToggleOnlyRequired}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors flex items-center space-x-1.5 ${
              onlyRequiredActive
                ? 'bg-amber-600 text-white border-amber-700'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
            }`}
          >
            <AlertTriangle className={`w-3.5 h-3.5 ${onlyRequiredActive ? 'text-white' : 'text-amber-600'}`} />
            <span>Verificar Licença</span>
          </button>

          {/* New Softwares Filter Button */}
          <button
            type="button"
            id="btn-filter-new-softwares"
            onClick={onToggleIsNewOnly}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors flex items-center space-x-1.5 ${
              isNewOnlyActive
                ? 'bg-[#0072BC] text-white border-[#0072BC]'
                : 'bg-sky-50 hover:bg-sky-100 text-[#0072BC] border-sky-200'
            }`}
            title="Filtrar softwares novos ainda não cadastrados na base corporativa"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isNewOnlyActive ? 'text-white' : 'text-[#0072BC]'}`} />
            <span>Novos Softwares {newSoftwaresCount > 0 ? `(${newSoftwaresCount})` : ''}</span>
          </button>

          {/* AI Batch Analysis */}
          {unknownCount > 0 && onAnalyzeUnknownsWithAi && (
            <button
              type="button"
              id="btn-ai-analyze-unknowns"
              onClick={onAnalyzeUnknownsWithAi}
              disabled={isAiAnalyzing}
              className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md border border-indigo-200 transition-colors flex items-center space-x-1.5"
              title="Pesquisar softwares com IA Gemini"
            >
              <Sparkles className={`w-3.5 h-3.5 text-indigo-600 ${isAiAnalyzing ? 'animate-spin' : ''}`} />
              <span>{isAiAnalyzing ? 'Consultando IA...' : `Pesquisar IA (${unknownCount})`}</span>
            </button>
          )}

          {/* View mode toggle: Grouped vs Individual */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200 text-xs font-medium">
            <button
              type="button"
              id="btn-view-grouped"
              onClick={() => onViewModeChange('grouped')}
              className={`px-2 py-1 rounded flex items-center space-x-1 transition-colors ${
                viewMode === 'grouped'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Agrupar múltiplas versões do mesmo software"
            >
              <LayoutGrid className="w-3 h-3" />
              <span>Agrupado</span>
            </button>
            <button
              type="button"
              id="btn-view-individual"
              onClick={() => onViewModeChange('individual')}
              className={`px-2 py-1 rounded flex items-center space-x-1 transition-colors ${
                viewMode === 'individual'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Exibir ocorrências individuais"
            >
              <List className="w-3 h-3" />
              <span>Individual</span>
            </button>
          </div>

          {/* Export Buttons */}
          <div className="flex items-center space-x-1 border-l border-slate-200 pl-2">
            <button
              type="button"
              id="btn-export-excel-bar"
              onClick={onExportExcel}
              className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-md border border-slate-200 transition-colors"
              title="Exportar para Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            </button>
            <button
              type="button"
              id="btn-export-csv-bar"
              onClick={onExportCsv}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md border border-slate-200 transition-colors"
              title="Exportar para CSV (.csv)"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Detailed Dropdown Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center space-x-1 text-xs font-semibold text-slate-500 mr-1">
            <Filter className="w-3 h-3" />
            <span>Filtros:</span>
          </div>

          {/* Classification Dropdown */}
          <select
            id="select-filter-classification"
            value={selectedClassification}
            onChange={(e) => onClassificationChange(e.target.value as any)}
            className="text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md px-2 py-1 focus:outline-none focus:border-[#0072BC]"
          >
            <option value="ALL">Todas as Classificações</option>
            <option value="VERIFICAR_LICENCA">Verificar licença</option>
            <option value="LICENCA_EMPRESA">Licença da empresa</option>
            <option value="SOFTWARE_GRATUITO">Software gratuito</option>
            <option value="FORA_DO_ESCOPO">Fora do escopo</option>
            <option value="MICROSOFT">Microsoft (Ignorado)</option>
          </select>

          {/* Origin Dropdown */}
          <select
            id="select-filter-origin"
            value={selectedOrigin}
            onChange={(e) => onOriginChange(e.target.value as any)}
            className="text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md px-2 py-1 focus:outline-none focus:border-[#0072BC]"
          >
            <option value="ALL">Todas as Origens</option>
            <option value="MANUAL">Origem: Manual (Salvo na Base)</option>
            <option value="AUTOMATICA">Origem: Automática</option>
          </select>

          {/* Software Type Dropdown */}
          <select
            id="select-filter-software-type"
            value={selectedSoftwareType}
            onChange={(e) => onSoftwareTypeChange(e.target.value)}
            className="text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md px-2 py-1 focus:outline-none focus:border-[#0072BC]"
          >
            <option value="ALL">Todos os Tipos</option>
            {availableSoftwareTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          {/* Vendor Dropdown */}
          <select
            id="select-filter-vendor"
            value={selectedVendor}
            onChange={(e) => onVendorChange(e.target.value)}
            className="text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md px-2 py-1 focus:outline-none focus:border-[#0072BC] max-w-[170px]"
          >
            <option value="ALL">Todos os Fabricantes</option>
            {availableVendors.map((vendor) => (
              <option key={vendor} value={vendor}>
                {vendor}
              </option>
            ))}
          </select>

          {/* Reset Filters button */}
          {hasActiveFilters && (
            <button
              type="button"
              id="btn-reset-filters"
              onClick={onResetFilters}
              className="text-xs text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-0.5 rounded transition-colors font-medium flex items-center space-x-1"
            >
              <X className="w-3 h-3" />
              <span>Limpar filtros</span>
            </button>
          )}
        </div>

        {/* Results Counter */}
        <div className="text-xs text-slate-500 font-medium">
          Exibindo <span className="font-bold text-slate-800">{totalFilteredCount}</span> de{' '}
          <span className="font-bold text-slate-800">{totalOriginalCount}</span> {viewMode === 'grouped' ? 'softwares agrupados' : 'itens'}.
        </div>
      </div>
    </div>
  );
};


