import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  Search,
  ChevronRight,
  Sparkles,
  Layers,
  Building,
  UserCheck,
  History,
  Check,
  CheckSquare,
  Square,
  Building2,
  ChevronDown,
  Monitor,
} from 'lucide-react';
import {
  ExactClassification,
  GroupedSoftwareItem,
  SoftwareItem,
  ClassificationOrigin,
  SoftwareType,
  SoftwareLicenseSummary,
} from '../types';

interface SoftwareTableProps {
  viewMode: 'grouped' | 'individual';
  groupedItems: GroupedSoftwareItem[];
  individualItems: SoftwareItem[];
  licenseSummaries?: SoftwareLicenseSummary[];
  onOpenDetails: (item: SoftwareItem | GroupedSoftwareItem) => void;
  onOpenHistory: (item: SoftwareItem | GroupedSoftwareItem) => void;
  onManageLicenses?: (softwareName: string) => void;
  onUpdateClassification: (
    item: SoftwareItem | GroupedSoftwareItem,
    newClassification: ExactClassification,
    notes?: string,
    user?: string
  ) => void;
  onBatchClassify: (
    items: (SoftwareItem | GroupedSoftwareItem)[],
    newClassification: ExactClassification,
    notes?: string,
    user?: string
  ) => void;
  onAnalyzeItemWithAi: (item: SoftwareItem | GroupedSoftwareItem) => void;
  isAiAnalyzing: boolean;
}

