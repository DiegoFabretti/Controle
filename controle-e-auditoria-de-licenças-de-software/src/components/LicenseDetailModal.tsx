import React, { useState } from 'react';
import {
  X,
  Key,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  History,
  Building,
  ShieldCheck,
  ShieldAlert,
  Hash,
  Info,
  Tag,
  MapPin,
  User,
  Check,
  Search,
  Filter,
  ArrowRightLeft,
  Paperclip,
  Upload,
  Download,
  FileText,
  Receipt,
  FileCheck,
  AlertCircle,
} from 'lucide-react';
import {
  SoftwareLicenseSummary,
  SoftwareLicense,
  LicenseStatus,
  DetectedComputerAssignment,
  LicenseDocument,
  LicenseDocumentType,
  LicenseDocumentStatus,
} from '../types';
import { BindComputerOptions, databaseService } from '../services/databaseService';
import { LicenseBindModal } from './LicenseBindModal';

export interface LicenseDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: SoftwareLicenseSummary | null;
  onOpenAddLicense?: (softwareName: string, vendor: string) => void;
  onAddLicense?: (softwareName: string, vendor: string) => void;
  onOpenEditLicense?: (license: SoftwareLicense) => void;
  onEditLicense?: (license: SoftwareLicense) => void;
  onDeleteLicense: (licenseId: string) => Promise<void>;
  onBindComputer: (licenseId: string, params: string | BindComputerOptions) => Promise<void>;
  onUpdateAssignment?: (
    licenseId: string,
    assignmentId: string,
    data: { assetTag?: string; location?: string; responsibleUser?: string; notes?: string }
  ) => Promise<void>;
  onUnbindComputer: (licenseId: string, computerName: string, user?: string, reason?: string) => Promise<void>;
  onAddDocument?: (
    licenseId: string,
    doc: {
      name: string;
      type?: LicenseDocumentType;
      fileSize?: number;
      mimeType?: string;
      dataUrl?: string;
      notes?: string;
      user?: string;
    }
  ) => Promise<void>;
  onDeleteDocument?: (licenseId: string, docId: string, user?: string) => Promise<void>;
}

