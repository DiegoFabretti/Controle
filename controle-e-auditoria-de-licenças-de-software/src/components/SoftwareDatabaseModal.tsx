import React, { useState, useRef } from 'react';
import {
  Database,
  Plus,
  Trash2,
  Edit2,
  X,
  Search,
  Download,
  Upload,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  ShieldCheck,
  Building2,
  Save,
  UserCheck,
  History,
  Info,
  Clock,
  Building,
  Layers,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  FileText,
  Sliders,
  Check,
  HelpCircle,
  Tag,
  Briefcase,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  ShieldAlert,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  ExactClassification,
  ClassificationOrigin,
  SoftwareDatabaseEntry,
  ClassificationHistoryEntry,
  CorporateRule,
  SoftwareType,
  ConfidenceLevel,
} from '../types';

interface SoftwareDatabaseModalProps {
  isOpen?: boolean;
  embedded?: boolean;
  onClose?: () => void;
  entries: SoftwareDatabaseEntry[];
  corporateRules: CorporateRule[];
  onSaveEntry: (entry: Partial<SoftwareDatabaseEntry>) => Promise<void>;
  onDeleteEntry: (id: string) => Promise<void>;
  onResetDefault: () => Promise<void>;
  onImportEntries: (
    entries: any[],
    strategy: 'IGNORE' | 'UPDATE' | 'KEEP',
    user?: string
  ) => Promise<{ added: number; updated: number; ignored: number }>;
  onSaveCorporateRule: (rule: Partial<CorporateRule>) => Promise<void>;
  onDeleteCorporateRule: (id: string) => Promise<void>;
}

