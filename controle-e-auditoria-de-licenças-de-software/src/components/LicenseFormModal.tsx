import React, { useState, useEffect } from 'react';
import {
  X,
  Key,
  Calendar,
  Building,
  DollarSign,
  FileText,
  CheckCircle,
  Hash,
  Paperclip,
  Upload,
  Trash2,
  Receipt,
  FileCheck,
  AlertCircle,
} from 'lucide-react';
import { SoftwareLicense, LicenseControlType, LicenseDocument, LicenseDocumentType } from '../types';
import { computeDocumentStatus } from '../services/databaseService';

interface LicenseFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (licenseData: Partial<SoftwareLicense>) => Promise<void>;
  initialLicense?: SoftwareLicense | null;
  licenseToEdit?: SoftwareLicense | null;
  defaultSoftwareName?: string;
  defaultVendor?: string;
  availableSoftwareNames?: string[];
}

export const LicenseFormModal: React.FC<LicenseFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialLicense,
  licenseToEdit,
  defaultSoftwareName = '',
  defaultVendor = '',
  availableSoftwareNames = [],
}) => {
  const activeLicense = initialLicense || licenseToEdit;
  const [softwareName, setSoftwareName] = useState('');
  const [vendor, setVendor] = useState('');
  const [edition, setEdition] = useState('');
  const [versionCoverage, setVersionCoverage] = useState('Todas as versões permitidas pelo contrato');
  const [licenseType, setLicenseType] = useState<LicenseControlType>('QUANTITY');
  const [totalSeats, setTotalSeats] = useState<number>(1);
  const [contractNumber, setContractNumber] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [acquisitionDate, setAcquisitionDate] = useState(new Date().toISOString().split('T')[0]);
  const [hasExpiration, setHasExpiration] = useState(false);
  const [expirationDate, setExpirationDate] = useState('');
  const [department, setDepartment] = useState('Geral');
  const [cost, setCost] = useState<string>('');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [notes, setNotes] = useState('');

  // Fiscal & Documentation fields
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceSeries, setInvoiceSeries] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [supplier, setSupplier] = useState('');
  const [purchaseOrder, setPurchaseOrder] = useState('');
  const [documents, setDocuments] = useState<LicenseDocument[]>([]);

  // Staged new document attachment within modal
  const [newDocName, setNewDocName] = useState('');
  const [newDocType, setNewDocType] = useState<LicenseDocumentType>('NOTA_FISCAL');
  const [newDocDataUrl, setNewDocDataUrl] = useState<string>('');
  const [newDocSize, setNewDocSize] = useState<number>(0);
  const [newDocMime, setNewDocMime] = useState<string>('');
  const [newDocNotes, setNewDocNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (activeLicense) {
        setSoftwareName(activeLicense.softwareName || '');
        setVendor(activeLicense.vendor || '');
        setEdition(activeLicense.edition || '');
        setVersionCoverage(activeLicense.versionCoverage || 'Todas as versões permitidas pelo contrato');
        setLicenseType(activeLicense.licenseType || 'QUANTITY');
        setTotalSeats(activeLicense.totalSeats ?? 1);
        setContractNumber(activeLicense.contractNumber || '');
        setSerialNumber(activeLicense.serialNumber || '');
        setAcquisitionDate(activeLicense.acquisitionDate || new Date().toISOString().split('T')[0]);
        if (activeLicense.expirationDate) {
          setHasExpiration(true);
          setExpirationDate(activeLicense.expirationDate);
        } else {
          setHasExpiration(false);
          setExpirationDate('');
        }
        setDepartment(activeLicense.department || 'Geral');
        setCost(activeLicense.cost !== undefined ? String(activeLicense.cost) : '');
        setStatus(activeLicense.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE');
        setNotes(activeLicense.notes || '');

        // Fiscal & Docs
        setInvoiceNumber(activeLicense.invoiceNumber || '');
        setInvoiceSeries(activeLicense.invoiceSeries || '');
        setInvoiceDate(activeLicense.invoiceDate || '');
        setSupplier(activeLicense.supplier || '');
        setPurchaseOrder(activeLicense.purchaseOrder || '');
        setDocuments(Array.isArray(activeLicense.documents) ? [...activeLicense.documents] : []);
      } else {
        setSoftwareName(defaultSoftwareName || '');
        setVendor(defaultVendor || '');
        setEdition('');
        setVersionCoverage('Todas as versões permitidas pelo contrato');
        setLicenseType('QUANTITY');
        setTotalSeats(1);
        setContractNumber('');
        setSerialNumber('');
        setAcquisitionDate(new Date().toISOString().split('T')[0]);
        setHasExpiration(false);
        setExpirationDate('');
        setDepartment('Geral');
        setCost('');
        setStatus('ACTIVE');
        setNotes('');

        // Fiscal & Docs
        setInvoiceNumber('');
        setInvoiceSeries('');
        setInvoiceDate('');
        setSupplier(defaultVendor || '');
        setPurchaseOrder('');
        setDocuments([]);
      }

      setNewDocName('');
      setNewDocType('NOTA_FISCAL');
      setNewDocDataUrl('');
      setNewDocSize(0);
      setNewDocMime('');
      setNewDocNotes('');
    }
  }, [isOpen, activeLicense, defaultSoftwareName, defaultVendor]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setNewDocName(file.name);
    setNewDocSize(file.size);
    setNewDocMime(file.type);

    // If filename contains clues, suggest doc type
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

  const handleAddStagedDocument = () => {
    if (!newDocName.trim()) {
      alert('Por favor selecione um arquivo ou informe o nome do documento.');
      return;
    }

    const createdDoc: LicenseDocument = {
      id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: newDocName.trim(),
      type: newDocType,
      uploadDate: new Date().toISOString().split('T')[0],
      fileSize: newDocSize || 1024,
      mimeType: newDocMime || 'application/pdf',
      dataUrl: newDocDataUrl,
      notes: newDocNotes.trim(),
    };

    setDocuments((prev) => [createdDoc, ...prev]);

    // Reset staged inputs
    setNewDocName('');
    setNewDocType('NOTA_FISCAL');
    setNewDocDataUrl('');
    setNewDocSize(0);
    setNewDocMime('');
    setNewDocNotes('');
  };

  const handleRemoveDocument = (docId: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== docId));
  };

  const previewDocStatus = computeDocumentStatus({
    documents,
    invoiceNumber,
    contractNumber,
    supplier,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!softwareName.trim()) {
      alert('Por favor informe o nome do software.');
      return;
    }
    if (totalSeats < 0) {
      alert('A quantidade de licenças deve ser zero ou superior.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        id: activeLicense?.id,
        softwareName: softwareName.trim(),
        vendor: vendor.trim() || 'Desconhecido',
        edition: edition.trim(),
        versionCoverage: versionCoverage.trim(),
        licenseType,
        totalSeats: Number(totalSeats),
        contractNumber: contractNumber.trim(),
        serialNumber: serialNumber.trim(),
        acquisitionDate,
        expirationDate: hasExpiration && expirationDate ? expirationDate : null,
        department: department.trim(),
        cost: cost ? parseFloat(cost) : undefined,
        status: hasExpiration && expirationDate && expirationDate < new Date().toISOString().split('T')[0] ? 'EXPIRED' : status,
        notes: notes.trim(),
        // Fiscal & Docs
        invoiceNumber: invoiceNumber.trim(),
        invoiceSeries: invoiceSeries.trim(),
        invoiceDate: invoiceDate || undefined,
        supplier: supplier.trim(),
        purchaseOrder: purchaseOrder.trim(),
        documents,
      });
      onClose();
    } catch (err: any) {
      alert(`Erro ao salvar licença: ${err.message || 'Falha de rede'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div
      id="modal-license-form-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b1f33]/60 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-3xl w-full overflow-hidden my-6 animate-in fade-in duration-150 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="bg-[#0b1f33] text-white px-6 py-4 flex items-center justify-between border-b border-slate-700/60 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded bg-[#0072BC] flex items-center justify-center text-white">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold">
                {initialLicense ? 'Editar Licença Corporativa' : 'Cadastrar Nova Licença'}
              </h3>
              <p className="text-xs text-slate-300">
                Dados contratuais, assentos, comprovação fiscal e anexos documentais
              </p>
            </div>
          </div>
          <button
            id="btn-close-license-form"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1.5 rounded hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Document Status Indicator Header */}
          <div className="flex items-center justify-between p-3 rounded bg-slate-50 border border-slate-200">
            <div className="flex items-center space-x-2">
              <Receipt className="w-4 h-4 text-[#0072BC]" />
              <span className="text-xs font-semibold text-slate-800">Status Documental Previsto:</span>
            </div>
            {previewDocStatus === 'OK' ? (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                <FileCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                DOCUMENTAÇÃO COMPLETA (OK)
              </span>
            ) : previewDocStatus === 'PENDENTE' ? (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                <AlertCircle className="w-3.5 h-3.5 mr-1 text-amber-600" />
                PENDENTE DE ANEXOS / DADOS
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
                SEM DOCUMENTAÇÃO
              </span>
            )}
          </div>

          {/* Section 1: Informações Gerais do Software */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              1. Identificação do Software & Licenciamento
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Software Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome do Software <span className="text-rose-500">*</span>
                </label>
                <input
                  id="input-license-software-name"
                  type="text"
                  list="software-suggestions"
                  required
                  placeholder="Ex: AutoCAD, Adobe Acrobat, WinRAR"
                  value={softwareName}
                  onChange={(e) => setSoftwareName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                />
                <datalist id="software-suggestions">
                  {availableSoftwareNames.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </div>

              {/* Vendor */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fabricante / Desenvolvedor <span className="text-rose-500">*</span>
                </label>
                <input
                  id="input-license-vendor"
                  type="text"
                  required
                  placeholder="Ex: Autodesk, Adobe Systems, win.rar GmbH"
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-3">
              {/* Edition */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Edição / Versão Contratada
                </label>
                <input
                  id="input-license-edition"
                  type="text"
                  placeholder="Ex: 2026 Commercial, Professional, Standard"
                  value={edition}
                  onChange={(e) => setEdition(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                />
              </div>

              {/* Version Coverage */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cobertura de Versões
                </label>
                <input
                  id="input-license-version-coverage"
                  type="text"
                  placeholder="Ex: Todas as versões permitidas pelo contrato"
                  value={versionCoverage}
                  onChange={(e) => setVersionCoverage(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Quantidade & Controle de Assentos */}
          <div className="bg-slate-50 p-4 rounded border border-slate-200 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              2. Quantidade & Regras de Assentos
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* Total Seats */}
              <div>
                <label className="block text-xs font-semibold text-slate-900 mb-1">
                  Quantidade de Licenças <span className="text-rose-500">*</span>
                </label>
                <input
                  id="input-license-total-seats"
                  type="number"
                  min="0"
                  required
                  value={totalSeats}
                  onChange={(e) => setTotalSeats(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-full text-xs font-bold text-slate-900 px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none bg-white"
                />
                <p className="text-[11px] text-slate-500 mt-1">Limite de computadores autorizados</p>
              </div>

              {/* Control Type */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tipo de Controle
                </label>
                <select
                  id="select-license-type"
                  value={licenseType}
                  onChange={(e) => setLicenseType(e.target.value as LicenseControlType)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none bg-white font-medium text-slate-800"
                >
                  <option value="QUANTITY">Controle por Quantidade (Pool)</option>
                  <option value="INDIVIDUAL_KEYS">Chaves Individuais / Nomeadas</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1">Modalidade de vinculação</p>
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Operacional
                </label>
                <select
                  id="select-license-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none bg-white font-medium text-slate-800"
                >
                  <option value="ACTIVE">Ativa (Válida)</option>
                  <option value="INACTIVE">Inativa / Suspensa</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1">Vigência contratual</p>
              </div>
            </div>
          </div>

          {/* Section 3: Dados Fiscais e Contratuais */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              3. Dados Fiscais, Comprovação & Contrato
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* NF Number */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nº da Nota Fiscal (NF-e)
                </label>
                <div className="relative">
                  <FileText className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    id="input-license-invoice-number"
                    type="text"
                    placeholder="Ex: 000.124.580"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none font-mono"
                  />
                </div>
              </div>

              {/* NF Series */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Série da NF
                </label>
                <input
                  id="input-license-invoice-series"
                  type="text"
                  placeholder="Ex: 1, 001"
                  value={invoiceSeries}
                  onChange={(e) => setInvoiceSeries(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none font-mono"
                />
              </div>

              {/* Invoice Date */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Data de Emissão da NF
                </label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    id="input-license-invoice-date"
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-3">
              {/* Supplier */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fornecedor / Razão Social
                </label>
                <div className="relative">
                  <Building className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    id="input-license-supplier"
                    type="text"
                    placeholder="Ex: SoftwareOne, Brasoftware, Dell"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                  />
                </div>
              </div>

              {/* Purchase Order */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pedido de Compra / Pedido Interno
                </label>
                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    id="input-license-purchase-order"
                    type="text"
                    placeholder="Ex: PO-2026-884"
                    value={purchaseOrder}
                    onChange={(e) => setPurchaseOrder(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none font-mono"
                  />
                </div>
              </div>

              {/* Contract Number */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nº do Contrato / Termo
                </label>
                <input
                  id="input-license-contract"
                  type="text"
                  placeholder="Ex: CONTRATO-CORP-998"
                  value={contractNumber}
                  onChange={(e) => setContractNumber(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-3">
              {/* Serial / Key */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Serial / Chave / ID de Licenciamento
                </label>
                <input
                  id="input-license-serial"
                  type="text"
                  placeholder="Ex: 690-12345678 ou Volume License Key"
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none font-mono"
                />
              </div>

              {/* Acquisition Date */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Data de Aquisição
                </label>
                <input
                  id="input-license-acquisition-date"
                  type="date"
                  value={acquisitionDate}
                  onChange={(e) => setAcquisitionDate(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                />
              </div>

              {/* Expiration Date */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">Validade</label>
                  <label className="flex items-center space-x-1 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!hasExpiration}
                      onChange={(e) => {
                        setHasExpiration(!e.target.checked);
                        if (e.target.checked) setExpirationDate('');
                      }}
                      className="rounded text-[#0072BC]"
                    />
                    <span>Perpétua</span>
                  </label>
                </div>
                <input
                  id="input-license-expiration-date"
                  type="date"
                  disabled={!hasExpiration}
                  value={expirationDate}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  className={`w-full text-xs px-3 py-2 border rounded outline-none ${
                    !hasExpiration
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                      : 'border-slate-300 focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC]'
                  }`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-3">
              {/* Department */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Centro de Custo / Departamento
                </label>
                <input
                  id="input-license-dept"
                  type="text"
                  placeholder="Ex: TI Corporativa, Projetos, Engenharia"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                />
              </div>

              {/* Cost */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Valor Total do Contrato (R$)
                </label>
                <div className="relative">
                  <DollarSign className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    id="input-license-cost"
                    type="number"
                    step="0.01"
                    placeholder="0,00"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Anexos Documentais */}
          <div className="border border-slate-200 rounded p-4 space-y-3 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                <Paperclip className="w-3.5 h-3.5 text-[#0072BC]" />
                <span>4. Anexos de Comprovação ({documents.length})</span>
              </h4>
              <span className="text-[11px] text-slate-500">
                Formatos: PDF, Imagens (PNG/JPG), Planilhas (XLSX), DOCX
              </span>
            </div>

            {/* Staged Upload Box */}
            <div className="bg-white p-3.5 rounded border border-slate-200 space-y-3 shadow-2xs">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                {/* File picker */}
                <div className="sm:col-span-6">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Selecionar Arquivo
                  </label>
                  <label className="border border-dashed border-slate-300 hover:border-[#0072BC] rounded p-2 flex items-center justify-center space-x-2 cursor-pointer bg-slate-50 hover:bg-sky-50/30 transition-colors">
                    <Upload className="w-4 h-4 text-slate-400" />
                    <span className="text-xs text-slate-600 truncate">
                      {newDocName ? newDocName : 'Escolher arquivo local...'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls,.docx,.doc"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Doc Type */}
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Tipo do Documento
                  </label>
                  <select
                    value={newDocType}
                    onChange={(e) => setNewDocType(e.target.value as LicenseDocumentType)}
                    className="w-full text-xs px-2.5 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none bg-white font-medium"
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

                {/* Add Staged Button */}
                <div className="sm:col-span-2 flex items-end">
                  <button
                    type="button"
                    onClick={handleAddStagedDocument}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded transition-colors shadow-2xs"
                  >
                    + Anexar
                  </button>
                </div>
              </div>
            </div>

            {/* List of current documents */}
            {documents.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-2.5 bg-white rounded border border-slate-200 text-xs shadow-2xs"
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-[#0072BC] shrink-0" />
                      <div className="truncate">
                        <span className="font-semibold text-slate-900 truncate block">{doc.name}</span>
                        <div className="flex items-center space-x-2 text-[11px] text-slate-500">
                          <span className="font-medium text-[#0072BC] bg-sky-50 px-1.5 py-0.2 rounded border border-sky-100">
                            {doc.type}
                          </span>
                          <span>• {formatFileSize(doc.fileSize)}</span>
                          <span>• Anexado em: {doc.uploadDate}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveDocument(doc.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors shrink-0 ml-2"
                      title="Remover anexo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 5: Observações */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              5. Observações & Condições de Uso
            </label>
            <textarea
              id="textarea-license-notes"
              rows={2}
              placeholder="Ex: Suporte e manutenção anual contratados. Renovação automática com aviso de 60 dias."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] outline-none resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-2 shrink-0">
            <button
              type="button"
              id="btn-cancel-license-form"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3.5 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              id="btn-submit-license-form"
              disabled={isSubmitting}
              className="px-4 py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded shadow-2xs transition-colors flex items-center space-x-1.5 disabled:opacity-50"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Salvando...' : initialLicense ? 'Atualizar Licença' : 'Salvar Licença'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

