export type ExactClassification =
  | 'VERIFICAR_LICENCA'
  | 'LICENCA_EMPRESA'
  | 'SOFTWARE_GRATUITO'
  | 'FORA_DO_ESCOPO'
  | 'MICROSOFT';

export type KnowledgeBaseOrigin =
  | 'BASE_INICIAL'
  | 'MANUAL'
  | 'AUTOMATICA'
  | 'REGRA_EMPRESA'
  | 'IMPORTACAO';

export type ClassificationOrigin = KnowledgeBaseOrigin | 'MANUAL' | 'AUTOMATICA';

export type SoftwareType =
  | 'Aplicativo'
  | 'Componente'
  | 'Driver'
  | 'Runtime'
  | 'Biblioteca'
  | 'Atualizador'
  | 'Plugin'
  | 'Serviço'
  | 'Aplicativo Comercial'
  | 'Ferramenta de Desenvolvimento'
  | 'Utilitário / Freeware'
  | 'Driver / Hardware'
  | 'Componente / Runtime'
  | 'Navegador Web'
  | 'Comunicação e Colaboração'
  | 'Segurança e Antivírus'
  | 'Produtividade de Escritório'
  | 'Design e Multimídia'
  | 'Sistema Operacional'
  | 'Outro';

export type RecognitionStatus =
  | 'RECONHECIDO_USER'
  | 'RECONHECIDO_BASE_PREVIA'
  | 'RECONHECIDO_AUTOMATICO'
  | 'NAO_RECONHECIDO'
  | 'AUTOMATIC_RULE'
  | 'NEW_SOFTWARE'
  | 'MICROSOFT_IGNORED';

export type WorkflowStatus =
  | 'PENDING_REVIEW'
  | 'COMMERCIAL_APPROVED'
  | 'FREEWARE_APPROVED'
  | 'OUT_OF_SCOPE'
  | 'IGNORED_MICROSOFT';

export type ConfidenceLevel = 'ALTA' | 'MEDIA' | 'BAIXA' | 'Alta' | 'Média' | 'Baixa';

export type SuggestedAction =
  | 'Nenhuma ação necessária'
  | 'Verificar licença'
  | 'Solicitar comprovação de licença'
  | 'Solicitar autorização ao gestor'
  | 'Avaliar desinstalação'
  | 'Verificar manualmente';

export interface ClassificationHistoryEntry {
  id: string;
  date: string;
  timestamp: string;
  fromClassification?: ExactClassification | string;
  toClassification: ExactClassification;
  user: string;
  notes?: string;
  source?: string;
  origin?: KnowledgeBaseOrigin | string;
}

export interface SoftwareDatabaseEntry {
  id: string;
  vendor: string;
  normalizedName: string;
  aliases?: string[];
  rawNamePattern?: string;
  category: string;
  softwareType?: SoftwareType;
  classification: ExactClassification;
  origin: KnowledgeBaseOrigin;
  confidence?: ConfidenceLevel;
  reason?: string;
  source?: string;
  notes?: string;
  user?: string;
  version?: string;
  edition?: string;
  createdAt: string;
  updatedAt: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  history: ClassificationHistoryEntry[];
}