export const SoftwareDatabaseModal: React.FC<SoftwareDatabaseModalProps> = ({
  isOpen = true,
  embedded = false,
  onClose = () => {},
  entries,
  corporateRules,
  onSaveEntry,
  onDeleteEntry,
  onResetDefault,
  onImportEntries,
  onSaveCorporateRule,
  onDeleteCorporateRule,
}) => {
  const [activeTab, setActiveTab] = useState<'softwares' | 'rules' | 'import_export'>('softwares');

  // Search & Filters for Softwares
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClassification, setFilterClassification] = useState<string>('ALL');
  const [filterOrigin, setFilterOrigin] = useState<string>('ALL');
  const [filterSoftwareType, setFilterSoftwareType] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ACTIVE');

  // Software Editor State
  const [editingEntry, setEditingEntry] = useState<SoftwareDatabaseEntry | null>(null);
  const [isSoftwareFormOpen, setIsSoftwareFormOpen] = useState(false);
  const [expandedHistoryEntry, setExpandedHistoryEntry] = useState<SoftwareDatabaseEntry | null>(null);

  // Software Form Data
  const [formData, setFormData] = useState<{
    normalizedName: string;
    rawNamePattern: string;
    aliasesText: string;
    vendor: string;
    category: string;
    softwareType: SoftwareType;
    classification: ExactClassification;
    confidence: ConfidenceLevel;
    reason: string;
    source: string;
    status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
    notes: string;
    user: string;
  }>({
    normalizedName: '',
    rawNamePattern: '',
    aliasesText: '',
    vendor: '',
    category: 'Software Geral',
    softwareType: 'Aplicativo',
    classification: 'VERIFICAR_LICENCA',
    confidence: 'ALTA',
    reason: '',
    source: 'Administração SAM',
    status: 'ACTIVE',
    notes: '',
    user: 'Responsável TI',
  });

  // Corporate Rules State
  const [editingRule, setEditingRule] = useState<CorporateRule | null>(null);
  const [isRuleFormOpen, setIsRuleFormOpen] = useState(false);
  const [ruleFormData, setRuleFormData] = useState<Partial<CorporateRule>>({
    vendorPattern: '',
    classification: 'LICENCA_EMPRESA',
    softwareType: 'Aplicativo',
    reason: '',
    source: 'Contrato Corporativo',
    isActive: true,
    user: 'Diretoria de TI',
  });

  // Import Options State
  const [importStrategy, setImportStrategy] = useState<'UPDATE' | 'IGNORE' | 'KEEP'>('UPDATE');
  const [importUser, setImportUser] = useState('Importação SAM');
  const [isImporting, setIsImporting] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen && !embedded) return null;

  // Filtered Softwares
  const filteredEntries = entries.filter((e) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      e.normalizedName.toLowerCase().includes(term) ||
      (e.vendor && e.vendor.toLowerCase().includes(term)) ||
      (e.category && e.category.toLowerCase().includes(term)) ||
      (e.rawNamePattern && e.rawNamePattern.toLowerCase().includes(term)) ||
      (e.reason && e.reason.toLowerCase().includes(term)) ||
      (e.aliases && e.aliases.some((a) => a.toLowerCase().includes(term))) ||
      (e.notes && e.notes.toLowerCase().includes(term));

    const matchesClass = filterClassification === 'ALL' || e.classification === filterClassification;
    const matchesOrigin = filterOrigin === 'ALL' || e.origin === filterOrigin;
    const matchesType = filterSoftwareType === 'ALL' || e.softwareType === filterSoftwareType;
    const matchesStatus = filterStatus === 'ALL' || (e.status || 'ACTIVE') === filterStatus;

    return matchesSearch && matchesClass && matchesOrigin && matchesType && matchesStatus;
  });

  // Software Form Handlers
  const handleStartCreateSoftware = () => {
    setEditingEntry(null);
    setFormData({
      normalizedName: '',
      rawNamePattern: '',
      aliasesText: '',
      vendor: '',
      category: 'Software Geral',
      softwareType: 'Aplicativo',
      classification: 'VERIFICAR_LICENCA',
      confidence: 'ALTA',
      reason: 'Classificação inicial registrada no catálogo SAM.',
      source: 'Administração SAM',
      status: 'ACTIVE',
      notes: '',
      user: 'Responsável TI',
    });
    setIsSoftwareFormOpen(true);
  };

  const handleStartEditSoftware = (entry: SoftwareDatabaseEntry) => {
    setEditingEntry(entry);
    setFormData({
      normalizedName: entry.normalizedName,
      rawNamePattern: entry.rawNamePattern || entry.normalizedName,
      aliasesText: (entry.aliases || []).join(', '),
      vendor: entry.vendor || '',
      category: entry.category || 'Software Geral',
      softwareType: entry.softwareType || 'Aplicativo',
      classification: entry.classification,
      confidence: entry.confidence || 'ALTA',
      reason: entry.reason || '',
      source: entry.source || 'Administração SAM',
      status: entry.status || 'ACTIVE',
      notes: entry.notes || '',
      user: entry.user || 'Responsável TI',
    });
    setIsSoftwareFormOpen(true);
  };

  const handleSaveSoftwareSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.normalizedName.trim()) {
      alert('Por favor, informe o nome normalizado do software.');
      return;
    }

    const aliases = formData.aliasesText
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    await onSaveEntry({
      id: editingEntry?.id,
      normalizedName: formData.normalizedName.trim(),
      rawNamePattern: formData.rawNamePattern.trim() || formData.normalizedName.trim(),
      aliases: Array.from(new Set([formData.normalizedName.trim(), ...aliases])),
      vendor: formData.vendor.trim() || 'Desconhecido',
      category: formData.category.trim() || 'Software Geral',
      softwareType: formData.softwareType,
      classification: formData.classification,
      confidence: formData.confidence,
      reason: formData.reason.trim(),
      source: formData.source.trim(),
      status: formData.status,
      notes: formData.notes.trim(),
      user: formData.user.trim() || 'Responsável TI',
      origin: 'MANUAL',
    });

    setIsSoftwareFormOpen(false);
    setEditingEntry(null);
  };

  // Rule Form Handlers
  const handleStartCreateRule = () => {
    setEditingRule(null);
    setRuleFormData({
      vendorPattern: '',
      classification: 'LICENCA_EMPRESA',
      softwareType: 'Aplicativo',
      reason: 'Contrato corporativo empresarial vigente.',
      source: 'Contrato Corporativo',
      isActive: true,
      user: 'Diretoria de TI',
    });
    setIsRuleFormOpen(true);
  };

  const handleStartEditRule = (rule: CorporateRule) => {
    setEditingRule(rule);
    setRuleFormData({ ...rule });
    setIsRuleFormOpen(true);
  };

  const handleSaveRuleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleFormData.vendorPattern?.trim()) {
      alert('Por favor, informe o nome ou padrão do fabricante.');
      return;
    }

    await onSaveCorporateRule({
      ...ruleFormData,
      id: editingRule?.id,
      vendorPattern: ruleFormData.vendorPattern.trim(),
    });

    setIsRuleFormOpen(false);
    setEditingRule(null);
  };

  // Export handlers
  const handleExportFullXlsx = () => {
    const dataToExport = entries.map((e) => ({
      software_normalizado: e.normalizedName,
      fabricante: e.vendor,
      tipo_software: e.softwareType || 'Aplicativo',
      classificacao_sugerida: e.classification,
      confianca: e.confidence || 'ALTA',
      motivo_regra: e.reason || '',
      fonte_informacao: e.source || '',
      aliases: (e.aliases || []).join(', '),
      padrao_bruto: e.rawNamePattern || '',
      origem: e.origin,
      status: e.status || 'ACTIVE',
      responsavel: e.user || '',
      atualizado_em: e.updatedAt,
      observacoes: e.notes || '',
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Base_Conhecimento');
    XLSX.writeFile(wb, `base_conhecimento_sam_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleExportFullJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      entries,
      corporateRules,
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute('href', dataStr);
    dlAnchor.setAttribute('download', `base_conhecimento_sam_full_${new Date().toISOString().split('T')[0]}.json`);
    dlAnchor.click();
  };

  const handleDownloadTemplate = (format: 'xlsx' | 'csv') => {
    const templateData = [
      {
        software_normalizado: 'AutoCAD 2026',
        fabricante: 'Autodesk',
        tipo_software: 'Aplicativo',
        classificacao_sugerida: 'VERIFICAR_LICENCA',
        confianca: 'ALTA',
        motivo_regra: 'Software de engenharia que requer licença nominal paga por usuário',
        fonte_informacao: 'Site Oficial Autodesk',
        aliases: 'AutoCAD, Autodesk AutoCAD, ACAD',
      },
      {
        software_normalizado: '7-Zip',
        fabricante: 'Igor Pavlov',
        tipo_software: 'Aplicativo',
        classificacao_sugerida: 'SOFTWARE_GRATUITO',
        confianca: 'ALTA',
        motivo_regra: 'Software open source sob licença GNU LGPL livre para uso comercial',
        fonte_informacao: '7-zip.org',
        aliases: '7-Zip 24, 7z File Manager',
      },
      {
        software_normalizado: 'Microsoft 365 Apps',
        fabricante: 'Microsoft',
        tipo_software: 'Aplicativo',
        classificacao_sugerida: 'LICENCA_EMPRESA',
        confianca: 'ALTA',
        motivo_regra: 'Contrato corporativo Microsoft Enterprise Agreement vigente',
        fonte_informacao: 'Contrato EA Microsoft',
        aliases: 'Office 365, Microsoft Office ProPlus',
      },
      {
        software_normalizado: 'Autodesk Desktop App Service',
        fabricante: 'Autodesk',
        tipo_software: 'Serviço',
        classificacao_sugerida: 'FORA_DO_ESCOPO',
        confianca: 'ALTA',
        motivo_regra: 'Serviço auxiliar de licenciamento e atualizações de produtos',
        fonte_informacao: 'Documentação Autodesk',
        aliases: 'Autodesk Access, Autodesk Genuine Service',
      },
    ];

    if (format === 'xlsx') {
      const ws = XLSX.utils.json_to_sheet(templateData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Modelo_Importacao');
      XLSX.writeFile(wb, 'modelo_importacao_base_conhecimento.xlsx');
    } else {
      const ws = XLSX.utils.json_to_sheet(templateData);
      const csv = XLSX.utils.sheet_to_csv(ws);
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const dlAnchor = document.createElement('a');
      dlAnchor.setAttribute('href', url);
      dlAnchor.setAttribute('download', 'modelo_importacao_base_conhecimento.csv');
      dlAnchor.click();
    }
  };

  // Import file processing
  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportFeedback(null);

    try {
      const reader = new FileReader();
      const fileName = file.name.toLowerCase();

      if (fileName.endsWith('.json')) {
        reader.onload = async (event) => {
          try {
            const parsed = JSON.parse(event.target?.result as string);
            const items = Array.isArray(parsed) ? parsed : parsed.entries || [];
            const result = await onImportEntries(items, importStrategy, importUser);
            setImportFeedback(
              `Importação JSON concluída: ${result.added} adicionados, ${result.updated} atualizados, ${result.ignored} ignorados.`
            );
          } catch (err: any) {
            setImportFeedback(`Erro no arquivo JSON: ${err.message}`);
          } finally {
            setIsImporting(false);
          }
        };
        reader.readAsText(file);
      } else {
        reader.onload = async (event) => {
          try {
            const data = new Uint8Array(event.target?.result as ArrayBuffer);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const rows: any[] = XLSX.utils.sheet_to_json(worksheet);

            if (rows.length === 0) {
              setImportFeedback('Nenhum dado encontrado na planilha.');
              setIsImporting(false);
              return;
            }

            const result = await onImportEntries(rows, importStrategy, importUser);
            setImportFeedback(
              `Importação concluída com sucesso! ${result.added} novos softwares cadastrados, ${result.updated} atualizados e ${result.ignored} duplicados ignorados.`
            );
          } catch (err: any) {
            setImportFeedback(`Erro ao processar planilha: ${err.message}`);
          } finally {
            setIsImporting(false);
          }
        };
        reader.readAsArrayBuffer(file);
      }
    } catch (err: any) {
      setImportFeedback(`Falha ao abrir arquivo: ${err.message}`);
      setIsImporting(false);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const renderClassificationBadge = (classification: ExactClassification) => {
    switch (classification) {
      case 'VERIFICAR_LICENCA':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300">
            <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
            <span>Verificar licença</span>
          </span>
        );
      case 'LICENCA_EMPRESA':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-blue-50 text-blue-900 border border-blue-300">
            <Building2 className="w-3 h-3 text-blue-600 shrink-0" />
            <span>Licença empresa</span>
          </span>
        );
      case 'SOFTWARE_GRATUITO':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-emerald-50 text-emerald-900 border border-emerald-300">
            <CheckCircle className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>Software gratuito</span>
          </span>
        );
      case 'FORA_DO_ESCOPO':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-purple-50 text-purple-900 border border-purple-300">
            <Layers className="w-3 h-3 text-purple-600 shrink-0" />
            <span>Fora do escopo</span>
          </span>
        );
      case 'MICROSOFT':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
            <ShieldCheck className="w-3 h-3 text-slate-600 shrink-0" />
            <span>Microsoft</span>
          </span>
        );
    }
  };

  const renderSoftwareTypeBadge = (type?: SoftwareType) => {
    const st = type || 'Aplicativo';
    let colorClass = 'bg-slate-100 text-slate-700 border-slate-200';
    if (st === 'Aplicativo') colorClass = 'bg-sky-50 text-sky-800 border-sky-200';
    else if (st === 'Componente' || st === 'Runtime') colorClass = 'bg-cyan-50 text-cyan-800 border-cyan-200';
    else if (st === 'Driver') colorClass = 'bg-teal-50 text-teal-800 border-teal-200';
    else if (st === 'Atualizador') colorClass = 'bg-amber-50 text-amber-800 border-amber-200';
    else if (st === 'Serviço') colorClass = 'bg-indigo-50 text-indigo-800 border-indigo-200';
    else if (st === 'Biblioteca') colorClass = 'bg-orange-50 text-orange-800 border-orange-200';

    return (
      <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold border ${colorClass}`}>
        {st}
      </span>
    );
  };

  return (
    <div id="software-database-modal-overlay" className={embedded ? "flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" : "fixed inset-0 z-50 bg-[#0b1f33]/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-hidden"}>
      <div id="software-database-modal-dialog" className={embedded ? "bg-white rounded-lg shadow-xl border border-slate-200 w-full min-h-[calc(100vh-11rem)] flex flex-col overflow-hidden animate-in fade-in duration-150" : "bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden animate-in fade-in duration-150"}>
        {/* Header */}
        <div className="px-6 py-4 bg-[#0b1f33] text-white flex items-center justify-between border-b border-slate-700/60 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded bg-[#0072BC] flex items-center justify-center text-white">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="font-semibold text-base text-white">Base de Conhecimento de Softwares</h2>
                <span className="text-[11px] bg-[#0072BC]/40 text-blue-100 font-medium px-2 py-0.5 rounded border border-blue-400/30">
                  {entries.length} softwares cadastrados
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Base corporativa persistente de softwares, aliases e regras de licenciamento
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors"
              title="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 bg-slate-100 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex space-x-1">
            <button
              onClick={() => setActiveTab('softwares')}
              className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
                activeTab === 'softwares'
                  ? 'border-[#0072BC] text-[#0072BC] bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Catálogo de Softwares ({entries.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('rules')}
              className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
                activeTab === 'rules'
                  ? 'border-[#0072BC] text-[#0072BC] bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Regras por Fabricante ({corporateRules.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('import_export')}
              className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
                activeTab === 'import_export'
                  ? 'border-[#0072BC] text-[#0072BC] bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importar & Exportar</span>
            </button>
          </div>

          <div className="hidden sm:flex items-center space-x-2 py-1.5">
            <button
              onClick={handleExportFullXlsx}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium rounded border border-slate-300 flex items-center space-x-1.5 transition-colors shadow-2xs"
              title="Exportar base completa para Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#0072BC]" />
              <span>Exportar Excel</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Catálogo de Softwares */}
        {activeTab === 'softwares' && (
          <div className="flex-1 flex flex-col min-h-0 bg-[#f8fafc]">
            {/* Filter Bar */}
            <div className="p-4 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
                {/* Search */}
                <div className="relative flex-1 min-w-[200px] max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Pesquisar por software, fabricante, alias ou motivo..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:bg-white transition-all"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Classification Filter */}
                <select
                  value={filterClassification}
                  onChange={(e) => setFilterClassification(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC]"
                >
                  <option value="ALL">Todas as Classificações</option>
                  <option value="VERIFICAR_LICENCA">Verificar licença</option>
                  <option value="LICENCA_EMPRESA">Licença empresa</option>
                  <option value="SOFTWARE_GRATUITO">Software gratuito</option>
                  <option value="FORA_DO_ESCOPO">Fora do escopo</option>
                  <option value="MICROSOFT">Microsoft</option>
                </select>

                {/* Software Type Filter */}
                <select
                  value={filterSoftwareType}
                  onChange={(e) => setFilterSoftwareType(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC]"
                >
                  <option value="ALL">Todos os Tipos</option>
                  <option value="Aplicativo">Aplicativo</option>
                  <option value="Componente">Componente</option>
                  <option value="Driver">Driver</option>
                  <option value="Runtime">Runtime</option>
                  <option value="Atualizador">Atualizador</option>
                  <option value="Serviço">Serviço</option>
                  <option value="Biblioteca">Biblioteca</option>
                  <option value="Plugin">Plugin</option>
                </select>

                {/* Origin Filter */}
                <select
                  value={filterOrigin}
                  onChange={(e) => setFilterOrigin(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC]"
                >
                  <option value="ALL">Todas as Origens</option>
                  <option value="MANUAL">Manual</option>
                  <option value="BASE_INICIAL">Base Inicial</option>
                  <option value="REGRA_EMPRESA">Regra Empresa</option>
                  <option value="IMPORTACAO">Importação</option>
                </select>
              </div>

              {/* Add Software Button */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleStartCreateSoftware}
                  className="px-3 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded shadow-2xs flex items-center space-x-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Cadastrar Software</span>
                </button>
              </div>
            </div>

            {/* Table Area */}
            <div className="flex-1 overflow-auto p-4">
              {filteredEntries.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-white rounded-lg border border-slate-200 border-dashed">
                  <Database className="w-10 h-10 text-slate-300 mb-2" />
                  <h3 className="text-sm font-semibold text-slate-700">Nenhum software localizado</h3>
                  <p className="text-xs text-slate-500 max-w-sm mt-1">
                    {searchTerm || filterClassification !== 'ALL' || filterSoftwareType !== 'ALL'
                      ? 'Nenhum software corresponde aos filtros aplicados.'
                      : 'A Base de Conhecimento ainda está vazia. Você pode cadastrar softwares manualmente ou importar uma planilha na aba "Importar & Exportar".'}
                  </p>
                  <button
                    onClick={handleStartCreateSoftware}
                    className="mt-3 px-3 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded transition-colors flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Cadastrar Primeiro Software</span>
                  </button>
                </div>
              ) : (
                <div className="bg-white rounded-lg border border-slate-200 shadow-2xs overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 text-[11px] font-semibold uppercase tracking-wider border-b border-slate-200">
                        <th className="py-2.5 px-3">Software Normalizado & Fabricante</th>
                        <th className="py-2.5 px-3">Tipo</th>
                        <th className="py-2.5 px-3">Classificação</th>
                        <th className="py-2.5 px-3">Motivo / Regra SAM</th>
                        <th className="py-2.5 px-3">Origem & Atualização</th>
                        <th className="py-2.5 px-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredEntries.map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-900">{entry.normalizedName}</div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <span>{entry.vendor || 'Desconhecido'}</span>
                              {entry.aliases && entry.aliases.length > 1 && (
                                <span
                                  className="text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200 cursor-help"
                                  title={`Aliases: ${entry.aliases.join(', ')}`}
                                >
                                  +{entry.aliases.length - 1} alias
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-3">{renderSoftwareTypeBadge(entry.softwareType)}</td>

                          <td className="py-3 px-3">{renderClassificationBadge(entry.classification)}</td>

                          <td className="py-3 px-3 max-w-xs">
                            <p className="text-slate-700 line-clamp-2 text-[11px]">
                              {entry.reason || entry.notes || 'Sem justificativa cadastrada.'}
                            </p>
                            {entry.source && (
                              <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                                Fonte: {entry.source}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1">
                              {entry.origin === 'MANUAL' ? (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                                  <UserCheck className="w-2.5 h-2.5" />
                                  Manual
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                  {entry.origin}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                              <span>{entry.updatedAt || entry.createdAt}</span>
                              {entry.user && <span>• {entry.user}</span>}
                            </div>
                          </td>

                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end space-x-1">
                              {entry.history && entry.history.length > 0 && (
                                <button
                                  onClick={() => setExpandedHistoryEntry(entry)}
                                  className="p-1.5 text-slate-500 hover:text-[#0072BC] hover:bg-blue-50 rounded transition-colors"
                                  title={`Ver histórico (${entry.history.length} alterações)`}
                                >
                                  <History className="w-4 h-4" />
                                </button>
                              )}

                              <button
                                onClick={() => handleStartEditSoftware(entry)}
                                className="p-1.5 text-slate-500 hover:text-[#0072BC] hover:bg-blue-50 rounded transition-colors"
                                title="Editar dados cadastrais"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              <button
                                id={`btn-delete-software-entry-${entry.id}`}
                                onClick={async () => {
                                  if (window.confirm('Tem certeza que deseja excluir este software da Base de Conhecimento?')) {
                                    await onDeleteEntry(entry.id);
                                  }
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                title="Excluir software"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Regras Corporativas por Fabricante */}
        {activeTab === 'rules' && (
          <div className="flex-1 flex flex-col min-h-0 bg-[#f8fafc]">
            <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Políticas & Regras por Fabricante</h3>
                <p className="text-xs text-slate-500">
                  Regras que se aplicam a todos os softwares de um fabricante (ex: Contrato Microsoft EA, Adobe Enterprise).
                </p>
              </div>

              <button
                onClick={handleStartCreateRule}
                className="px-3 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded shadow-2xs flex items-center space-x-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova Regra</span>
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {corporateRules.map((rule) => (
                  <div
                    key={rule.id}
                    className={`bg-white rounded-lg border p-4 shadow-2xs transition-all ${
                      rule.isActive ? 'border-slate-200' : 'border-slate-200 opacity-60 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 rounded bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-bold text-xs">
                          {rule.vendorPattern.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm text-slate-900">{rule.vendorPattern}</h4>
                          <span className="text-[10px] text-slate-500">Regra de Fabricante</span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={async () => {
                            await onSaveCorporateRule({
                              ...rule,
                              isActive: !rule.isActive,
                            });
                          }}
                          className="p-1 text-slate-500 hover:text-slate-800 transition-colors"
                          title={rule.isActive ? 'Desativar regra' : 'Ativar regra'}
                        >
                          {rule.isActive ? (
                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              Ativa
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              Inativa
                            </span>
                          )}
                        </button>

                        <button
                          onClick={() => handleStartEditRule(rule)}
                          className="p-1.5 text-slate-500 hover:text-[#0072BC] hover:bg-blue-50 rounded transition-colors"
                          title="Editar regra"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={async () => {
                            if (confirm(`Excluir regra corporativa para "${rule.vendorPattern}"?`)) {
                              await onDeleteCorporateRule(rule.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                          title="Excluir regra"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Classificação Padrão:</span>
                        {renderClassificationBadge(rule.classification)}
                      </div>

                      <div className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
                        <span className="font-semibold text-slate-800 block mb-0.5">Motivo / Cobertura:</span>
                        <p className="text-[11px] leading-relaxed">{rule.reason || 'Sem descrição cadastrada.'}</p>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                        <span>Fonte: {rule.source || 'Política SAM'}</span>
                        <span>Atualizado: {rule.updatedAt}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Importar & Exportar */}
        {activeTab === 'import_export' && (
          <div className="flex-1 overflow-auto p-6 bg-[#f8fafc]">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Import Card */}
              <div className="bg-white rounded-lg border border-slate-200 shadow-2xs p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-9 h-9 rounded bg-blue-50 text-[#0072BC] flex items-center justify-center border border-blue-200">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Importação em Lote da Base de Conhecimento</h3>
                    <p className="text-xs text-slate-500">
                      Carregue arquivos nos formatos <strong>.xlsx</strong>, <strong>.xls</strong>, <strong>.csv</strong> ou <strong>.json</strong>.
                    </p>
                  </div>
                </div>

                {/* Duplicate Resolution Strategy */}
                <div className="bg-slate-50 rounded-lg border border-slate-200 p-4 mb-5">
                  <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider mb-2">
                    Estratégia para Softwares Já Cadastrados (Duplicados)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label
                      className={`flex items-start p-3 rounded border cursor-pointer transition-all ${
                        importStrategy === 'UPDATE'
                          ? 'bg-blue-50/70 border-[#0072BC] text-slate-900 shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="importStrategy"
                        value="UPDATE"
                        checked={importStrategy === 'UPDATE'}
                        onChange={() => setImportStrategy('UPDATE')}
                        className="mt-0.5 text-[#0072BC] focus:ring-[#0072BC] mr-2"
                      />
                      <div>
                        <span className="text-xs font-semibold block">Atualizar Existentes</span>
                        <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">
                          Sobrescreve a classificação e adiciona registro no histórico.
                        </span>
                      </div>
                    </label>

                    <label
                      className={`flex items-start p-3 rounded border cursor-pointer transition-all ${
                        importStrategy === 'IGNORE'
                          ? 'bg-blue-50/70 border-[#0072BC] text-slate-900 shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="importStrategy"
                        value="IGNORE"
                        checked={importStrategy === 'IGNORE'}
                        onChange={() => setImportStrategy('IGNORE')}
                        className="mt-0.5 text-[#0072BC] focus:ring-[#0072BC] mr-2"
                      />
                      <div>
                        <span className="text-xs font-semibold block">Ignorar Duplicados</span>
                        <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">
                          Preserva as regras já existentes e cadastra apenas novos softwares.
                        </span>
                      </div>
                    </label>

                    <label
                      className={`flex items-start p-3 rounded border cursor-pointer transition-all ${
                        importStrategy === 'KEEP'
                          ? 'bg-blue-50/70 border-[#0072BC] text-slate-900 shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="importStrategy"
                        value="KEEP"
                        checked={importStrategy === 'KEEP'}
                        onChange={() => setImportStrategy('KEEP')}
                        className="mt-0.5 text-[#0072BC] focus:ring-[#0072BC] mr-2"
                      />
                      <div>
                        <span className="text-xs font-semibold block">Manter Decisão Atual</span>
                        <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">
                          Não altera os itens que possuem decisão manual anterior.
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Upload Action Area */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border border-dashed border-slate-300 rounded-lg bg-slate-50/50 hover:bg-slate-50 transition-colors">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-slate-800 block">Selecione o arquivo de importação:</span>
                    <p className="text-[11px] text-slate-500">Colunas: software_normalizado, fabricante, tipo_software, classificacao_sugerida, motivo_regra, aliases</p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv,.json"
                      onChange={handleFileImport}
                      className="hidden"
                      id="file-upload-kb"
                    />
                    <label
                      htmlFor="file-upload-kb"
                      className={`px-3.5 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded shadow-2xs cursor-pointer transition-colors flex items-center space-x-1.5 ${
                        isImporting ? 'opacity-50 pointer-events-none' : ''
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isImporting ? 'Processando...' : 'Carregar Arquivo'}</span>
                    </label>
                  </div>
                </div>

                {/* Import Feedback */}
                {importFeedback && (
                  <div className="mt-4 p-3 rounded bg-blue-50 border border-blue-200 text-slate-800 text-xs flex items-center space-x-2 animate-in fade-in">
                    <CheckCircle className="w-4 h-4 text-[#0072BC] shrink-0" />
                    <span>{importFeedback}</span>
                  </div>
                )}

                {/* Template Downloads */}
                <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 font-medium">Modelos de planilha para preenchimento:</span>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleDownloadTemplate('xlsx')}
                      className="px-3 py-1.5 text-xs bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded font-medium flex items-center space-x-1 shadow-2xs transition-colors"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#0072BC]" />
                      <span>Baixar Modelo Excel (.xlsx)</span>
                    </button>
                    <button
                      onClick={() => handleDownloadTemplate('csv')}
                      className="px-3 py-1.5 text-xs bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded font-medium flex items-center space-x-1 shadow-2xs transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-600" />
                      <span>Baixar Modelo CSV</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Export Full Knowledge Base Card */}
              <div className="bg-white rounded-lg border border-slate-200 shadow-2xs p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Backup & Exportação Completa</h3>
                  <p className="text-xs text-slate-500">
                    Exporte todos os softwares cadastrados, regras por fabricante e metadados para auditoria ou compartilhamento.
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleExportFullXlsx}
                    className="px-3.5 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded shadow-2xs flex items-center space-x-1.5 transition-colors"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Exportar (.xlsx)</span>
                  </button>
                  <button
                    onClick={handleExportFullJson}
                    className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded border border-slate-300 flex items-center space-x-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exportar JSON</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Create/Edit Software Form */}
        {isSoftwareFormOpen && (
          <div className="fixed inset-0 z-60 bg-[#0b1f33]/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in duration-150">
              <div className="px-6 py-4 bg-[#0b1f33] text-white flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Database className="w-4 h-4 text-blue-300" />
                  <h3 className="font-semibold text-base text-white">
                    {editingEntry ? 'Editar Software na Base de Conhecimento' : 'Novo Software no Catálogo'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsSoftwareFormOpen(false)}
                  className="text-slate-300 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveSoftwareSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Software Normalizado <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.normalizedName}
                      onChange={(e) => setFormData({ ...formData, normalizedName: e.target.value })}
                      placeholder="Ex: AutoCAD 2026, 7-Zip, Visual Studio"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Fabricante</label>
                    <input
                      type="text"
                      value={formData.vendor}
                      onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                      placeholder="Ex: Autodesk, Adobe, Igor Pavlov"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Aliases / Nomes Alternativos (separados por vírgula)
                  </label>
                  <input
                    type="text"
                    value={formData.aliasesText}
                    onChange={(e) => setFormData({ ...formData, aliasesText: e.target.value })}
                    placeholder="Ex: AutoCAD, ACAD, Autodesk AutoCAD 2026"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    Usado para reconhecer variações do mesmo software encontradas no inventário OCS.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Tipo de Software</label>
                    <select
                      value={formData.softwareType}
                      onChange={(e) => setFormData({ ...formData, softwareType: e.target.value as SoftwareType })}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none"
                    >
                      <option value="Aplicativo">Aplicativo</option>
                      <option value="Componente">Componente</option>
                      <option value="Driver">Driver</option>
                      <option value="Runtime">Runtime</option>
                      <option value="Atualizador">Atualizador</option>
                      <option value="Serviço">Serviço</option>
                      <option value="Biblioteca">Biblioteca</option>
                      <option value="Plugin">Plugin</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Classificação Corporativa <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.classification}
                      onChange={(e) =>
                        setFormData({ ...formData, classification: e.target.value as ExactClassification })
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none font-semibold text-slate-800"
                    >
                      <option value="VERIFICAR_LICENCA">Verificar licença</option>
                      <option value="LICENCA_EMPRESA">Licença disponibilizada pela empresa</option>
                      <option value="SOFTWARE_GRATUITO">Software gratuito</option>
                      <option value="FORA_DO_ESCOPO">Fora do escopo (Componente / Driver / Patch)</option>
                      <option value="MICROSOFT">Microsoft (Contrato Corporativo)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Nível de Confiança</label>
                    <select
                      value={formData.confidence}
                      onChange={(e) => setFormData({ ...formData, confidence: e.target.value as ConfidenceLevel })}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none"
                    >
                      <option value="ALTA">Alta</option>
                      <option value="MEDIA">Média</option>
                      <option value="BAIXA">Baixa</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Fonte da Informação</label>
                    <input
                      type="text"
                      value={formData.source}
                      onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                      placeholder="Ex: Contrato EA, Site Oficial, Decisão TI"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Motivo / Regra da Classificação</label>
                  <textarea
                    rows={2}
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    placeholder="Explicação objetiva da regra de licenciamento adotada pela empresa..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Responsável pelo Cadastro</label>
                  <input
                    type="text"
                    value={formData.user}
                    onChange={(e) => setFormData({ ...formData, user: e.target.value })}
                    placeholder="Seu nome ou cargo"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end space-x-2 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsSoftwareFormOpen(false)}
                    className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0072BC] hover:bg-[#005a96] rounded shadow-2xs transition-colors flex items-center space-x-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Salvar Software</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Create/Edit Corporate Rule Form */}
        {isRuleFormOpen && (
          <div className="fixed inset-0 z-60 bg-[#0b1f33]/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in duration-150">
              <div className="px-6 py-4 bg-[#0b1f33] text-white flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Briefcase className="w-4 h-4 text-blue-300" />
                  <h3 className="font-semibold text-base text-white">
                    {editingRule ? 'Editar Regra por Fabricante' : 'Nova Regra por Fabricante'}
                  </h3>
                </div>
                <button onClick={() => setIsRuleFormOpen(false)} className="text-slate-300 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveRuleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Nome ou Padrão do Fabricante <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={ruleFormData.vendorPattern}
                    onChange={(e) => setRuleFormData({ ...ruleFormData, vendorPattern: e.target.value })}
                    placeholder="Ex: Microsoft, Autodesk, Adobe, VMware, Oracle"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    Todos os softwares cujo fabricante contiver este termo seguirão esta regra corporativa.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Classificação Automática</label>
                    <select
                      value={ruleFormData.classification}
                      onChange={(e) =>
                        setRuleFormData({ ...ruleFormData, classification: e.target.value as ExactClassification })
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none font-semibold text-slate-800"
                    >
                      <option value="LICENCA_EMPRESA">Licença empresa</option>
                      <option value="VERIFICAR_LICENCA">Verificar licença</option>
                      <option value="SOFTWARE_GRATUITO">Software gratuito</option>
                      <option value="FORA_DO_ESCOPO">Fora do escopo</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Fonte / Contrato</label>
                    <input
                      type="text"
                      value={ruleFormData.source}
                      onChange={(e) => setRuleFormData({ ...ruleFormData, source: e.target.value })}
                      placeholder="Ex: Contrato EA #123456"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Motivo / Descrição da Política</label>
                  <textarea
                    rows={3}
                    value={ruleFormData.reason}
                    onChange={(e) => setRuleFormData({ ...ruleFormData, reason: e.target.value })}
                    placeholder="Ex: Contrato corporativo empresarial vigente que cobre todas as estações de trabalho..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end space-x-2 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsRuleFormOpen(false)}
                    className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0072BC] hover:bg-[#005a96] rounded shadow-2xs transition-colors flex items-center space-x-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Salvar Regra</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: History Timeline Drawer */}
        {expandedHistoryEntry && (
          <div className="fixed inset-0 z-60 bg-[#0b1f33]/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in duration-150">
              <div className="px-6 py-4 bg-[#0b1f33] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-2">
                  <History className="w-4 h-4 text-blue-300" />
                  <div>
                    <h3 className="font-semibold text-base text-white">Histórico de Alterações</h3>
                    <p className="text-xs text-slate-300">{expandedHistoryEntry.normalizedName}</p>
                  </div>
                </div>
                <button
                  onClick={() => setExpandedHistoryEntry(null)}
                  className="text-slate-300 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#f8fafc]">
                {expandedHistoryEntry.history && expandedHistoryEntry.history.length > 0 ? (
                  <div className="relative border-l-2 border-slate-200 ml-3 pl-5 space-y-4">
                    {expandedHistoryEntry.history.map((hist, idx) => (
                      <div key={hist.id || idx} className="relative">
                        {/* Timeline Bullet */}
                        <div className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-[#0072BC] border-2 border-white shadow-2xs" />

                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              {hist.date} {hist.timestamp ? `(${hist.timestamp.split('T')[1].substring(0, 5)})` : ''}
                            </span>
                            <span className="text-[11px] text-slate-500 font-medium">{hist.user || 'Administrador'}</span>
                          </div>

                          <div className="flex items-center gap-2 my-2 text-xs">
                            {hist.fromClassification ? (
                              <>
                                <span className="line-through text-slate-400">{hist.fromClassification}</span>
                                <span className="text-slate-400 font-bold">➜</span>
                                <span className="font-semibold text-slate-900">{hist.toClassification}</span>
                              </>
                            ) : (
                              <span className="font-semibold text-slate-900">Cadastrado como: {hist.toClassification}</span>
                            )}
                          </div>

                          {hist.notes && (
                            <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded border border-slate-200 mt-2">
                              {hist.notes}
                            </p>
                          )}

                          {hist.source && (
                            <span className="text-[10px] text-slate-500 block mt-1.5">Fonte: {hist.source}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500 text-xs">
                    Nenhum registro histórico adicional registrado para este item.
                  </div>
                )}
              </div>

              <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
                <button
                  onClick={() => setExpandedHistoryEntry(null)}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium rounded transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