export const LicenseDetailModal: React.FC<LicenseDetailModalProps> = ({
  isOpen,
  onClose,
  summary,
  onOpenAddLicense,
  onAddLicense,
  onOpenEditLicense,
  onEditLicense,
  onDeleteLicense,
  onBindComputer,
  onUpdateAssignment,
  onUnbindComputer,
  onAddDocument,
  onDeleteDocument,
}) => {
  const [activeTab, setActiveTab] = useState<'computers' | 'contracts' | 'documents' | 'history'>('computers');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'LICENSED' | 'UNLICENSED'>('ALL');
  const [searchCompQuery, setSearchCompQuery] = useState('');

  // Document Upload State
  const [selectedLicenseForDoc, setSelectedLicenseForDoc] = useState<string>('');
  const [newDocName, setNewDocName] = useState('');
  const [newDocType, setNewDocType] = useState<LicenseDocumentType>('NOTA_FISCAL');
  const [newDocDataUrl, setNewDocDataUrl] = useState<string>('');
  const [newDocSize, setNewDocSize] = useState<number>(0);
  const [newDocMime, setNewDocMime] = useState<string>('');
  const [newDocNotes, setNewDocNotes] = useState('');
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  // Unbind Confirmation Modal State
  const [unbindCandidate, setUnbindCandidate] = useState<{
    computerName: string;
    licenseId: string;
    licenseCode?: string;
  } | null>(null);
  const [isUnbinding, setIsUnbinding] = useState(false);

  // Bind / Edit Modal State
  const [isBindModalOpen, setIsBindModalOpen] = useState(false);
  const [bindModalMode, setBindModalMode] = useState<'bind' | 'edit'>('bind');
  const [bindModalInitialData, setBindModalInitialData] = useState<{
    licenseId?: string;
    assignmentId?: string;
    computerName?: string;
    assetTag?: string;
    location?: string;
    responsibleUser?: string;
    notes?: string;
  }>({});

  // Toast Feedback State
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleTriggerAddLicense = (softwareName: string, vendor: string) => {
    if (onOpenAddLicense) onOpenAddLicense(softwareName, vendor);
    else if (onAddLicense) onAddLicense(softwareName, vendor);
  };

  const handleTriggerEditLicense = (license: SoftwareLicense) => {
    if (onOpenEditLicense) onOpenEditLicense(license);
    else if (onEditLicense) onEditLicense(license);
  };

  if (!isOpen || !summary) return null;

  // Flatten all documents across all licenses of this software
  const allDocumentsWithLicense = summary.licenses.flatMap((lic) =>
    (lic.documents || []).map((doc) => ({
      ...doc,
      licenseId: lic.id,
      licenseCode: lic.licenseCode,
      supplier: lic.supplier,
      invoiceNumber: lic.invoiceNumber,
    }))
  );

  const getStatusBadge = (status: LicenseStatus) => {
    switch (status) {
      case 'DISPONIVEL':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
            LICENÇAS DISPONÍVEIS (OK)
          </span>
        );
      case 'LIMITE_ATINGIDO':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3 h-3 mr-1 text-amber-600" />
            LIMITE ATINGIDO
          </span>
        );
      case 'EXCEDENTE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200">
            <ShieldAlert className="w-3 h-3 mr-1 text-rose-600" />
            LICENÇA MÁXIMA ATINGIDA ({summary.excess} EXCEDENTE{summary.excess > 1 ? 'S' : ''})
          </span>
        );
      case 'EXPIRADA':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200">
            <AlertTriangle className="w-3 h-3 mr-1 text-rose-600" />
            LICENÇA EXPIRADA
          </span>
        );
      case 'SEM_LICENCA':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200">
            <ShieldAlert className="w-3 h-3 mr-1 text-rose-600" />
            SEM LICENÇA CADASTRADA
          </span>
        );
    }
  };

  const getDocStatusBadge = (docStatus?: LicenseDocumentStatus) => {
    switch (docStatus) {
      case 'OK':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <FileCheck className="w-3 h-3 mr-1 text-emerald-600" />
            DOCS OK
          </span>
        );
      case 'PENDENTE':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <AlertCircle className="w-3 h-3 mr-1 text-amber-600" />
            DOCS PENDENTES
          </span>
        );
      case 'SEM_DOCUMENTACAO':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            SEM COMPROVAÇÃO
          </span>
        );
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Flatten history from all licenses for this software
  const allHistory = summary.licenses
    .flatMap((lic) => (lic.history || []).map((h) => ({ ...h, licenseCode: lic.licenseCode })))
    .sort((a, b) => {
      const timeA = a.timestamp ? new Date(a.timestamp).getTime() : new Date(a.date).getTime();
      const timeB = b.timestamp ? new Date(b.timestamp).getTime() : new Date(b.date).getTime();
      return timeB - timeA;
    });

  // Filter computers based on query and status
  const filteredComputers = summary.detectedComputers.filter((comp) => {
    if (filterStatus === 'LICENSED' && !comp.isLicensed) return false;
    if (filterStatus === 'UNLICENSED' && comp.isLicensed) return false;

    if (searchCompQuery.trim()) {
      const q = searchCompQuery.toLowerCase();
      const matchComp = comp.computerName.toLowerCase().includes(q);
      const matchTag = comp.assetTag?.toLowerCase().includes(q);
      const matchLoc = comp.location?.toLowerCase().includes(q);
      const matchUser = comp.responsibleUser?.toLowerCase().includes(q);
      const matchLic = comp.assignedLicenseCode?.toLowerCase().includes(q);
      return matchComp || matchTag || matchLoc || matchUser || matchLic;
    }
    return true;
  });

  const licensedComputersCount = summary.detectedComputers.filter((c) => c.isLicensed).length;
  const unlicensedComputersCount = summary.detectedComputers.filter((c) => !c.isLicensed).length;

  // Prompt unbind candidate
  const handlePromptUnbind = (comp: DetectedComputerAssignment) => {
    if (!comp.assignedLicenseId) return;
    setUnbindCandidate({
      computerName: comp.computerName,
      licenseId: comp.assignedLicenseId,
      licenseCode: comp.assignedLicenseCode,
    });
  };

  // Execute unbind
  const handleConfirmUnbind = async () => {
    if (!unbindCandidate) return;
    setIsUnbinding(true);
    try {
      await onUnbindComputer(
        unbindCandidate.licenseId,
        unbindCandidate.computerName,
        'Administrador SAM',
        'Desvinculação manual pelo painel'
      );
      showToast(`Computador ${unbindCandidate.computerName} desvinculado com sucesso.`);
      setUnbindCandidate(null);
    } catch (err: any) {
      showToast(`Erro ao desvincular: ${err.message || 'Falha na requisição'}`, 'error');
    } finally {
      setIsUnbinding(false);
    }
  };

  // Open Bind Modal for a fresh assignment
  const handleOpenBindNew = (defaultCompName?: string) => {
    const defaultLicId =
      summary.licenses.find((l) => {
        const activeCount = Array.isArray(l.assignments)
          ? l.assignments.filter((a) => a.status === 'ACTIVE').length
          : (l.assignedComputers || []).length;
        return activeCount < l.totalSeats;
      })?.id || summary.licenses[0]?.id;

    setBindModalMode('bind');
    setBindModalInitialData({
      licenseId: defaultLicId,
      computerName: defaultCompName || '',
      assetTag: '',
      location: '',
      responsibleUser: '',
      notes: '',
    });
    setIsBindModalOpen(true);
  };

  // Open Bind Modal in Edit mode for an existing assignment
  const handleOpenEditAssignment = (comp: DetectedComputerAssignment) => {
    if (!comp.assignedLicenseId) return;
    setBindModalMode('edit');
    setBindModalInitialData({
      licenseId: comp.assignedLicenseId,
      assignmentId: comp.assignmentId,
      computerName: comp.computerName,
      assetTag: comp.assetTag || '',
      location: comp.location || '',
      responsibleUser: comp.responsibleUser || '',
      notes: '',
    });
    setIsBindModalOpen(true);
  };

  // Save new bind
  const handleSaveBind = async (data: {
    licenseId: string;
    computerName: string;
    assetTag?: string;
    location?: string;
    responsibleUser?: string;
    notes?: string;
  }) => {
    try {
      await onBindComputer(data.licenseId, {
        computerName: data.computerName,
        assetTag: data.assetTag,
        location: data.location,
        responsibleUser: data.responsibleUser,
        notes: data.notes,
        user: 'Administrador SAM',
      });
      showToast(`Computador ${data.computerName} vinculado com sucesso!`);
    } catch (err: any) {
      showToast(`Erro ao vincular: ${err.message || 'Falha'}`, 'error');
    }
  };

  // Save edited assignment metadata
  const handleSaveEditAssignment = async (data: {
    licenseId: string;
    assignmentId?: string;
    assetTag?: string;
    location?: string;
    responsibleUser?: string;
    notes?: string;
  }) => {
    if (!data.assignmentId || !onUpdateAssignment) return;
    try {
      await onUpdateAssignment(data.licenseId, data.assignmentId, {
        assetTag: data.assetTag,
        location: data.location,
        responsibleUser: data.responsibleUser,
        notes: data.notes,
      });
      showToast('Dados patrimoniais atualizados com sucesso!');
    } catch (err: any) {
      showToast(`Erro ao atualizar dados: ${err.message || 'Falha'}`, 'error');
    }
  };

  // Delete license
  const handleDeleteContract = async (license: SoftwareLicense) => {
    if (
      window.confirm(
        `Tem certeza que deseja excluir a licença ${license.licenseCode}? Todos os vínculos serão desfeitos.`
      )
    ) {
      try {
        await onDeleteLicense(license.id);
        showToast(`Licença ${license.licenseCode} excluída com sucesso.`);
      } catch (err: any) {
        showToast(`Erro ao excluir licença: ${err.message || 'Falha'}`, 'error');
      }
    }
  };

  // Handle Document File Upload in Documents Tab
  const handleDocFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setNewDocName(file.name);
    setNewDocSize(file.size);
    setNewDocMime(file.type);

    const lower = file.name.toLowerCase();
    if (lower.includes('nf') || lower.includes('danfe') || lower.includes('nota') || lower.includes('fiscal')) {
      setNewDocType('NOTA_FISCAL');
    } else if (lower.includes('contrato') || lower.includes('contract') || lower.includes('termo')) {
      setNewDocType('CONTRATO');
    } else if (lower.includes('pedido') || lower.includes('po') || lower.includes('ordem')) {
      setNewDocType('PEDIDO_COMPRA');
    } else if (lower.includes('cert') || lower.includes('licen')) {
      setNewDocType('CERTIFICADO');
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setNewDocDataUrl(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadDocumentSubmit = async () => {
    const targetLicenseId = selectedLicenseForDoc || (summary.licenses[0] ? summary.licenses[0].id : '');

    if (!targetLicenseId) {
      showToast('Cadastre primeiro uma licença para anexar documentos.', 'error');
      return;
    }

    if (!newDocName.trim()) {
      showToast('Por favor selecione um arquivo ou digite o nome do documento.', 'error');
      return;
    }

    setIsUploadingDoc(true);
    try {
      if (onAddDocument) {
        await onAddDocument(targetLicenseId, {
          name: newDocName.trim(),
          type: newDocType,
          fileSize: newDocSize || 1024,
          mimeType: newDocMime || 'application/pdf',
          dataUrl: newDocDataUrl,
          notes: newDocNotes.trim(),
          user: 'Administrador SAM',
        });
      } else {
        await databaseService.addLicenseDocument(targetLicenseId, {
          name: newDocName.trim(),
          type: newDocType,
          fileSize: newDocSize || 1024,
          mimeType: newDocMime || 'application/pdf',
          dataUrl: newDocDataUrl,
          notes: newDocNotes.trim(),
          user: 'Administrador SAM',
        });
      }

      showToast(`Documento "${newDocName}" anexado com sucesso!`);
      setNewDocName('');
      setNewDocDataUrl('');
      setNewDocSize(0);
      setNewDocMime('');
      setNewDocNotes('');
    } catch (err: any) {
      showToast(`Erro ao anexar documento: ${err.message || 'Falha'}`, 'error');
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleDeleteDoc = async (licenseId: string, docId: string, docName: string) => {
    if (window.confirm(`Deseja remover o anexo "${docName}"?`)) {
      try {
        if (onDeleteDocument) {
          await onDeleteDocument(licenseId, docId, 'Administrador SAM');
        } else {
          await databaseService.deleteLicenseDocument(licenseId, docId, 'Administrador SAM');
        }
        showToast(`Documento "${docName}" removido com sucesso.`);
      } catch (err: any) {
        showToast(`Erro ao remover documento: ${err.message || 'Falha'}`, 'error');
      }
    }
  };

  const handleDownloadDoc = (doc: LicenseDocument) => {
    if (doc.dataUrl) {
      const a = document.createElement('a');
      a.href = doc.dataUrl;
      a.download = doc.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      showToast(`Download do documento ${doc.name} (${doc.type})`);
    }
  };

  const allAvailableComputerNames = summary.detectedComputers.map((c) => c.computerName);

  return (
    <div
      id="modal-license-detail-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b1f33]/60 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden my-6 animate-in fade-in duration-150 relative">
        {/* Header */}
        <div className="bg-[#0b1f33] text-white px-6 py-4 flex items-center justify-between border-b border-slate-700/60 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded bg-[#0072BC] flex items-center justify-center text-white font-bold text-sm shadow-2xs">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h3 className="text-base font-semibold text-white">{summary.softwareName}</h3>
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                  {summary.vendor}
                </span>
                {getStatusBadge(summary.status)}
                {getDocStatusBadge(summary.documentStatus)}
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Categoria: {summary.category} • Gestão de Contratos, Vínculos Patrimoniais e Comprovação Fiscal
              </p>
            </div>
          </div>
          <button
            id="btn-close-license-detail"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1.5 rounded hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toast Alert Banner */}
        {toastMessage && (
          <div
            className={`px-6 py-2 text-xs font-semibold flex items-center justify-between transition-all shrink-0 ${
              toastMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-b border-rose-200'
            }`}
          >
            <div className="flex items-center space-x-2">
              {toastMessage.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              )}
              <span>{toastMessage.text}</span>
            </div>
            <button
              onClick={() => setToastMessage(null)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Metric Cards Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-4 bg-slate-50 border-b border-slate-200 text-center shrink-0">
          <div className="p-2.5 bg-white rounded border border-slate-200 shadow-2xs">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Adquiridas</p>
            <p className="text-lg font-semibold text-slate-900">{summary.totalAcquired}</p>
          </div>
          <div className="p-2.5 bg-white rounded border border-slate-200 shadow-2xs">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Em Uso</p>
            <p className="text-lg font-semibold text-[#0072BC]">{summary.totalInUse}</p>
          </div>
          <div className="p-2.5 bg-white rounded border border-slate-200 shadow-2xs">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Disponíveis</p>
            <p className="text-lg font-semibold text-emerald-600">{summary.totalAvailable}</p>
          </div>
          <div className="p-2.5 bg-white rounded border border-slate-200 shadow-2xs">
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Instalações OCS</p>
            <p className="text-lg font-semibold text-slate-800">{summary.totalDetected}</p>
          </div>
          <div
            className={`p-2.5 rounded border shadow-2xs ${
              summary.excess > 0
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <p className="text-[11px] font-medium uppercase tracking-wider">Excedente</p>
            <p className="text-lg font-semibold">{summary.excess}</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-white px-6 shrink-0">
          <button
            id="tab-btn-computers"
            onClick={() => setActiveTab('computers')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
              activeTab === 'computers'
                ? 'border-[#0072BC] text-[#0072BC]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Laptop className="w-4 h-4" />
            <span>Computadores & Vínculos ({summary.detectedComputers.length})</span>
          </button>

          <button
            id="tab-btn-contracts"
            onClick={() => setActiveTab('contracts')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
              activeTab === 'contracts'
                ? 'border-[#0072BC] text-[#0072BC]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>Contratos / Licenças ({summary.licenses.length})</span>
          </button>

          <button
            id="tab-btn-documents"
            onClick={() => setActiveTab('documents')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
              activeTab === 'documents'
                ? 'border-[#0072BC] text-[#0072BC]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Paperclip className="w-4 h-4" />
            <span>Documentos & Comprovação ({allDocumentsWithLicense.length})</span>
          </button>

          <button
            id="tab-btn-history"
            onClick={() => setActiveTab('history')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 flex items-center space-x-2 transition-colors ${
              activeTab === 'history'
                ? 'border-[#0072BC] text-[#0072BC]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Histórico ({allHistory.length})</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* TAB 1: COMPUTERS */}
          {activeTab === 'computers' && (
            <div className="space-y-4">
              {/* Action Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded border border-slate-200">
                <div className="flex items-center space-x-2 flex-1 flex-wrap gap-y-2">
                  <div className="relative flex-1 min-w-[220px] max-w-xs">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      id="input-filter-computers-search"
                      type="text"
                      placeholder="Buscar computador, plaqueta, local..."
                      value={searchCompQuery}
                      onChange={(e) => setSearchCompQuery(e.target.value)}
                      className="w-full text-xs pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded outline-none focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC]"
                    />
                  </div>

                  {/* Filter Status Selector */}
                  <div className="flex items-center space-x-1 bg-slate-200/70 p-0.5 rounded text-xs font-medium">
                    <button
                      id="filter-all-computers"
                      onClick={() => setFilterStatus('ALL')}
                      className={`px-2.5 py-1 rounded transition-all ${
                        filterStatus === 'ALL'
                          ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Todos ({summary.detectedComputers.length})
                    </button>
                    <button
                      id="filter-licensed-computers"
                      onClick={() => setFilterStatus('LICENSED')}
                      className={`px-2.5 py-1 rounded transition-all ${
                        filterStatus === 'LICENSED'
                          ? 'bg-white text-emerald-800 shadow-2xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Com Licença ({licensedComputersCount})
                    </button>
                    <button
                      id="filter-unlicensed-computers"
                      onClick={() => setFilterStatus('UNLICENSED')}
                      className={`px-2.5 py-1 rounded transition-all ${
                        filterStatus === 'UNLICENSED'
                          ? 'bg-white text-rose-800 shadow-2xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Sem Licença ({unlicensedComputersCount})
                    </button>
                  </div>
                </div>

                {/* Main Bind Button */}
                <button
                  type="button"
                  id="btn-open-bind-modal"
                  onClick={() => handleOpenBindNew()}
                  className="px-3.5 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded transition-colors flex items-center justify-center space-x-1.5 shadow-2xs shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Vincular Computador</span>
                </button>
              </div>

              {/* Status Warning Banner */}
              {summary.excess > 0 && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded flex items-start space-x-3 text-rose-800 text-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Atenção para Não Conformidade (Excedente):</span> Existem{' '}
                    <span className="font-semibold">{summary.totalDetected}</span> computadores com o software instalado no OCS, mas a empresa possui apenas{' '}
                    <span className="font-semibold">{summary.totalAcquired}</span> licença(s) contratada(s). Os computadores sem licença associada estão operando em desacordo contratual.
                  </div>
                </div>
              )}

              {/* Computer List Table */}
              <div className="border border-slate-200 rounded overflow-x-auto shadow-2xs">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50 text-slate-700 uppercase font-semibold text-[11px]">
                    <tr>
                      <th className="px-3.5 py-2.5 text-left">Computador</th>
                      <th className="px-3.5 py-2.5 text-left">Plaqueta</th>
                      <th className="px-3.5 py-2.5 text-left">Localização</th>
                      <th className="px-3.5 py-2.5 text-left">Usuário / Responsável</th>
                      <th className="px-3.5 py-2.5 text-left">Licença</th>
                      <th className="px-3.5 py-2.5 text-left">Status</th>
                      <th className="px-3.5 py-2.5 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {filteredComputers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                          Nenhum computador encontrado com os filtros selecionados.
                        </td>
                      </tr>
                    ) : (
                      filteredComputers.map((comp, idx) => (
                        <tr
                          key={`${comp.computerName}-${idx}`}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            !comp.isLicensed ? 'bg-rose-50/20' : ''
                          }`}
                        >
                          {/* Computador */}
                          <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                            <div className="flex items-center space-x-2">
                              <Laptop className={`w-3.5 h-3.5 shrink-0 ${comp.isLicensed ? 'text-slate-600' : 'text-rose-500'}`} />
                              <div>
                                <span className="font-mono">{comp.computerName}</span>
                                {comp.version && (
                                  <span className="block text-[11px] text-slate-500 font-sans font-normal">
                                    v{comp.version}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Plaqueta Patrimonial */}
                          <td className="px-3.5 py-2.5 text-slate-700">
                            {comp.assetTag ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px] font-semibold border border-slate-300">
                                <Tag className="w-3 h-3 mr-1 text-slate-500" />
                                {comp.assetTag}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">Não inf.</span>
                            )}
                          </td>

                          {/* Localização */}
                          <td className="px-3.5 py-2.5 text-slate-700">
                            {comp.location ? (
                              <span className="inline-flex items-center text-slate-800">
                                <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
                                <span>{comp.location}</span>
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">Não inf.</span>
                            )}
                          </td>

                          {/* Usuário / Responsável */}
                          <td className="px-3.5 py-2.5 text-slate-700">
                            {comp.responsibleUser ? (
                              <span className="inline-flex items-center font-medium text-slate-800">
                                <User className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
                                <span>{comp.responsibleUser}</span>
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">Não inf.</span>
                            )}
                          </td>

                          {/* Licença */}
                          <td className="px-3.5 py-2.5 text-slate-700 font-mono">
                            {comp.assignedLicenseCode ? (
                              <span className="font-semibold text-[#0072BC] bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                                {comp.assignedLicenseCode}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>

                          {/* Status */}
                          <td className="px-3.5 py-2.5">
                            {comp.isLicensed ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                                Licenciado
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                                <ShieldAlert className="w-3.5 h-3.5 mr-1 text-rose-600" />
                                Sem Licença
                              </span>
                            )}
                          </td>

                          {/* Ações */}
                          <td className="px-3.5 py-2.5 text-right">
                            <div className="flex items-center justify-end space-x-1.5">
                              {comp.isLicensed ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditAssignment(comp)}
                                    className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors"
                                    title="Editar dados patrimoniais (Plaqueta, Local, Usuário)"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    id={`btn-unbind-${comp.computerName}`}
                                    onClick={() => handlePromptUnbind(comp)}
                                    className="px-2 py-1 text-[11px] font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded border border-rose-200 transition-colors"
                                    title="Desvincular licença deste computador"
                                  >
                                    Desvincular
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  id={`btn-quick-bind-${comp.computerName}`}
                                  onClick={() => handleOpenBindNew(comp.computerName)}
                                  className="px-2 py-1 text-[11px] font-semibold text-[#0072BC] bg-sky-50 hover:bg-sky-100 rounded border border-sky-200 transition-colors flex items-center space-x-1"
                                  title="Vincular a uma licença disponível"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Vincular</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: CONTRACTS & LICENSES */}
          {activeTab === 'contracts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500">
                  Contratos, dados fiscais e licenças adquiridas de <span className="font-semibold text-slate-800">{summary.softwareName}</span>
                </p>
                <button
                  id="btn-add-contract-sub"
                  onClick={() => handleTriggerAddLicense(summary.softwareName, summary.vendor)}
                  className="px-3 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded flex items-center space-x-1.5 transition-colors shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Cadastrar Outra Licença</span>
                </button>
              </div>

              {summary.licenses.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded">
                  <Key className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">Nenhuma licença cadastrada</p>
                  <p className="text-xs text-slate-500 mt-1 mb-4">
                    Cadastre uma licença corporativa para regularizar o uso deste software.
                  </p>
                  <button
                    onClick={() => handleTriggerAddLicense(summary.softwareName, summary.vendor)}
                    className="px-3.5 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded inline-flex items-center space-x-1.5 shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Cadastrar Licença Agora</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {summary.licenses.map((lic) => (
                    <div
                      key={lic.id}
                      className="bg-white border border-slate-200 rounded p-4 shadow-2xs space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                            <span className="font-mono text-xs font-semibold text-[#0072BC] bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                              {lic.licenseCode}
                            </span>
                            <span className="text-xs font-semibold text-slate-900">
                              {lic.edition || lic.softwareName}
                            </span>
                            <span
                              className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                                lic.status === 'ACTIVE'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-700 border border-slate-200'
                              }`}
                            >
                              {lic.status === 'ACTIVE' ? 'Ativa' : 'Inativa'}
                            </span>
                            {getDocStatusBadge(lic.documentStatus)}
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            {lic.supplier && <span>Fornecedor: <strong className="text-slate-700">{lic.supplier}</strong> • </span>}
                            {lic.invoiceNumber && <span>NF-e: <strong className="text-slate-700 font-mono">{lic.invoiceNumber}</strong> (Série {lic.invoiceSeries || '1'}) • </span>}
                            {lic.contractNumber && <span>Contrato: <strong className="text-slate-700">{lic.contractNumber}</strong> • </span>}
                            {lic.serialNumber && <span>Serial: <span className="font-mono text-slate-700">{lic.serialNumber}</span></span>}
                          </p>
                        </div>
                        <div className="flex items-center space-x-1">
                          <button
                            id={`btn-edit-contract-${lic.id}`}
                            onClick={() => handleTriggerEditLicense(lic)}
                            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors"
                            title="Editar Licença"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            id={`btn-delete-contract-${lic.id}`}
                            onClick={() => handleDeleteContract(lic)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors"
                            title="Excluir Licença"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-xs">
                        <div>
                          <span className="text-slate-400">Total de Assentos:</span>
                          <p className="font-semibold text-slate-800">{lic.totalSeats}</p>
                        </div>
                        <div>
                          <span className="text-slate-400">Vínculos Ativos:</span>
                          <p className="font-semibold text-[#0072BC]">
                            {Array.isArray(lic.assignments)
                              ? lic.assignments.filter((a) => a.status === 'ACTIVE').length
                              : (lic.assignedComputers || []).length}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-400">Data NF / Aquisição:</span>
                          <p className="font-medium text-slate-700">{lic.invoiceDate || lic.acquisitionDate || '—'}</p>
                        </div>
                        <div>
                          <span className="text-slate-400">Anexos:</span>
                          <p className="font-medium text-slate-700">{(lic.documents || []).length} arquivo(s)</p>
                        </div>
                      </div>

                      {lic.notes && (
                        <div className="text-xs bg-slate-50 p-2.5 rounded text-slate-600 border border-slate-200/60">
                          <span className="font-semibold text-slate-700">Observações: </span>
                          {lic.notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DOCUMENTS & FISCAL PROOFS */}
          {activeTab === 'documents' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Comprovação Documental & Fiscal ({allDocumentsWithLicense.length})
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Notas Fiscais (NF-e/DANFE), Contratos assinados, Pedidos de Compra e Certificados de Autenticidade
                  </p>
                </div>
              </div>

              {/* Document Uploader Box */}
              <div className="bg-slate-50 p-4 rounded border border-slate-200 space-y-3">
                <h5 className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                  <Upload className="w-3.5 h-3.5 text-[#0072BC]" />
                  <span>Anexar Novo Documento</span>
                </h5>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  {/* Target License */}
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Vincular à Licença
                    </label>
                    <select
                      value={selectedLicenseForDoc || (summary.licenses[0]?.id || '')}
                      onChange={(e) => setSelectedLicenseForDoc(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none bg-white font-medium"
                    >
                      {summary.licenses.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.licenseCode} ({l.edition || l.softwareName})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Document Type */}
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Tipo de Documento
                    </label>
                    <select
                      value={newDocType}
                      onChange={(e) => setNewDocType(e.target.value as LicenseDocumentType)}
                      className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none bg-white font-medium"
                    >
                      <option value="NOTA_FISCAL">Nota Fiscal (NF-e)</option>
                      <option value="CONTRATO">Contrato Assinado</option>
                      <option value="PEDIDO_COMPRA">Pedido de Compra (PO)</option>
                      <option value="CERTIFICADO">Certificado de Licença</option>
                      <option value="COMPROVANTE">Comprovante de Pagamento</option>
                      <option value="RENOVACAO">Termo de Renovação</option>
                      <option value="OUTROS">Outros Documentos</option>
                    </select>
                  </div>

                  {/* File Selector */}
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Arquivo (PDF, PNG, JPG, XLSX, DOCX)
                    </label>
                    <label className="border border-dashed border-slate-300 hover:border-[#0072BC] rounded px-3 py-1.5 flex items-center justify-between cursor-pointer bg-white hover:bg-sky-50/40 transition-colors">
                      <span className="text-xs text-slate-600 truncate">
                        {newDocName || 'Selecionar arquivo...'}
                      </span>
                      <Upload className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls,.docx,.doc"
                        onChange={handleDocFileSelect}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-500">
                    O status documental do software será recalculado automaticamente.
                  </span>
                  <button
                    type="button"
                    onClick={handleUploadDocumentSubmit}
                    disabled={isUploadingDoc || !newDocName}
                    className="px-3.5 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded shadow-2xs transition-colors flex items-center space-x-1.5 disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingDoc ? 'Enviando...' : 'Salvar Anexo'}</span>
                  </button>
                </div>
              </div>

              {/* Documents List */}
              {allDocumentsWithLicense.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded text-slate-400 text-xs">
                  <Paperclip className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="font-semibold text-slate-700">Nenhum documento anexado ainda</p>
                  <p className="text-slate-500 mt-1">
                    Anexe Notas Fiscais ou Contratos para comprovar a conformidade legal deste software perante auditorias.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {allDocumentsWithLicense.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3.5 bg-white border border-slate-200 rounded text-xs flex items-center justify-between shadow-2xs hover:border-slate-300 transition-colors"
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className="p-2 rounded bg-sky-50 border border-sky-100 text-[#0072BC] shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="truncate">
                          <div className="flex items-center space-x-2">
                            <span className="font-semibold text-slate-900 truncate">{doc.name}</span>
                            <span className="font-mono text-[10px] font-bold text-[#0072BC] bg-sky-50 px-1.5 py-0.2 rounded border border-sky-200 shrink-0">
                              {doc.licenseCode}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2 text-[11px] text-slate-500 mt-0.5 flex-wrap">
                            <span className="font-medium text-slate-700 bg-slate-100 px-1.5 py-0.2 rounded">
                              {doc.type}
                            </span>
                            <span>• {formatFileSize(doc.fileSize)}</span>
                            <span>• Anexado em: {doc.uploadDate}</span>
                            {doc.supplier && <span>• Fornecedor: {doc.supplier}</span>}
                            {doc.invoiceNumber && <span>• NF: {doc.invoiceNumber}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1 shrink-0 ml-3">
                        <button
                          type="button"
                          onClick={() => handleDownloadDoc(doc)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded transition-colors flex items-center space-x-1"
                          title="Baixar ou visualizar documento"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Baixar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(doc.licenseId, doc.id, doc.name)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                          title="Excluir documento"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500">
                  Registro de auditoria de todas as alterações, vinculações e desvinculações de licenças.
                </p>
              </div>

              {allHistory.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded text-slate-400 text-xs">
                  Nenhum registro histórico de alteração disponível.
                </div>
              ) : (
                <div className="space-y-2">
                  {allHistory.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="p-3 bg-white border border-slate-200 rounded text-xs space-y-1 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              item.action === 'BIND_COMPUTER'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : item.action === 'UNBIND_COMPUTER'
                                ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                : item.action === 'CREATED'
                                ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                : 'bg-slate-100 text-slate-800 border border-slate-200'
                            }`}
                          >
                            {item.action}
                          </span>
                          <span className="font-mono text-slate-600 font-semibold">{item.licenseCode}</span>
                          <span className="text-slate-400">•</span>
                          <span className="font-medium text-slate-800">{item.user}</span>
                        </div>
                        <span className="text-slate-400 text-[11px]">
                          {item.timestamp ? new Date(item.timestamp).toLocaleString('pt-BR') : item.date}
                        </span>
                      </div>
                      <p className="text-slate-700">{item.description}</p>
                      {(item.assetTag || item.location || item.responsibleUser) && (
                        <div className="flex flex-wrap gap-2 text-[11px] text-slate-500 pt-1">
                          {item.assetTag && <span>Plaqueta: <strong>{item.assetTag}</strong></span>}
                          {item.location && <span>Local: <strong>{item.location}</strong></span>}
                          {item.responsibleUser && <span>Resp: <strong>{item.responsibleUser}</strong></span>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>SAM License Audit • Gestão e Rastreabilidade Patrimonial</span>
          <button
            id="btn-close-footer"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-medium rounded transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>

      {/* Confirmation Dialog for Unbind */}
      {unbindCandidate && (
        <div
          id="dialog-confirm-unbind-overlay"
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-[#0b1f33]/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 border border-slate-200 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <div className="p-2 bg-rose-50 rounded border border-rose-200">
                <ArrowRightLeft className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">Desvincular Computador</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tem certeza que deseja desvincular o computador{' '}
              <strong className="text-slate-900 font-mono">{unbindCandidate.computerName}</strong> da licença{' '}
              <strong className="text-slate-900">{unbindCandidate.licenseCode}</strong>?
            </p>
            <p className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded border border-slate-200">
              A desvinculação liberará 1 assento na licença. O registro histórico será preservado e a instalação do computador não será excluída do sistema.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                id="btn-cancel-unbind-dialog"
                disabled={isUnbinding}
                onClick={() => setUnbindCandidate(null)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                id="btn-confirm-unbind-dialog"
                disabled={isUnbinding}
                onClick={handleConfirmUnbind}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded shadow-2xs transition-colors"
              >
                {isUnbinding ? 'Desvinculando...' : 'Sim, Desvincular'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bind & Edit Patrimonial Metadata Modal */}
      <LicenseBindModal
        isOpen={isBindModalOpen}
        onClose={() => setIsBindModalOpen(false)}
        mode={bindModalMode}
        softwareName={summary.softwareName}
        licenses={summary.licenses}
        availableComputers={allAvailableComputerNames}
        initialData={bindModalInitialData}
        onSaveBind={handleSaveBind}
        onSaveEdit={handleSaveEditAssignment}
      />
    </div>
  );
};