export const SoftwareTable: React.FC<SoftwareTableProps> = ({
  viewMode,
  groupedItems,
  individualItems,
  licenseSummaries = [],
  onOpenDetails,
  onOpenHistory,
  onManageLicenses,
  onUpdateClassification,
  onBatchClassify,
  onAnalyzeItemWithAi,
  isAiAnalyzing,
}) => {
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [activeDropdownKey, setActiveDropdownKey] = useState<string | null>(null);

  const currentItems = viewMode === 'grouped' ? groupedItems : individualItems;
  const getItemKey = (item: SoftwareItem | GroupedSoftwareItem, index: number) => {
    return 'items' in item ? (item as GroupedSoftwareItem).normalizedName : `${(item as SoftwareItem).id}-${index}`;
  };

  const isAllSelected = currentItems.length > 0 && selectedKeys.size === currentItems.length;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedKeys(new Set());
    } else {
      const allKeys = new Set(currentItems.map((item, idx) => getItemKey(item, idx)));
      setSelectedKeys(allKeys);
    }
  };

  const toggleSelectItem = (key: string) => {
    const next = new Set(selectedKeys);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    setSelectedKeys(next);
  };

  const handleBatchAction = (classification: ExactClassification) => {
    const targetItems = currentItems.filter((item, idx) => selectedKeys.has(getItemKey(item, idx)));
    if (targetItems.length === 0) return;
    onBatchClassify(targetItems, classification, 'Classificação em lote via SAM');
    setSelectedKeys(new Set());
  };

  const renderSoftwareTypeBadge = (softwareType?: SoftwareType | string) => {
    if (!softwareType || softwareType === 'Outro') return null;

    let badgeClass = 'bg-slate-50 text-slate-600 border-slate-200';
    if (softwareType === 'Driver / Hardware') {
      badgeClass = 'bg-teal-50 text-teal-700 border-teal-200';
    } else if (softwareType === 'Componente / Runtime') {
      badgeClass = 'bg-cyan-50 text-cyan-700 border-cyan-200';
    } else if (softwareType === 'CAD & Engenharia' || softwareType === 'Design & Multimídia') {
      badgeClass = 'bg-indigo-50 text-indigo-700 border-indigo-200';
    } else if (softwareType === 'Segurança / Antivírus') {
      badgeClass = 'bg-rose-50 text-rose-700 border-rose-200';
    } else if (softwareType === 'Navegador Web') {
      badgeClass = 'bg-sky-50 text-sky-700 border-sky-200';
    }

    return (
      <span className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-medium border ${badgeClass}`}>
        {softwareType}
      </span>
    );
  };

  const renderClassificationBadge = (
    type: ExactClassification,
    origin: ClassificationOrigin,
    itemKey: string,
    item: SoftwareItem | GroupedSoftwareItem
  ) => {
    const isOpen = activeDropdownKey === itemKey;

    let badgeContent;
    switch (type) {
      case 'VERIFICAR_LICENCA':
        badgeContent = (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors">
            <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
            <span>Verificar licença</span>
            <ChevronDown className="w-2.5 h-2.5 text-amber-600 opacity-60 ml-0.5" />
          </span>
        );
        break;
      case 'LICENCA_EMPRESA':
        badgeContent = (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-xs font-semibold bg-sky-50 text-[#0072BC] border border-sky-200 hover:bg-sky-100 transition-colors">
            <Building2 className="w-3 h-3 text-[#0072BC] shrink-0" />
            <span>Licença empresa</span>
            <ChevronDown className="w-2.5 h-2.5 text-[#0072BC] opacity-60 ml-0.5" />
          </span>
        );
        break;
      case 'SOFTWARE_GRATUITO':
        badgeContent = (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors">
            <CheckCircle className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>Software gratuito</span>
            <ChevronDown className="w-2.5 h-2.5 text-emerald-600 opacity-60 ml-0.5" />
          </span>
        );
        break;
      case 'FORA_DO_ESCOPO':
        badgeContent = (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors">
            <Layers className="w-3 h-3 text-slate-500 shrink-0" />
            <span>Fora do escopo</span>
            <ChevronDown className="w-2.5 h-2.5 text-slate-500 opacity-60 ml-0.5" />
          </span>
        );
        break;
      case 'MICROSOFT':
        badgeContent = (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 transition-colors">
            <ShieldCheck className="w-3 h-3 text-slate-400 shrink-0" />
            <span>Microsoft</span>
            <ChevronDown className="w-2.5 h-2.5 text-slate-400 opacity-60 ml-0.5" />
          </span>
        );
        break;
    }

    return (
      <div className="relative inline-block text-left">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setActiveDropdownKey(isOpen ? null : itemKey);
          }}
          className="focus:outline-none focus:ring-1 focus:ring-[#0072BC] rounded text-left"
          title="Clique para alterar a classificação e salvar na base"
        >
          {badgeContent}
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={(e) => {
                e.stopPropagation();
                setActiveDropdownKey(null);
              }}
            />
            <div
              className="absolute left-0 mt-1 w-64 rounded-md bg-white shadow-lg border border-slate-200 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-2 py-1 border-b border-slate-100 mb-1">
                <span className="text-[11px] font-semibold text-slate-700 block">Classificação de Licenciamento</span>
                <span className="text-[10px] text-slate-400">
                  Salva na base com prioridade sobre regras automáticas.
                </span>
              </div>

              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateClassification(item, 'VERIFICAR_LICENCA');
                    setActiveDropdownKey(null);
                  }}
                  className={`w-full text-left px-2 py-1.5 rounded text-xs font-medium flex items-center justify-between transition-colors ${
                    type === 'VERIFICAR_LICENCA' ? 'bg-amber-50 text-amber-900 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                    <span>Verificar licença</span>
                  </div>
                  {type === 'VERIFICAR_LICENCA' && <Check className="w-3 h-3 text-amber-600" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateClassification(item, 'LICENCA_EMPRESA');
                    setActiveDropdownKey(null);
                  }}
                  className={`w-full text-left px-2 py-1.5 rounded text-xs font-medium flex items-center justify-between transition-colors ${
                    type === 'LICENCA_EMPRESA' ? 'bg-sky-50 text-[#0072BC] font-semibold' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-3 h-3 text-[#0072BC]" />
                    <span>Licença da empresa</span>
                  </div>
                  {type === 'LICENCA_EMPRESA' && <Check className="w-3 h-3 text-[#0072BC]" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateClassification(item, 'SOFTWARE_GRATUITO');
                    setActiveDropdownKey(null);
                  }}
                  className={`w-full text-left px-2 py-1.5 rounded text-xs font-medium flex items-center justify-between transition-colors ${
                    type === 'SOFTWARE_GRATUITO' ? 'bg-emerald-50 text-emerald-900 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-3 h-3 text-emerald-600" />
                    <span>Software gratuito</span>
                  </div>
                  {type === 'SOFTWARE_GRATUITO' && <Check className="w-3 h-3 text-emerald-600" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateClassification(item, 'FORA_DO_ESCOPO');
                    setActiveDropdownKey(null);
                  }}
                  className={`w-full text-left px-2 py-1.5 rounded text-xs font-medium flex items-center justify-between transition-colors ${
                    type === 'FORA_DO_ESCOPO' ? 'bg-slate-100 text-slate-900 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <Layers className="w-3 h-3 text-slate-600" />
                    <span>Fora do escopo</span>
                  </div>
                  {type === 'FORA_DO_ESCOPO' && <Check className="w-3 h-3 text-slate-600" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateClassification(item, 'MICROSOFT');
                    setActiveDropdownKey(null);
                  }}
                  className={`w-full text-left px-2 py-1.5 rounded text-xs font-medium flex items-center justify-between transition-colors ${
                    type === 'MICROSOFT' ? 'bg-slate-100 text-slate-900 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-3 h-3 text-slate-500" />
                    <span>Microsoft (Ignorado)</span>
                  </div>
                  {type === 'MICROSOFT' && <Check className="w-3 h-3 text-slate-600" />}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderOriginBadge = (origin: ClassificationOrigin) => {
    if (origin === 'MANUAL') {
      return (
        <span
          className="inline-flex items-center space-x-1 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-sky-50 text-[#0072BC] border border-sky-200"
          title="Classificação definida manualmente na base de conhecimento"
        >
          <UserCheck className="w-2.5 h-2.5 text-[#0072BC]" />
          <span>Manual</span>
        </span>
      );
    }

    return (
      <span
        className="inline-flex items-center space-x-1 px-1.5 py-0.2 rounded text-[10px] font-medium bg-slate-50 text-slate-500 border border-slate-200"
        title="Classificação obtida automaticamente por regras SAM"
      >
        <span>Auto</span>
      </span>
    );
  };

  const isEmpty = currentItems.length === 0;

  if (isEmpty) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-12 text-center shadow-2xs">
        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
          <Search className="w-5 h-5" />
        </div>
        <h4 className="text-sm font-bold text-slate-800">Nenhum software corresponde aos filtros</h4>
        <p className="text-xs text-slate-500 mt-1">
          Tente ajustar os critérios de pesquisa ou limpar os filtros aplicados.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Batch Action Toolbar */}
      {selectedKeys.size > 0 && (
        <div className="bg-slate-800 text-white rounded-lg p-2.5 px-4 flex flex-wrap items-center justify-between gap-3 shadow-sm animate-in fade-in duration-150">
          <div className="flex items-center space-x-2 text-xs font-semibold">
            <CheckSquare className="w-4 h-4 text-[#0072BC]" />
            <span>
              {selectedKeys.size} software(s) selecionado(s)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-300 text-xs mr-1">Definir em lote:</span>
            <button
              type="button"
              onClick={() => handleBatchAction('VERIFICAR_LICENCA')}
              className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-medium transition-colors"
            >
              Verificar licença
            </button>
            <button
              type="button"
              onClick={() => handleBatchAction('LICENCA_EMPRESA')}
              className="px-2 py-1 rounded bg-[#0072BC] hover:bg-[#005a96] text-white font-medium transition-colors"
            >
              Licença da empresa
            </button>
            <button
              type="button"
              onClick={() => handleBatchAction('SOFTWARE_GRATUITO')}
              className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors"
            >
              Software gratuito
            </button>
            <button
              type="button"
              onClick={() => handleBatchAction('FORA_DO_ESCOPO')}
              className="px-2 py-1 rounded bg-slate-600 hover:bg-slate-500 text-white font-medium transition-colors"
            >
              Fora do escopo
            </button>
            <button
              type="button"
              onClick={() => setSelectedKeys(new Set())}
              className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-300 transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Main Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0072BC] text-white text-xs font-semibold uppercase tracking-wider">
                <th className="py-3 px-3 w-10 text-center">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="p-0.5 text-sky-200 hover:text-white rounded"
                    title={isAllSelected ? 'Desmarcar todos' : 'Selecionar todos'}
                  >
                    {isAllSelected ? (
                      <CheckSquare className="w-3.5 h-3.5 text-white" />
                    ) : (
                      <Square className="w-3.5 h-3.5" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-3.5 font-semibold text-xs text-white">Software Encontrado</th>
                <th className="py-3 px-3.5 font-semibold text-xs text-white">Software Normalizado & Tipo</th>
                <th className="py-3 px-3.5 font-semibold text-xs text-white">Fabricante</th>
                <th className="py-3 px-2.5 font-semibold text-xs text-white text-center">Versão</th>
                <th className="py-3 px-3.5 font-semibold text-xs text-white min-w-[180px]">Classificação</th>
                <th className="py-3 px-2.5 font-semibold text-xs text-white text-center">Origem</th>
                <th className="py-3 px-3.5 font-semibold text-xs text-white min-w-[200px]">Motivo / Base SAM</th>
                <th className="py-3 px-3.5 font-semibold text-xs text-white text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {(viewMode === 'grouped' ? groupedItems.length === 0 : individualItems.length === 0) && (
                <tr>
                  <td colSpan={9} className="py-12 px-4 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <Layers className="w-10 h-10 text-slate-300 mb-2" />
                      <p className="text-sm font-semibold text-slate-700">Nenhum software na auditoria atual</p>
                      <p className="text-xs text-slate-500 max-w-md mt-0.5">
                        Cole a lista exportada do OCS Inventory ou importe um arquivo acima para iniciar a auditoria.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
              {viewMode === 'grouped'
                ? groupedItems.map((group, idx) => {
                    const itemKey = getItemKey(group, idx);
                    const isSelected = selectedKeys.has(itemKey);
                    const isRequired = group.classification === 'VERIFICAR_LICENCA';
                    const hasHistory = group.databaseHistory && group.databaseHistory.length > 0;

                    return (
                      <tr
                        key={`grp-${group.normalizedName}-${idx}`}
                        className={`transition-colors hover:bg-slate-50 ${
                          isSelected ? 'bg-sky-50/50' : isRequired ? 'bg-amber-50/30' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => toggleSelectItem(itemKey)}
                            className="p-0.5 text-slate-400 hover:text-slate-700 rounded"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-3.5 h-3.5 text-[#0072BC]" />
                            ) : (
                              <Square className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </td>

                        {/* Software Encontrado (OCS Raw Names) */}
                        <td className="py-2.5 px-3.5 text-slate-700 max-w-[240px]">
                          <div className="font-mono text-xs font-medium text-slate-800 break-words">
                            {group.rawNames[0]}
                          </div>
                          {group.rawNames.length > 1 && (
                            <div className="text-[10px] text-slate-500 mt-0.5 flex items-center space-x-1">
                              <Layers className="w-2.5 h-2.5 text-slate-400" />
                              <span>+{group.rawNames.length - 1} variações no OCS</span>
                            </div>
                          )}
                          <div className="flex items-center space-x-1.5 mt-1">
                            {group.totalInstallations > 1 && (
                              <span className="text-[10px] font-medium bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded border border-slate-200 flex items-center space-x-1">
                                <Monitor className="w-2.5 h-2.5 text-slate-400" />
                                <span>{group.totalInstallations} computadores</span>
                              </span>
                            )}
                            {group.isNewSoftware && (
                              <span className="text-[9px] font-semibold bg-sky-50 text-[#0072BC] px-1.5 py-0.2 rounded border border-sky-200">
                                Novo
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Software Normalizado & Tipo */}
                        <td className="py-2.5 px-3.5">
                          <div className="font-bold text-slate-900 text-xs">{group.normalizedName}</div>
                          <div className="flex flex-wrap items-center gap-1 mt-0.5">
                            {renderSoftwareTypeBadge(group.softwareType)}
                            <span className="text-[10px] text-slate-500">{group.category}</span>
                            {(() => {
                              const sNorm = group.normalizedName.toLowerCase();
                              const licSummary = licenseSummaries.find(
                                (s) => s.softwareName.toLowerCase() === sNorm
                              );
                              if (!licSummary || licSummary.totalAcquired === 0) {
                                return (
                                  <span className="text-[9px] font-medium bg-slate-100 text-slate-500 px-1 py-0.2 rounded border border-slate-200">
                                    Sem Licença Cadastrada
                                  </span>
                                );
                              }
                              if (licSummary.status === 'EXCEDENTE') {
                                return (
                                  <span className="text-[9px] font-semibold bg-red-50 text-red-700 px-1 py-0.2 rounded border border-red-200">
                                    Excedente (+{licSummary.excess})
                                  </span>
                                );
                              }
                              if (licSummary.status === 'EXPIRADA') {
                                return (
                                  <span className="text-[9px] font-semibold bg-red-50 text-red-700 px-1 py-0.2 rounded border border-red-200">
                                    Expirada
                                  </span>
                                );
                              }
                              if (licSummary.status === 'LIMITE_ATINGIDO') {
                                return (
                                  <span className="text-[9px] font-semibold bg-amber-50 text-amber-700 px-1 py-0.2 rounded border border-amber-200">
                                    Limite ({licSummary.totalInUse}/{licSummary.totalAcquired})
                                  </span>
                                );
                              }
                              return (
                                <span className="text-[9px] font-semibold bg-emerald-50 text-emerald-700 px-1 py-0.2 rounded border border-emerald-200">
                                  Licenciado ({licSummary.totalInUse}/{licSummary.totalAcquired})
                                </span>
                              );
                            })()}
                          </div>
                        </td>

                        {/* Fabricante */}
                        <td className="py-2.5 px-3.5 text-slate-700 font-medium">
                          <div className="flex items-center space-x-1">
                            <Building className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{group.vendor}</span>
                          </div>
                        </td>

                        {/* Versão */}
                        <td className="py-2.5 px-2.5 text-center text-slate-700">
                          {group.distinctVersions.length > 0 ? (
                            <div className="flex flex-wrap items-center justify-center gap-0.5">
                              {group.distinctVersions.map((v) => (
                                <span
                                  key={v}
                                  className="px-1 py-0.2 bg-slate-100 font-mono text-[10px] text-slate-600 rounded border border-slate-200"
                                >
                                  {v}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        {/* Classificação Interativa */}
                        <td className="py-2.5 px-3.5">
                          {renderClassificationBadge(group.classification, group.origin, itemKey, group)}
                        </td>

                        {/* Origem */}
                        <td className="py-2.5 px-2.5 text-center">
                          {renderOriginBadge(group.origin)}
                        </td>

                        {/* Motivo */}
                        <td className="py-2.5 px-3.5 text-slate-600 leading-relaxed max-w-[240px]">
                          <p className="line-clamp-2 text-xs" title={group.reason}>
                            {group.reason}
                          </p>
                          {group.licenseNotes && (
                            <div className="text-[10px] text-[#0072BC] bg-sky-50 px-1.5 py-0.2 rounded border border-sky-200 mt-0.5 inline-block font-medium">
                              Nota: {group.licenseNotes}
                            </div>
                          )}
                        </td>

                        {/* Ações */}
                        <td className="py-2.5 px-3.5 text-right">
                          <div className="flex items-center justify-end space-x-1">
                            {hasHistory && (
                              <button
                                type="button"
                                onClick={() => onOpenHistory(group)}
                                className="p-1 text-slate-500 hover:text-[#0072BC] hover:bg-sky-50 rounded transition-colors"
                                title="Ver histórico de alterações"
                              >
                                <History className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onOpenDetails(group)}
                              className="px-2 py-0.5 text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 rounded border border-slate-300 transition-colors flex items-center space-x-1"
                              title="Ver detalhes completos"
                            >
                              <span>Detalhes</span>
                              <ChevronRight className="w-3 h-3 text-slate-400" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                : individualItems.map((item, idx) => {
                    const itemKey = getItemKey(item, idx);
                    const isSelected = selectedKeys.has(itemKey);
                    const isRequired = item.classification === 'VERIFICAR_LICENCA';
                    const hasHistory = item.databaseHistory && item.databaseHistory.length > 0;

                    return (
                      <tr
                        key={`item-${item.id}-${idx}`}
                        className={`transition-colors hover:bg-slate-50 ${
                          isSelected ? 'bg-sky-50/50' : isRequired ? 'bg-amber-50/30' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => toggleSelectItem(itemKey)}
                            className="p-0.5 text-slate-400 hover:text-slate-700 rounded"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-3.5 h-3.5 text-[#0072BC]" />
                            ) : (
                              <Square className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </td>

                        {/* Software Encontrado */}
                        <td className="py-2.5 px-3.5 text-slate-800 font-mono text-xs font-medium max-w-[240px] break-words">
                          <div>{item.rawName}</div>
                          <div className="flex flex-wrap items-center gap-1 mt-0.5">
                            {item.rawComputer && (
                              <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-sans flex items-center space-x-1">
                                <Monitor className="w-2.5 h-2.5 text-slate-400" />
                                <span>{item.rawComputer}</span>
                              </span>
                            )}
                            {item.isNewSoftware && (
                              <span className="text-[9px] font-semibold bg-sky-50 text-[#0072BC] px-1.5 py-0.2 rounded border border-sky-200 font-sans">
                                Novo
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Software Normalizado & Tipo */}
                        <td className="py-2.5 px-3.5">
                          <div className="font-bold text-slate-900 text-xs">{item.normalizedName}</div>
                          <div className="flex flex-wrap items-center gap-1 mt-0.5">
                            {renderSoftwareTypeBadge(item.softwareType)}
                            <span className="text-[10px] text-slate-500">{item.category}</span>
                            {(() => {
                              const sNorm = item.normalizedName.toLowerCase();
                              const licSummary = licenseSummaries.find(
                                (s) => s.softwareName.toLowerCase() === sNorm
                              );
                              if (!licSummary || licSummary.totalAcquired === 0) {
                                return (
                                  <span className="text-[9px] font-medium bg-slate-100 text-slate-500 px-1 py-0.2 rounded border border-slate-200">
                                    Sem Licença
                                  </span>
                                );
                              }
                              const compName = item.rawComputer?.trim().toLowerCase();
                              const assignment = licSummary.detectedComputers.find(
                                (c) => c.computerName.toLowerCase() === compName
                              );
                              if (assignment?.isLicensed) {
                                return (
                                  <span className="text-[9px] font-semibold bg-emerald-50 text-emerald-800 px-1 py-0.2 rounded border border-emerald-200">
                                    ✓ Licenciado {assignment.assignedLicenseCode ? `(${assignment.assignedLicenseCode})` : ''}
                                  </span>
                                );
                              }
                              return (
                                <span className="text-[9px] font-semibold bg-red-50 text-red-800 px-1 py-0.2 rounded border border-red-200">
                                  Sem Licença / Excedente
                                </span>
                              );
                            })()}
                          </div>
                        </td>

                        {/* Fabricante */}
                        <td className="py-2.5 px-3.5 text-slate-700 font-medium">
                          <div className="flex items-center space-x-1">
                            <Building className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{item.vendor}</span>
                          </div>
                        </td>

                        {/* Versão */}
                        <td className="py-2.5 px-2.5 text-center text-slate-700">
                          <span className="px-1 py-0.2 bg-slate-100 font-mono text-[10px] text-slate-600 rounded border border-slate-200">
                            {item.version || '-'}
                          </span>
                        </td>

                        {/* Classificação Interativa */}
                        <td className="py-2.5 px-3.5">
                          {renderClassificationBadge(item.classification, item.origin, itemKey, item)}
                        </td>

                        {/* Origem */}
                        <td className="py-2.5 px-2.5 text-center">
                          {renderOriginBadge(item.origin)}
                        </td>

                        {/* Motivo */}
                        <td className="py-2.5 px-3.5 text-slate-600 leading-relaxed max-w-[240px]">
                          <p className="line-clamp-2 text-xs" title={item.reason}>
                            {item.reason}
                          </p>
                          {item.licenseNotes && (
                            <div className="text-[10px] text-[#0072BC] bg-sky-50 px-1.5 py-0.2 rounded border border-sky-200 mt-0.5 inline-block font-medium">
                              Nota: {item.licenseNotes}
                            </div>
                          )}
                        </td>

                        {/* Ações */}
                        <td className="py-2.5 px-3.5 text-right">
                          <div className="flex items-center justify-end space-x-1">
                            {hasHistory && (
                              <button
                                type="button"
                                onClick={() => onOpenHistory(item)}
                                className="p-1 text-slate-500 hover:text-[#0072BC] hover:bg-sky-50 rounded transition-colors"
                                title="Ver histórico de alterações"
                              >
                                <History className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onOpenDetails(item)}
                              className="px-2 py-0.5 text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 rounded border border-slate-300 transition-colors flex items-center space-x-1"
                              title="Ver detalhes"
                            >
                              <span>Detalhes</span>
                              <ChevronRight className="w-3 h-3 text-slate-400" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

