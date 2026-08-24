import React, { useState } from 'react';
import {
  X,
  ExternalLink,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  Search,
  Sparkles,
  Building,
  Clock,
  UserCheck,
  Layers,
  Building2,
  History,
  Save,
  Tag,
  FileText,
} from 'lucide-react';
import {
  ExactClassification,
  GroupedSoftwareItem,
  SoftwareItem,
  ClassificationOrigin,
} from '../types';

interface SoftwareDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: SoftwareItem | GroupedSoftwareItem | null;
  onSaveClassification: (
    item: SoftwareItem | GroupedSoftwareItem,
    newClassification: ExactClassification,
    notes?: string,
    user?: string
  ) => void;
  onAnalyzeWithAi: (item: SoftwareItem | GroupedSoftwareItem) => void;
  isAiAnalyzing: boolean;
}

export const SoftwareDetailModal: React.FC<SoftwareDetailModalProps> = ({
  isOpen,
  onClose,
  item,
  onSaveClassification,
  onAnalyzeWithAi,
  isAiAnalyzing,
}) => {
  if (!isOpen || !item) return null;

  const isGrouped = 'totalInstallations' in item;
  const rawNames = isGrouped ? (item as GroupedSoftwareItem).rawNames : [(item as SoftwareItem).rawName];
  const distinctVersions = isGrouped
    ? (item as GroupedSoftwareItem).distinctVersions
    : (item as SoftwareItem).version
    ? [(item as SoftwareItem).version]
    : [];

  const [selectedClassification, setSelectedClassification] = useState<ExactClassification>(item.classification);
  const [licenseNotes, setLicenseNotes] = useState<string>(item.licenseNotes || '');
  const [userName, setUserName] = useState<string>('Responsável TI');

  const history = item.databaseHistory || [];

  const handleSave = () => {
    onSaveClassification(item, selectedClassification, licenseNotes, userName);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0b1f33]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0b1f33] text-white flex items-center justify-between border-b border-slate-700/60 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] bg-[#0072BC]/30 text-sky-200 font-semibold px-2 py-0.5 rounded border border-[#0072BC]/40">
                Auditoria SAM
              </span>
              <span className="text-xs text-slate-300 font-medium">{item.category}</span>
              {item.origin === 'MANUAL' && (
                <span className="text-[11px] bg-slate-700 text-slate-200 font-semibold px-2 py-0.5 rounded flex items-center gap-1">
                  <UserCheck className="w-3 h-3" />
                  Salvo Manualmente
                </span>
              )}
            </div>
            <h3 className="font-semibold text-base text-white mt-1">{item.normalizedName}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Main Classification & AI Card */}
          <div className="bg-slate-50 border border-slate-200 rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Classificação Atual
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {item.classification === 'VERIFICAR_LICENCA' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Verificar licença</span>
                  </span>
                )}
                {item.classification === 'LICENCA_EMPRESA' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200">
                    <Building2 className="w-3.5 h-3.5 text-[#0072BC]" />
                    <span>Licença disponibilizada pela empresa</span>
                  </span>
                )}
                {item.classification === 'SOFTWARE_GRATUITO' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Software gratuito</span>
                  </span>
                )}
                {item.classification === 'FORA_DO_ESCOPO' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
                    <Layers className="w-3.5 h-3.5 text-slate-500" />
                    <span>Fora do escopo</span>
                  </span>
                )}
                {item.classification === 'MICROSOFT' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
                    <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
                    <span>Microsoft (Ignorado na auditoria)</span>
                  </span>
                )}

                <span className="text-xs text-slate-600 font-medium px-2 py-0.5 bg-white border border-slate-200 rounded">
                  Origem: <strong>{item.origin === 'MANUAL' ? 'Manual (Base de Conhecimento)' : 'Automática'}</strong>
                </span>
              </div>
            </div>

            {/* AI Research Button */}
            <button
              type="button"
              onClick={() => onAnalyzeWithAi(item)}
              disabled={isAiAnalyzing}
              className="px-3.5 py-2 text-xs font-semibold bg-[#0072BC]/10 hover:bg-[#0072BC]/15 text-[#0072BC] rounded border border-[#0072BC]/30 flex items-center gap-1.5 transition-colors shrink-0"
              title="Consultar IA para verificação aprofundada de termos de licenciamento"
            >
              <Sparkles className={`w-3.5 h-3.5 text-[#0072BC] ${isAiAnalyzing ? 'animate-spin' : ''}`} />
              <span>{isAiAnalyzing ? 'Pesquisando com IA...' : 'Pesquisar com Gemini IA'}</span>
            </button>
          </div>

          {/* Software Attributes Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-white border border-slate-200 rounded">
              <span className="text-[11px] text-slate-500 block mb-0.5 font-medium">Fabricante</span>
              <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 truncate" title={item.vendor}>
                <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {item.vendor}
              </span>
            </div>

            <div className="p-3 bg-white border border-slate-200 rounded">
              <span className="text-[11px] text-slate-500 block mb-0.5 font-medium">Tipo de Software</span>
              <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {item.softwareType || 'Outro'}
              </span>
            </div>

            <div className="p-3 bg-white border border-slate-200 rounded">
              <span className="text-[11px] text-slate-500 block mb-0.5 font-medium">Versões Detectadas</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {distinctVersions.length > 0 ? (
                  distinctVersions.map((v) => (
                    <span key={v} className="px-1.5 py-0.5 bg-slate-100 font-mono text-xs text-slate-700 rounded border border-slate-200">
                      {v}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">Não informada</span>
                )}
              </div>
            </div>

            <div className="p-3 bg-white border border-slate-200 rounded">
              <span className="text-[11px] text-slate-500 block mb-0.5 font-medium">Instalações OCS</span>
              <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {isGrouped ? (item as GroupedSoftwareItem).totalInstallations : 1} computador(es)
              </span>
            </div>
          </div>

          {/* Raw OCS Names list */}
          <div className="border border-slate-200 rounded p-4 bg-slate-50">
            <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider block mb-2">
              Nomes encontrados no OCS Inventory ({rawNames.length})
            </span>
            <ul className="space-y-1 font-mono text-xs text-slate-700 bg-white p-2.5 rounded border border-slate-200">
              {rawNames.map((rn, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  <span>{rn}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Detailed Reason & Observations */}
          <div className="space-y-3">
            <div className="border border-slate-200 rounded p-4 bg-white">
              <span className="text-xs font-semibold text-slate-800 block mb-1">Motivo da Classificação</span>
              <p className="text-xs text-slate-600 leading-relaxed">{item.reason}</p>
            </div>

            {item.observation && (
              <div className="border border-amber-200 bg-amber-50/50 rounded p-4">
                <span className="text-xs font-semibold text-amber-900 block mb-1 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Observações & Termos de Uso Corporativo</span>
                </span>
                <p className="text-xs text-amber-800 leading-relaxed">{item.observation}</p>
              </div>
            )}

            {item.sourceRef && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                <span>Referência oficial:</span>
                <a
                  href={item.sourceRef}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0072BC] hover:underline break-all"
                >
                  {item.sourceRef}
                </a>
              </div>
            )}
          </div>

          {/* Form to Update Classification Permanently */}
          <div className="border border-slate-200 bg-slate-50/80 rounded p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Save className="w-4 h-4 text-[#0072BC]" />
              <div>
                <h4 className="text-xs font-semibold text-slate-900">Salvar Classificação Permanente na Base</h4>
                <p className="text-[11px] text-slate-500">
                  Esta decisão manual será gravada na base de conhecimento e reutilizada em futuras análises.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Classificação Manual *</label>
                <select
                  value={selectedClassification}
                  onChange={(e) => setSelectedClassification(e.target.value as ExactClassification)}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded font-medium focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                >
                  <option value="VERIFICAR_LICENCA">Verificar licença</option>
                  <option value="LICENCA_EMPRESA">Licença disponibilizada pela empresa</option>
                  <option value="SOFTWARE_GRATUITO">Software gratuito</option>
                  <option value="FORA_DO_ESCOPO">Fora do escopo (Componente / Driver)</option>
                  <option value="MICROSOFT">Microsoft (Ignorado)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Responsável / Usuário</label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Ex: Gestor TI, Auditor SAM"
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nota / Chamado / Contrato
                </label>
                <input
                  type="text"
                  value={licenseNotes}
                  onChange={(e) => setLicenseNotes(e.target.value)}
                  placeholder="Ex: Licença corporativa 50 seats, NF #8921"
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                />
              </div>
            </div>
          </div>

          {/* History of Changes */}
          {history.length > 0 && (
            <div className="border border-slate-200 rounded p-4 bg-slate-50">
              <div className="flex items-center gap-2 mb-3">
                <History className="w-3.5 h-3.5 text-slate-600" />
                <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                  Histórico de Alterações Salvas ({history.length})
                </h4>
              </div>

              <div className="space-y-2">
                {history.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-2.5 bg-white rounded border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800">{entry.user || 'Administrador'}</span>
                        <span className="text-[11px] text-slate-400">({entry.date})</span>
                        {entry.fromClassification && (
                          <span className="text-[11px] text-slate-500">
                            de <span className="font-medium">{entry.fromClassification}</span> para{' '}
                            <span className="font-semibold text-[#0072BC]">{entry.toClassification}</span>
                          </span>
                        )}
                      </div>
                      {entry.notes && <p className="text-[11px] text-slate-600 mt-0.5">Nota: {entry.notes}</p>}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0">{entry.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded shadow-2xs transition-colors flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Salvar Classificação Permanente</span>
          </button>
        </div>
      </div>
    </div>
  );
};
