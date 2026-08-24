import React, { useState, useEffect } from 'react';
import { X, Key, Laptop, Tag, MapPin, User, FileText, Check, AlertCircle } from 'lucide-react';
import { SoftwareLicense, DetectedComputerAssignment } from '../types';
import { BindComputerOptions } from '../services/databaseService';

export interface LicenseBindModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'bind' | 'edit';
  softwareName: string;
  licenses: SoftwareLicense[];
  availableComputers?: string[]; // computers detected in OCS to suggest
  initialData?: {
    licenseId?: string;
    assignmentId?: string;
    computerName?: string;
    assetTag?: string;
    location?: string;
    responsibleUser?: string;
    notes?: string;
  };
  onSaveBind: (licenseId: string, options: BindComputerOptions) => Promise<void>;
  onSaveEdit?: (
    licenseId: string,
    assignmentId: string,
    data: { assetTag?: string; location?: string; responsibleUser?: string; notes?: string }
  ) => Promise<void>;
}

export const LicenseBindModal: React.FC<LicenseBindModalProps> = ({
  isOpen,
  onClose,
  mode,
  softwareName,
  licenses,
  availableComputers = [],
  initialData,
  onSaveBind,
  onSaveEdit,
}) => {
  const [selectedLicenseId, setSelectedLicenseId] = useState<string>('');
  const [computerName, setComputerName] = useState<string>('');
  const [assetTag, setAssetTag] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [responsibleUser, setResponsibleUser] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      if (initialData) {
        setSelectedLicenseId(initialData.licenseId || licenses[0]?.id || '');
        setComputerName(initialData.computerName || '');
        setAssetTag(initialData.assetTag || '');
        setLocation(initialData.location || '');
        setResponsibleUser(initialData.responsibleUser || '');
        setNotes(initialData.notes || '');
      } else {
        setSelectedLicenseId(licenses[0]?.id || '');
        setComputerName('');
        setAssetTag('');
        setLocation('');
        setResponsibleUser('');
        setNotes('');
      }
    }
  }, [isOpen, initialData, licenses]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanComp = computerName.trim();
    if (!cleanComp) {
      setErrorMessage('Por favor, informe ou selecione o nome do computador.');
      return;
    }

    if (!selectedLicenseId) {
      setErrorMessage('Por favor, selecione uma licença contratada.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'edit' && initialData?.assignmentId && onSaveEdit) {
        await onSaveEdit(selectedLicenseId, initialData.assignmentId, {
          assetTag: assetTag.trim(),
          location: location.trim(),
          responsibleUser: responsibleUser.trim(),
          notes: notes.trim(),
        });
      } else {
        await onSaveBind(selectedLicenseId, {
          computerName: cleanComp,
          assetTag: assetTag.trim(),
          location: location.trim(),
          responsibleUser: responsibleUser.trim(),
          notes: notes.trim(),
          user: 'Gestor SAM',
        });
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Erro ao processar o vínculo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentLicense = licenses.find((l) => l.id === selectedLicenseId) || licenses[0];

  return (
    <div
      id="modal-license-bind-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b1f33]/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
    >
      <div
        id="modal-license-bind-dialog"
        className="bg-white rounded-lg shadow-xl max-w-xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-700/60 flex items-center justify-between bg-[#0b1f33] text-white">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded bg-[#0072BC] text-white flex items-center justify-center">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <h2 id="modal-bind-title" className="text-base font-semibold text-white">
                {mode === 'edit' ? 'Editar Vínculo de Licença' : 'Vincular Computador à Licença'}
              </h2>
              <p className="text-xs text-slate-300">
                Software: <span className="font-semibold text-white">{softwareName}</span>
              </p>
            </div>
          </div>
          <button
            id="btn-close-bind-modal"
            onClick={onClose}
            className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded flex items-center space-x-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* License Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center space-x-1.5">
              <Key className="w-3.5 h-3.5 text-[#0072BC]" />
              <span>Licença / Contrato</span>
            </label>
            {licenses.length === 1 ? (
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded text-xs font-mono text-slate-800 flex items-center justify-between">
                <span className="font-semibold text-[#0072BC]">{currentLicense?.licenseCode}</span>
                <span className="text-slate-600 font-sans">
                  {currentLicense?.edition || currentLicense?.softwareName} • {currentLicense?.totalSeats} assentos
                </span>
              </div>
            ) : (
              <select
                id="select-bind-license"
                value={selectedLicenseId}
                disabled={mode === 'edit'}
                onChange={(e) => setSelectedLicenseId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded bg-white outline-none focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] disabled:bg-slate-100 font-medium text-slate-800"
              >
                {licenses.map((lic) => (
                  <option key={lic.id} value={lic.id}>
                    {lic.licenseCode} - {lic.edition || lic.softwareName} ({lic.totalSeats} assentos)
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Computer Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center space-x-1.5">
              <Laptop className="w-3.5 h-3.5 text-[#0072BC]" />
              <span>Nome do Computador *</span>
            </label>
            <input
              id="input-bind-computer-name"
              type="text"
              list="suggested-computers-list"
              disabled={mode === 'edit'}
              placeholder="Ex: PC-ENGENHARIA-01, NOTE-DIRETORIA..."
              value={computerName}
              onChange={(e) => setComputerName(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded outline-none focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] disabled:bg-slate-100 disabled:text-slate-600"
              required
            />
            <datalist id="suggested-computers-list">
              {availableComputers.map((comp) => (
                <option key={comp} value={comp} />
              ))}
            </datalist>
            <p className="text-[11px] text-slate-500 mt-1">
              {mode === 'edit'
                ? 'O computador vinculado não pode ser alterado diretamente na edição patrimonial.'
                : 'Selecione um computador detectado no OCS ou digite o nome de uma estação manual.'}
            </p>
          </div>

          {/* Patrimonial Metadata Section */}
          <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Plaqueta Patrimonial */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center space-x-1.5">
                <Tag className="w-3.5 h-3.5 text-slate-500" />
                <span>Plaqueta Patrimonial</span>
              </label>
              <input
                id="input-bind-asset-tag"
                type="text"
                placeholder="Ex: PAT-001234, 108942..."
                value={assetTag}
                onChange={(e) => setAssetTag(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded outline-none focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC]"
              />
            </div>

            {/* Usuário / Responsável */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center space-x-1.5">
                <User className="w-3.5 h-3.5 text-slate-500" />
                <span>Usuário / Responsável</span>
              </label>
              <input
                id="input-bind-responsible-user"
                type="text"
                placeholder="Ex: João da Silva, Maria Santos..."
                value={responsibleUser}
                onChange={(e) => setResponsibleUser(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded outline-none focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC]"
              />
            </div>
          </div>

          {/* Localização */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              <span>Localização Física / Setor</span>
            </label>
            <input
              id="input-bind-location"
              type="text"
              list="location-suggestions"
              placeholder="Ex: Prédio 1 - Sala 203, Laboratório de Engenharia, Financeiro..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded outline-none focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC]"
            />
            <datalist id="location-suggestions">
              <option value="Laboratório de Engenharia" />
              <option value="Prédio 1 - Sala 203" />
              <option value="Prédio Central - 3º Andar" />
              <option value="Departamento Financeiro" />
              <option value="Recursos Humanos (RH)" />
              <option value="TI e Infraestrutura" />
              <option value="Diretoria Executiva" />
              <option value="Setor Jurídico" />
            </datalist>
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center space-x-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>Observações de Utilização</span>
            </label>
            <textarea
              id="textarea-bind-notes"
              rows={2}
              placeholder="Ex: Equipamento utilizado em projetos de modelagem 3D pelo setor de Engenharia."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded outline-none focus:ring-1 focus:ring-[#0072BC] focus:border-[#0072BC] resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-2">
            <button
              type="button"
              id="btn-cancel-bind"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              id="btn-submit-bind"
              disabled={isSubmitting || !computerName.trim()}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0072BC] hover:bg-[#005a96] disabled:opacity-50 rounded shadow-2xs flex items-center space-x-1.5 transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {isSubmitting
                  ? 'Salvando...'
                  : mode === 'edit'
                  ? 'Salvar Alterações'
                  : 'Vincular Licença'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