export interface CorporateRule {
  id: string;
  vendorPattern: string;
  classification: ExactClassification;
  softwareType?: SoftwareType;
  reason: string;
  source?: string;
  isActive: boolean;
  user?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SoftwareItem {
  id: string;
  rawName: string;
  rawVendor?: string;
  rawVersion?: string;
  rawComputer?: string;
  normalizedName: string;
  vendor: string;
  version: string;
  edition?: string;
  architecture?: string;
  softwareType: SoftwareType;
  category: string;
  classification: ExactClassification;
  origin: ClassificationOrigin;
  recognitionStatus: RecognitionStatus;
  isNewSoftware: boolean;
  confidence: ConfidenceLevel;
  reason: string;
  observation: string;
  suggestedAction: SuggestedAction;
  sourceRef?: string;
  workflowStatus?: WorkflowStatus;
  databaseEntryId?: string;
  databaseHistory?: ClassificationHistoryEntry[];
  licenseNotes?: string;
  notes?: string;
  classificationDate?: string;
  lastClassificationUser?: string;
  computerCount?: number;
  computerNames?: string[];
  analyzedAt: string;
}

export interface GroupedSoftwareItem {
  normalizedName: string;
  vendor: string;
  category: string;
  softwareType: SoftwareType;
  classification: ExactClassification;
  origin: ClassificationOrigin;
  recognitionStatus: RecognitionStatus;
  isNewSoftware: boolean;
  confidence: ConfidenceLevel;
  reason: string;
  observation: string;
  suggestedAction: SuggestedAction;
  sourceRef?: string;
  workflowStatus?: WorkflowStatus;
  databaseEntryId?: string;
  databaseHistory?: ClassificationHistoryEntry[];
  licenseNotes?: string;
  notes?: string;
  classificationDate?: string;
  lastClassificationUser?: string;
  totalInstallations: number;
  distinctVersions: string[];
  rawNames: string[];
  rawVendors: string[];
  rawComputers: string[];
  items: SoftwareItem[];
}

export interface KnowledgeBaseRule {
  id: string;
  matchPattern: string;
  matchType: 'exact' | 'contains' | 'regex';
  normalizedName: string;
  vendor: string;
  category: string;
  softwareType?: SoftwareType;
  classification: ExactClassification;
  confidence: ConfidenceLevel;
  reason: string;
  observation: string;
  suggestedAction: SuggestedAction;
  sourceRef?: string;
  commercialAlternative?: string;
  freeAlternative?: string;
  updatedAt: string;
}

export interface AuditSummary {
  total: number;
  microsoft: number;
  softwareGratuito: number;
  licencaEmpresa: number;
  verificarLicenca: number;
  manualCount: number;
  newSoftwaresCount: number;
  actionRequiredCount: number;
}

// =========================================================================
// Software License Management Types (Gestão de Licenças Corporativas)
// =========================================================================

export type LicenseStatus =
  | 'SEM_LICENCA'
  | 'DISPONIVEL'
  | 'LIMITE_ATINGIDO'
  | 'EXCEDENTE'
  | 'EXPIRADA';

export type LicenseControlType = 'QUANTITY' | 'INDIVIDUAL_KEYS';

export type LicenseHistoryAction =
  | 'CREATED'
  | 'UPDATED'
  | 'BIND_COMPUTER'
  | 'UNBIND_COMPUTER'
  | 'QUANTITY_CHANGED'
  | 'DOCUMENT_ADDED'
  | 'DOCUMENT_REMOVED'
  | 'EXPIRED'
  | 'REACTIVATED'
  | 'DELETED';

export type LicenseDocumentType =
  | 'NOTA_FISCAL'
  | 'CONTRATO'
  | 'PEDIDO_COMPRA'
  | 'CERTIFICADO'
  | 'COMPROVANTE'
  | 'RENOVACAO'
  | 'OUTROS';

export type LicenseDocumentStatus =
  | 'OK'
  | 'PENDENTE'
  | 'SEM_DOCUMENTACAO';

export interface LicenseDocument {
  id: string;
  name: string;
  type: LicenseDocumentType;
  uploadDate: string;
  fileSize: number;
  mimeType?: string;
  dataUrl?: string;
  notes?: string;
}

export interface LicenseHistoryEntry {
  id: string;
  date: string;
  timestamp: string;
  action: LicenseHistoryAction;
  description: string;
  user: string;
  computerName?: string;
  assetTag?: string;
  location?: string;
  responsibleUser?: string;
  details?: string;
}

export interface IndividualLicenseSeat {
  id: string;
  seatNumber: string;
  serial?: string;
  assignedComputer?: string;
  assignedAt?: string;
  notes?: string;
}

export interface LicenseAssignment {
  id: string;
  licenseId: string;
  licenseCode?: string;
  computerName: string;
  assetTag?: string;
  location?: string;
  responsibleUser?: string;
  notes?: string;
  assignedAt: string;
  unassignedAt?: string;
  status: 'ACTIVE' | 'INACTIVE';
  unassignReason?: string;
  seatNumber?: string;
}

export interface SoftwareLicense {
  id: string;
  licenseCode: string;
  softwareName: string;
  vendor: string;
  edition?: string;
  versionCoverage?: string;
  licenseType: LicenseControlType;
  totalSeats: number;
  // Fiscal & Contractual documentation
  invoiceNumber?: string;
  invoiceSeries?: string;
  invoiceDate?: string;
  supplier?: string;
  purchaseOrder?: string;
  cost?: number;
  contractNumber?: string;
  serialNumber?: string;
  acquisitionDate: string;
  expirationDate?: string | null;
  documents?: LicenseDocument[];
  documentStatus?: LicenseDocumentStatus;
  // Assignments
  assignedComputers: string[];
  assignments?: LicenseAssignment[];
  individualSeats?: IndividualLicenseSeat[];
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED';
  notes?: string;
  department?: string;
  user?: string;
  createdAt: string;
  updatedAt: string;
  history: LicenseHistoryEntry[];
}

export interface DetectedComputerAssignment {
  computerName: string;
  softwareName: string;
  version?: string;
  isLicensed: boolean;
  assignedLicenseId?: string;
  assignedLicenseCode?: string;
  assignmentId?: string;
  assetTag?: string;
  location?: string;
  responsibleUser?: string;
  assignmentNotes?: string;
  assignedAt?: string;
  seatNumber?: string;
  manualBind?: boolean;
}

export interface SoftwareLicenseSummary {
  softwareName: string;
  vendor: string;
  category: string;
  totalAcquired: number;
  totalInUse: number;
  totalAvailable: number;
  totalDetected: number;
  excess: number;
  status: LicenseStatus;
  documentStatus: LicenseDocumentStatus;
  licenses: SoftwareLicense[];
  assignedComputers: string[];
  detectedComputers: DetectedComputerAssignment[];
  notes?: string;
}

export interface GlobalLicenseStats {
  totalLicenses: number;
  inUseLicenses: number;
  availableLicenses: number;
  excessLicenses: number;
  problemSoftwares: number;
  totalSoftwaresMonitored: number;
  expiredLicenses: number;
  pendingDocumentsCount: number;
}

