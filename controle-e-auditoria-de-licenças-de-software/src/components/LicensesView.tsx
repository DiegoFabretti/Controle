import React, { useState, useMemo } from 'react';
import {
  Key,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Laptop,
  Building,
  Info,
  Check,
  ChevronRight,
  Filter,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  SoftwareLicense,
  SoftwareLicenseSummary,
  GlobalLicenseStats,
  LicenseStatus,
} from '../types';
import { exportLicensesToCsv, exportLicensesToExcel } from '../utils/exportUtils';

export interface LicensesViewProps {
  licenses?: SoftwareLicense[];
  summaries?: SoftwareLicenseSummary[];
  globalStats?: GlobalLicenseStats;
  stats?: GlobalLicenseStats; // fallback alias
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onOpenAddLicense: (softwareName?: string, vendor?: string) => void;
  onOpenEditLicense: (license: SoftwareLicense) => void;
  onOpenDetailModal: (summary: SoftwareLicenseSummary) => void;
  onResetDefaultLicenses?: () => Promise<void>;
  onRefresh?: () => void;
}

export const LicensesView: React.FC<LicensesViewProps> = ({
  licenses = [],
  summaries = [],
  globalStats,
  stats,
  isLoading = false,
  error = null,
  onRetry,
  onOpenAddLicense,
  onOpenEditLicense,
  onOpenDetailModal,
  onResetDefaultLicenses,
  onRefresh,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LicenseStatus>('ALL');

  // Safe global statistics object with 0 defaults
  const effectiveStats: GlobalLicenseStats = useMemo(() => {
    const raw = globalStats || stats;
    if (raw) {
      return {
        totalLicenses: raw.totalLicenses ?? 0,
        inUseLicenses: raw.inUseLicenses ?? 0,
        availableLicenses: raw.availableLicenses ?? 0,
        excessLicenses: raw.excessLicenses ?? 0,
        problemSoftwares: raw.problemSoftwares ?? 0,
        totalSoftwaresMonitored: raw.totalSoftwaresMonitored ?? summaries.length,
        expiredLicenses: raw.expiredLicenses ?? 0,
      };
    }

    // Compute on the fly if not passed
    let totalLicenses = 0;
    let inUseLicenses = 0;
    let availableLicenses = 0;
    let excessLicenses = 0;
    let problemSoftwares = 0;
    let expiredLicenses = 0;

    for (const s of summaries || []) {
      totalLicenses += s.totalAcquired || 0;
      inUseLicenses += s.totalInUse || 0;
      availableLicenses += s.totalAvailable || 0;
      excessLicenses += s.excess || 0;
      if (s.status === 'EXCEDENTE' || s.status === 'SEM_LICENCA' || s.status === 'EXPIRADA') {
        problemSoftwares++;
      }
      if (s.status === 'EXPIRADA') {
        expiredLicenses += s.totalAcquired || 0;
      }
    }

    return {
      totalLicenses,
      inUseLicenses,
      availableLicenses,
      excessLicenses,
      problemSoftwares,
      totalSoftwaresMonitored: summaries.length,
      expiredLicenses,
    };
  }, [globalStats, stats, summaries]);

  // Filtered summaries
  const safeSummaries = Array.isArray(summaries) ? summaries : [];
  const safeLicenses = Array.isArray(licenses) ? licenses : [];

  const filteredSummaries = useMemo(() => {
    return safeSummaries.filter((s) => {
      if (!s) return false;
      const sName = (s.softwareName || '').toLowerCase();
      const sVendor = (s.vendor || '').toLowerCase();
      const sCategory = (s.category || '').toLowerCase();

      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = sName.includes(q);
        const matchVendor = sVendor.includes(q);
        const matchCategory = sCategory.includes(q);
        const matchComp = (s.detectedComputers || []).some((c) =>
          (c?.computerName || '').toLowerCase().includes(q)
        );
        const matchLic = (s.licenses || []).some(
          (l) =>
            (l?.licenseCode || '').toLowerCase().includes(q) ||
            (l?.contractNumber && l.contractNumber.toLowerCase().includes(q)) ||
            (l?.serialNumber && l.serialNumber.toLowerCase().includes(q))
        );
        if (!matchName && !matchVendor && !matchCategory && !matchComp && !matchLic) {
          return false;
        }
      }

      // 2. Status Filter
      if (statusFilter !== 'ALL' && s.status !== statusFilter) {
        return false;
      }

      return true;
    });
  }, [safeSummaries, searchQuery, statusFilter]);

  // Counts by status
  const countsByStatus = useMemo(() => {
    let disponivel = 0;
    let limite = 0;
    let excedente = 0;
    let semLicenca = 0;
    let expirada = 0;

    for (const s of safeSummaries) {
      if (!s) continue;
      if (s.status === 'DISPONIVEL') disponivel++;
      else if (s.status === 'LIMITE_ATINGIDO') limite++;
      else if (s.status === 'EXCEDENTE') excedente++;
      else if (s.status === 'SEM_LICENCA') semLicenca++;
      else if (s.status === 'EXPIRADA') expirada++;
    }

    return { disponivel, limite, excedente, semLicenca, expirada };
  }, [safeSummaries]);

  const handleExportExcel = () => {
    exportLicensesToExcel(safeSummaries, safeLicenses);
  };

  const handleExportCsv = () => {
    exportLicensesToCsv(filteredSummaries);
  };

  const renderStatusBadge = (status: LicenseStatus, excess: number) => {
    switch (status) {
      case 'DISPONIVEL':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
            <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600 shrink-0" />
            Disponível
          </span>
        );
      case 'LIMITE_ATINGIDO':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
            <AlertTriangle className="w-3 h-3 mr-1 text-amber-600 shrink-0" />
            Limite Atingido
          </span>
        );
      case 'EXCEDENTE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-50 text-red-800 border border-red-200 whitespace-nowrap">
            <ShieldAlert className="w-3 h-3 mr-1 text-red-600 shrink-0" />
            Excedente (+{excess})
          </span>
        );
      case 'EXPIRADA':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-50 text-red-800 border border-red-200 whitespace-nowrap">
            <AlertTriangle className="w-3 h-3 mr-1 text-red-600 shrink-0" />
            Expirada
          </span>
        );
      case 'SEM_LICENCA':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-50 text-slate-700 border border-slate-200 whitespace-nowrap">
            <AlertTriangle className="w-3 h-3 mr-1 text-slate-400 shrink-0" />
            Não Cadastrada
          </span>
        );
    }
  };

  // State: Loading
  if (isLoading) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="bg-white rounded-lg p-10 border border-slate-200 shadow-xs text-center">
          <RefreshCw className="w-8 h-8 text-[#0072BC] animate-spin mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-800">Carregando licenças...</h2>
          <p className="text-xs text-slate-500 mt-1">
            Consultando registros e conciliação com inventário.
          </p>
        </div>
      </main>
    );
  }

  // State: Error
  if (error) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="bg-white rounded-lg p-8 border border-red-200 shadow-xs text-center max-w-lg mx-auto">
          <div className="w-10 h-10 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Falha ao carregar Base de Licenças</h2>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            Ocorreu uma falha ao consultar os dados de licenças.
          </p>
          <div className="flex items-center justify-center space-x-2">
            {onRetry && (
              <button
                id="btn-retry-licenses"
                onClick={onRetry}
                className="px-3.5 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-medium rounded transition-colors flex items-center space-x-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Tentar novamente</span>
              </button>
            )}
            <button
              onClick={() => onOpenAddLicense()}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded border border-slate-300 transition-colors"
            >
              + Nova Licença
            </button>
          </div>
        </div>
      </main>
    );
  }

  const isDatabaseCompletelyEmpty = safeLicenses.length === 0 && safeSummaries.length === 0;

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      {/* Page Header */}
      <div className="bg-white rounded-lg p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded bg-sky-50 border border-sky-100 flex items-center justify-center text-[#0072BC] shrink-0">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">
              Gestão de Licenças
            </h1>
            <p className="text-xs text-slate-500">
              Controle e conciliação de contratos, aquisições e atribuição por estação.
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {safeSummaries.length > 0 && (
            <>
              <button
                id="btn-export-licenses-excel"
                onClick={handleExportExcel}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium rounded border border-slate-300 flex items-center space-x-1.5 transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Excel</span>
              </button>

              <button
                id="btn-export-licenses-csv"
                onClick={handleExportCsv}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium rounded border border-slate-300 flex items-center space-x-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>CSV</span>
              </button>
            </>
          )}

          {onResetDefaultLicenses && (
            <button
              id="btn-reset-default-licenses"
              onClick={onResetDefaultLicenses}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-300 rounded transition-colors flex items-center space-x-1.5"
              title="Restaurar licenças de exemplo da empresa"
            >
              <RotateCcw className="w-3 h-3 text-slate-400" />
              <span>Exemplos</span>
            </button>
          )}

          <button
            id="btn-add-license-primary"
            onClick={() => onOpenAddLicense()}
            className="px-3.5 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded flex items-center space-x-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova Licença</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Top Indicators */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* TOTAL DE LICENÇAS */}
        <div
          onClick={() => setStatusFilter('ALL')}
          className={`bg-white p-3.5 rounded-lg border cursor-pointer transition-colors ${
            statusFilter === 'ALL' ? 'border-[#0072BC] bg-sky-50/20 ring-1 ring-[#0072BC]' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Adquiridas</span>
            <Key className="w-3.5 h-3.5 text-[#0072BC]" />
          </div>
          <div className="text-xl font-bold text-slate-900">{effectiveStats.totalLicenses}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {safeLicenses.length} contrato(s)
          </div>
        </div>

        {/* LICENÇAS EM USO */}
        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Em Uso</span>
            <Laptop className="w-3.5 h-3.5 text-slate-600" />
          </div>
          <div className="text-xl font-bold text-slate-800">{effectiveStats.inUseLicenses}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Instalações cobertas</div>
        </div>

        {/* LICENÇAS DISPONÍVEIS */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'DISPONIVEL' ? 'ALL' : 'DISPONIVEL')}
          className={`bg-white p-3.5 rounded-lg border cursor-pointer transition-colors ${
            statusFilter === 'DISPONIVEL'
              ? 'border-emerald-600 bg-emerald-50/20 ring-1 ring-emerald-600'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Disponíveis</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-emerald-700">{effectiveStats.availableLicenses}</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
            {countsByStatus.disponivel} software(s) com folga
          </div>
        </div>

        {/* LICENÇAS EXCEDENTES */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'EXCEDENTE' ? 'ALL' : 'EXCEDENTE')}
          className={`bg-white p-3.5 rounded-lg border cursor-pointer transition-colors ${
            statusFilter === 'EXCEDENTE'
              ? 'border-red-600 bg-red-50/20 ring-1 ring-red-600'
              : effectiveStats.excessLicenses > 0
              ? 'border-red-200 bg-red-50/10 hover:border-red-300'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-700">Excedentes</span>
            <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
          </div>
          <div className="text-xl font-bold text-red-700">{effectiveStats.excessLicenses}</div>
          <div className="text-[11px] text-red-600 font-medium mt-0.5">
            {countsByStatus.excedente} software(s) em excesso
          </div>
        </div>

        {/* SOFTWARES COM PROBLEMA */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'SEM_LICENCA' ? 'ALL' : 'SEM_LICENCA')}
          className={`bg-white p-3.5 rounded-lg border cursor-pointer transition-colors ${
            statusFilter === 'SEM_LICENCA'
              ? 'border-amber-600 bg-amber-50/20 ring-1 ring-amber-600'
              : effectiveStats.problemSoftwares > 0
              ? 'border-amber-200 bg-amber-50/10 hover:border-amber-300'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Não Cadastrados</span>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-amber-800">{effectiveStats.problemSoftwares}</div>
          <div className="text-[11px] text-amber-700 font-medium mt-0.5">
            {countsByStatus.semLicenca} pendente(s) • {countsByStatus.expirada} expirada(s)
          </div>
        </div>
      </div>

      {/* Empty State Banner when no licenses and no items */}
      {isDatabaseCompletelyEmpty ? (
        <div className="bg-white rounded-lg p-10 border border-slate-200 shadow-xs text-center max-w-xl mx-auto space-y-3">
          <div className="w-10 h-10 bg-sky-50 text-[#0072BC] rounded-full flex items-center justify-center mx-auto">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Nenhuma licença cadastrada</h2>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Cadastre as licenças corporativas adquiridas para monitorar a utilização por computador e evitar passivos de auditoria.
            </p>
          </div>
          <div className="pt-2 flex items-center justify-center gap-2">
            <button
              id="btn-empty-add-license"
              onClick={() => onOpenAddLicense()}
              className="px-3.5 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded transition-colors shadow-xs flex items-center space-x-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar Licença</span>
            </button>
            {onResetDefaultLicenses && (
              <button
                onClick={onResetDefaultLicenses}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium rounded border border-slate-300 transition-colors"
              >
                Carregar Exemplos
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Filter and Search Bar */}
          <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs space-y-2.5">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
              {/* Search Box */}
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  id="input-search-licenses"
                  type="text"
                  placeholder="Buscar por software, fabricante, contrato ou computador..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-4 py-1.5 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-2 text-[11px] text-slate-400 hover:text-slate-600"
                  >
                    Limpar
                  </button>
                )}
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center flex-wrap gap-1.5 pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-500 font-medium mr-1 flex items-center text-[11px]">
                <Filter className="w-3 h-3 mr-1 text-slate-400" /> Status:
              </span>

              <button
                onClick={() => setStatusFilter('ALL')}
                className={`px-2.5 py-0.5 rounded text-xs font-medium transition-colors ${
                  statusFilter === 'ALL'
                    ? 'bg-[#0072BC] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Todos ({safeSummaries.length})
              </button>

              <button
                onClick={() => setStatusFilter('DISPONIVEL')}
                className={`px-2.5 py-0.5 rounded text-xs font-medium transition-colors ${
                  statusFilter === 'DISPONIVEL'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                Disponíveis ({countsByStatus.disponivel})
              </button>

              <button
                onClick={() => setStatusFilter('LIMITE_ATINGIDO')}
                className={`px-2.5 py-0.5 rounded text-xs font-medium transition-colors ${
                  statusFilter === 'LIMITE_ATINGIDO'
                    ? 'bg-amber-600 text-white'
                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                }`}
              >
                Limite Atingido ({countsByStatus.limite})
              </button>

              <button
                onClick={() => setStatusFilter('EXCEDENTE')}
                className={`px-2.5 py-0.5 rounded text-xs font-medium transition-colors ${
                  statusFilter === 'EXCEDENTE'
                    ? 'bg-red-600 text-white'
                    : 'bg-red-50 text-red-800 hover:bg-red-100 border border-red-200'
                }`}
              >
                Excedente ({countsByStatus.excedente})
              </button>

              <button
                onClick={() => setStatusFilter('SEM_LICENCA')}
                className={`px-2.5 py-0.5 rounded text-xs font-medium transition-colors ${
                  statusFilter === 'SEM_LICENCA'
                    ? 'bg-slate-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                Não Cadastrada ({countsByStatus.semLicenca})
              </button>

              {countsByStatus.expirada > 0 && (
                <button
                  onClick={() => setStatusFilter('EXPIRADA')}
                  className={`px-2.5 py-0.5 rounded text-xs font-medium transition-colors ${
                    statusFilter === 'EXPIRADA'
                      ? 'bg-red-700 text-white'
                      : 'bg-red-50 text-red-800 hover:bg-red-100 border border-red-200'
                  }`}
                >
                  Expirada ({countsByStatus.expirada})
                </button>
              )}
            </div>
          </div>

          {/* Main Reconciliation Table */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-[#0b1f33] text-slate-200 uppercase font-semibold text-[11px] tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Software</th>
                    <th className="px-3.5 py-2.5 text-left">Fabricante</th>
                    <th className="px-3.5 py-2.5 text-left">Edição</th>
                    <th className="px-2.5 py-2.5 text-center">Licenças</th>
                    <th className="px-2.5 py-2.5 text-center">Em Uso</th>
                    <th className="px-2.5 py-2.5 text-center">Disponíveis</th>
                    <th className="px-2.5 py-2.5 text-center">Instalações</th>
                    <th className="px-2.5 py-2.5 text-center">Excedente</th>
                    <th className="px-3.5 py-2.5 text-left">Documentação</th>
                    <th className="px-3.5 py-2.5 text-left">Status</th>
                    <th className="px-3.5 py-2.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filteredSummaries.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-4 py-8 text-center text-slate-400">
                        <Key className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm font-semibold text-slate-700">
                          Nenhum registro encontrado
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {searchQuery
                            ? 'Ajuste os termos de pesquisa ou filtros aplicados.'
                            : 'Cadastre uma nova licença para iniciar a gestão.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredSummaries.map((s, index) => {
                      const primaryEdition = s.licenses?.[0]?.edition || '—';
                      return (
                        <tr
                          key={`${s.softwareName}-${index}`}
                          className={`hover:bg-slate-50 transition-colors ${
                            s.status === 'EXCEDENTE'
                              ? 'bg-red-50/20'
                              : s.status === 'DISPONIVEL'
                              ? 'bg-emerald-50/10'
                              : ''
                          }`}
                        >
                          {/* Software Name */}
                          <td className="px-4 py-3">
                            <div className="flex items-center space-x-1.5">
                              <button
                                onClick={() => onOpenDetailModal(s)}
                                className="font-bold text-slate-900 hover:text-[#0072BC] text-left transition-colors text-xs"
                              >
                                <span>{s.softwareName}</span>
                              </button>
                            </div>
                            <div className="flex items-center space-x-2 text-[11px] text-slate-500 mt-0.5">
                              <span>{s.category || 'Geral'}</span>
                              {(s.licenses || []).length > 0 && (
                                <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-1 py-0.2 rounded border border-slate-200">
                                  {s.licenses.length} contrato(s)
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Fabricante */}
                          <td className="px-3.5 py-3 text-slate-700 font-medium">{s.vendor || '—'}</td>

                          {/* Edição */}
                          <td className="px-3.5 py-3 text-slate-600">
                            {primaryEdition}
                          </td>

                          {/* Licenças (Adquiridas) */}
                          <td className="px-2.5 py-3 text-center font-bold text-slate-900">
                            {s.totalAcquired || 0}
                          </td>

                          {/* Em Uso */}
                          <td className="px-2.5 py-3 text-center font-bold text-slate-800">
                            {s.totalInUse || 0}
                          </td>

                          {/* Disponíveis */}
                          <td className="px-2.5 py-3 text-center font-bold text-emerald-700">
                            {s.totalAvailable || 0}
                          </td>

                          {/* Instalações OCS */}
                          <td className="px-2.5 py-3 text-center font-bold text-slate-700">
                            {s.totalDetected || 0}
                          </td>

                          {/* Excedente */}
                          <td className="px-2.5 py-3 text-center">
                            {s.excess > 0 ? (
                              <span className="inline-flex items-center justify-center font-bold text-red-700 bg-red-50 border border-red-200 px-1.5 py-0.2 rounded text-[11px]">
                                +{s.excess}
                              </span>
                            ) : (
                              <span className="text-slate-400 font-mono">0</span>
                            )}
                          </td>

                          {/* Documentação */}
                          <td className="px-3.5 py-3">
                            {s.documentStatus === 'OK' && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
                                <Check className="w-3 h-3 mr-1 text-emerald-600 shrink-0" />
                                Docs OK
                              </span>
                            )}
                            {s.documentStatus === 'PENDENTE' && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                                <AlertTriangle className="w-3 h-3 mr-1 text-amber-600 shrink-0" />
                                Docs Pendentes
                              </span>
                            )}
                            {(s.documentStatus === 'SEM_DOCUMENTACAO' || !s.documentStatus) && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200 whitespace-nowrap">
                                Sem Comprovação
                              </span>
                            )}
                          </td>

                          {/* Status */}
                          <td className="px-3.5 py-3">{renderStatusBadge(s.status, s.excess)}</td>

                          {/* Actions */}
                          <td className="px-3.5 py-3 text-right space-x-1 whitespace-nowrap">
                            <button
                              onClick={() => onOpenDetailModal(s)}
                              className="px-2 py-1 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium rounded border border-slate-300 transition-colors inline-flex items-center space-x-1"
                              title="Ver detalhes de computadores e contratos"
                            >
                              <span>Gerenciar</span>
                              <ChevronRight className="w-3 h-3 text-slate-400" />
                            </button>

                            {s.totalAcquired === 0 && (
                              <button
                                onClick={() => onOpenAddLicense(s.softwareName, s.vendor)}
                                className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-[#0072BC] text-xs font-medium rounded border border-sky-200 transition-colors"
                                title="Cadastrar licença para este software"
                              >
                                + Licença
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer info */}
            <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
              <div>
                Exibindo <span className="font-semibold text-slate-800">{filteredSummaries.length}</span> de{' '}
                <span className="font-semibold text-slate-800">{safeSummaries.length}</span> softwares no quadro.
              </div>
              <div className="flex items-center space-x-3 text-[11px]">
                <span className="flex items-center">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-1" />
                  Disponível: instalações ≤ licenças
                </span>
                <span className="flex items-center">
                  <span className="w-2 h-2 rounded-full bg-red-500 inline-block mr-1" />
                  Excedente: instalações &gt; licenças
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
};

