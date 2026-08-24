import React from 'react';
import {
  Layers,
  CheckCircle2,
  AlertTriangle,
  Building,
  Shield,
  Flame,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import { AuditSummary, ExactClassification } from '../types';

interface SummaryDashboardProps {
  summary: AuditSummary;
  activeClassificationFilter: ExactClassification | 'ALL' | 'ONLY_LICENSES_REQUIRED';
  onSelectFilter: (type: ExactClassification | 'ALL' | 'ONLY_LICENSES_REQUIRED') => void;
  onlyRequiredActive: boolean;
  onToggleOnlyRequired: () => void;
  newSoftwaresCount?: number;
  isNewOnlyActive?: boolean;
  onToggleNewOnly?: () => void;
}

export const SummaryDashboard: React.FC<SummaryDashboardProps> = ({
  summary,
  activeClassificationFilter,
  onSelectFilter,
  onlyRequiredActive,
  onToggleOnlyRequired,
  newSoftwaresCount = 0,
  isNewOnlyActive = false,
  onToggleNewOnly,
}) => {
  const total = summary.total;
  const pctVerificar = total > 0 ? Math.round((summary.verificarLicenca / total) * 100) : 0;
  const pctLicencaEmpresa = total > 0 ? Math.round((summary.licencaEmpresa / total) * 100) : 0;
  const pctSoftwareGratuito = total > 0 ? Math.round((summary.softwareGratuito / total) * 100) : 0;
  const pctMicrosoft = total > 0 ? Math.round((summary.microsoft / total) * 100) : 0;

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-5 mb-5 shadow-2xs">
      {/* Title bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <h3 className="text-base font-bold text-slate-900">Resumo da Auditoria</h3>
          {summary.manualCount > 0 && (
            <span className="text-[11px] px-2 py-0.5 rounded bg-sky-50 text-[#0072BC] border border-sky-100 font-medium flex items-center space-x-1">
              <UserCheck className="w-3 h-3" />
              <span>{summary.manualCount} salvos na base</span>
            </span>
          )}
          {newSoftwaresCount > 0 && onToggleNewOnly && (
            <button
              type="button"
              onClick={onToggleNewOnly}
              className={`text-[11px] px-2 py-0.5 rounded font-medium border transition-colors flex items-center space-x-1 ${
                isNewOnlyActive
                  ? 'bg-[#0072BC] text-white border-[#0072BC]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
              title="Filtrar novos softwares não cadastrados"
            >
              <Sparkles className="w-3 h-3 text-[#0072BC]" />
              <span>{newSoftwaresCount} novos</span>
            </button>
          )}
        </div>

        {summary.verificarLicenca > 0 && (
          <button
            type="button"
            id="btn-toggle-only-required-dashboard"
            onClick={onToggleOnlyRequired}
            className={`px-3 py-1 text-xs font-semibold rounded-md border transition-all flex items-center space-x-1.5 ${
              onlyRequiredActive
                ? 'bg-amber-600 text-white border-amber-700 shadow-2xs'
                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
            }`}
          >
            <AlertTriangle className={`w-3.5 h-3.5 ${onlyRequiredActive ? 'text-white' : 'text-amber-600'}`} />
            <span>Verificar Licença ({summary.verificarLicenca})</span>
          </button>
        )}
      </div>

      {/* Distribution Progress Bar */}
      <div className="my-3.5">
        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
          {total > 0 ? (
            <>
              <div
                className="bg-amber-500 h-full transition-all duration-300"
                style={{ width: `${pctVerificar}%` }}
                title={`Verificar licença: ${summary.verificarLicenca} (${pctVerificar}%)`}
              />
              <div
                className="bg-[#0072BC] h-full transition-all duration-300"
                style={{ width: `${pctLicencaEmpresa}%` }}
                title={`Licença da empresa: ${summary.licencaEmpresa} (${pctLicencaEmpresa}%)`}
              />
              <div
                className="bg-emerald-600 h-full transition-all duration-300"
                style={{ width: `${pctSoftwareGratuito}%` }}
                title={`Software gratuito: ${summary.softwareGratuito} (${pctSoftwareGratuito}%)`}
              />
              <div
                className="bg-slate-400 h-full transition-all duration-300"
                style={{ width: `${pctMicrosoft}%` }}
                title={`Microsoft: ${summary.microsoft} (${pctMicrosoft}%)`}
              />
            </>
          ) : (
            <div className="w-full h-full bg-slate-100" />
          )}
        </div>
      </div>

      {/* Metric Indicators Row (Clean corporate tiles) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {/* Total */}
        <button
          type="button"
          id="summary-card-total"
          onClick={() => onSelectFilter('ALL')}
          className={`text-left p-3 rounded-md border transition-all ${
            activeClassificationFilter === 'ALL' && !onlyRequiredActive && !isNewOnlyActive
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
          }`}
        >
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Total Analisado
          </div>
          <div className="text-xl font-bold mt-0.5">{summary.total}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {total > 0 ? '100%' : '0 itens'}
          </div>
        </button>

        {/* Verificar Licença */}
        <button
          type="button"
          id="summary-card-verificar"
          onClick={() => onSelectFilter('VERIFICAR_LICENCA')}
          className={`text-left p-3 rounded-md border transition-all ${
            (activeClassificationFilter === 'VERIFICAR_LICENCA' || onlyRequiredActive) && !isNewOnlyActive
              ? 'bg-amber-600 text-white border-amber-700'
              : 'bg-amber-50/60 hover:bg-amber-100/60 border-amber-200 text-amber-950'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
            Verificar Licença
          </div>
          <div className="text-xl font-bold text-amber-900 mt-0.5">
            {(activeClassificationFilter === 'VERIFICAR_LICENCA' || onlyRequiredActive) && !isNewOnlyActive ? (
              <span className="text-white">{summary.verificarLicenca}</span>
            ) : (
              summary.verificarLicenca
            )}
          </div>
          <div className={`text-[11px] mt-0.5 ${(activeClassificationFilter === 'VERIFICAR_LICENCA' || onlyRequiredActive) && !isNewOnlyActive ? 'text-amber-100' : 'text-amber-700'}`}>
            {pctVerificar}% do total
          </div>
        </button>

        {/* Licença Empresa */}
        <button
          type="button"
          id="summary-card-licenca-empresa"
          onClick={() => onSelectFilter('LICENCA_EMPRESA')}
          className={`text-left p-3 rounded-md border transition-all ${
            activeClassificationFilter === 'LICENCA_EMPRESA' && !onlyRequiredActive && !isNewOnlyActive
              ? 'bg-[#0072BC] text-white border-[#0072BC]'
              : 'bg-sky-50/60 hover:bg-sky-100/60 border-sky-200 text-slate-900'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0072BC]">
            Licença Empresa
          </div>
          <div className="text-xl font-bold text-[#0072BC] mt-0.5">
            {activeClassificationFilter === 'LICENCA_EMPRESA' && !onlyRequiredActive && !isNewOnlyActive ? (
              <span className="text-white">{summary.licencaEmpresa}</span>
            ) : (
              summary.licencaEmpresa
            )}
          </div>
          <div className={`text-[11px] mt-0.5 ${activeClassificationFilter === 'LICENCA_EMPRESA' && !onlyRequiredActive && !isNewOnlyActive ? 'text-sky-100' : 'text-slate-500'}`}>
            {pctLicencaEmpresa}% licenciado
          </div>
        </button>

        {/* Software Gratuito */}
        <button
          type="button"
          id="summary-card-gratuito"
          onClick={() => onSelectFilter('SOFTWARE_GRATUITO')}
          className={`text-left p-3 rounded-md border transition-all ${
            activeClassificationFilter === 'SOFTWARE_GRATUITO' && !onlyRequiredActive && !isNewOnlyActive
              ? 'bg-emerald-700 text-white border-emerald-800'
              : 'bg-emerald-50/60 hover:bg-emerald-100/60 border-emerald-200 text-slate-900'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
            Software Gratuito
          </div>
          <div className="text-xl font-bold text-emerald-700 mt-0.5">
            {activeClassificationFilter === 'SOFTWARE_GRATUITO' && !onlyRequiredActive && !isNewOnlyActive ? (
              <span className="text-white">{summary.softwareGratuito}</span>
            ) : (
              summary.softwareGratuito
            )}
          </div>
          <div className={`text-[11px] mt-0.5 ${activeClassificationFilter === 'SOFTWARE_GRATUITO' && !onlyRequiredActive && !isNewOnlyActive ? 'text-emerald-100' : 'text-slate-500'}`}>
            {pctSoftwareGratuito}% livre / open source
          </div>
        </button>

        {/* Microsoft */}
        <button
          type="button"
          id="summary-card-microsoft"
          onClick={() => onSelectFilter('MICROSOFT')}
          className={`text-left p-3 rounded-md border transition-all ${
            activeClassificationFilter === 'MICROSOFT' && !onlyRequiredActive && !isNewOnlyActive
              ? 'bg-slate-700 text-white border-slate-800'
              : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
          }`}
        >
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Microsoft
          </div>
          <div className="text-xl font-bold mt-0.5">
            {activeClassificationFilter === 'MICROSOFT' && !onlyRequiredActive && !isNewOnlyActive ? (
              <span className="text-white">{summary.microsoft}</span>
            ) : (
              summary.microsoft
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {pctMicrosoft}% contrato corporativo
          </div>
        </button>
      </div>
    </div>
  );
};


