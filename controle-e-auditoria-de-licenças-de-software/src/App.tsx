import React, { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import {
  AuditSummary,
  ExactClassification,
  ClassificationOrigin,
  GroupedSoftwareItem,
  SoftwareItem,
  SoftwareDatabaseEntry,
  CorporateRule,
  SoftwareLicense,
  SoftwareLicenseSummary,
} from './types';
import { classifySoftware, groupSoftwareList } from './utils/classifier';
import { parseOcsInput } from './utils/normalizer';
import { analyzeWithGemini } from './services/aiService';
import { databaseService } from './services/databaseService';
import { Navbar } from './components/Navbar';
import { InputSection } from './components/InputSection';
import { SummaryDashboard } from './components/SummaryDashboard';
import { FilterBar } from './components/FilterBar';
import { SoftwareTable } from './components/SoftwareTable';
import { SoftwareDetailModal } from './components/SoftwareDetailModal';

const SoftwareDatabaseModal = lazy(() => import('./components/SoftwareDatabaseModal').then((module) => ({ default: module.SoftwareDatabaseModal })));
const PolicyGuideModal = lazy(() => import('./components/PolicyGuideModal').then((module) => ({ default: module.PolicyGuideModal })));
const LicensesView = lazy(() => import('./components/LicensesView').then((module) => ({ default: module.LicensesView })));
const LicenseFormModal = lazy(() => import('./components/LicenseFormModal').then((module) => ({ default: module.LicenseFormModal })));
const LicenseDetailModal = lazy(() => import('./components/LicenseDetailModal').then((module) => ({ default: module.LicenseDetailModal })));
const ExecutiveDashboardView = lazy(() => import('./components/ExecutiveDashboardView').then((module) => ({ default: module.ExecutiveDashboardView })));

const INITIAL_DEFAULT_OCS_DATA = `AutoCAD 2025\tAutodesk\t2025.0\tPC-ENG-01
AutoCAD 2025\tAutodesk\t2025.0\tPC-ENG-02
AutoCAD 2025\tAutodesk\t2025.0\tPC-ENG-03
AutoCAD 2025\tAutodesk\t2025.0\tPC-ENG-04
AutoCAD 2025\tAutodesk\t2025.0\tPC-ENG-05
AutoCAD 2025\tAutodesk\t2025.0\tPC-ENG-06
Adobe Acrobat Pro 2024\tAdobe\t24.1\tPC-ADM-01
Adobe Acrobat Pro 2024\tAdobe\t24.1\tPC-ADM-02
Adobe Acrobat Pro 2024\tAdobe\t24.1\tPC-ADM-03
Adobe Acrobat Pro 2024\tAdobe\t24.1\tPC-ADM-04
Adobe Acrobat Pro 2024\tAdobe\t24.1\tPC-FIN-01
SketchUp Pro 2025\tTrimble\t25.0\tPC-PROJ-01
SketchUp Pro 2025\tTrimble\t25.0\tPC-PROJ-02
SketchUp Pro 2025\tTrimble\t25.0\tPC-PROJ-03
SketchUp Pro 2025\tTrimble\t25.0\tPC-PROJ-04
CorelDRAW Graphics Suite 2024\tCorel\t24.0\tPC-MKT-01
CorelDRAW Graphics Suite 2024\tCorel\t24.0\tPC-MKT-02
Microsoft Visual Studio 2022\tMicrosoft\t17.8\tPC-DEV-01
Microsoft Visual Studio 2022\tMicrosoft\t17.8\tPC-DEV-02
WinRAR 6.24 (64-bit)\trarlab\t6.24\tPC-ADM-01
WinRAR 6.24 (64-bit)\trarlab\t6.24\tPC-ENG-01
WinRAR 6.24 (64-bit)\trarlab\t6.24\tPC-LAB-01
TeamViewer 15.50\tTeamViewer\t15.50\tPC-TI-01
TeamViewer 15.50\tTeamViewer\t15.50\tPC-TI-02
VLC Media Player\tVideoLAN\t3.0.20\tPC-ADM-01
VLC Media Player\tVideoLAN\t3.0.20\tPC-ADM-02
7-Zip 23.01 (x64)\tIgor Pavlov\t23.01\tPC-ENG-01
7-Zip 23.01 (x64)\tIgor Pavlov\t23.01\tPC-FIN-01
Google Chrome\tGoogle LLC\t122.0\tPC-ADM-01
Google Chrome\tGoogle LLC\t122.0\tPC-ENG-01
Google Chrome\tGoogle LLC\t122.0\tPC-FIN-01
Microsoft 365 Apps for enterprise\tMicrosoft\t16.0\tPC-ADM-01
Microsoft 365 Apps for enterprise\tMicrosoft\t16.0\tPC-ADM-02
Microsoft 365 Apps for enterprise\tMicrosoft\t16.0\tPC-ENG-01
Microsoft Teams\tMicrosoft\t24033\tPC-ADM-01
Microsoft Edge\tMicrosoft\t122.0\tPC-ADM-01`;

// Example inventory is kept only for demonstration; new installations start empty.
const START_WITH_SAMPLE_INVENTORY = false;

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'audit' | 'licenses' | 'kb' | 'guide'>('dashboard');
  const [databaseEntries, setDatabaseEntries] = useState<SoftwareDatabaseEntry[]>([]);
  const [corporateRules, setCorporateRules] = useState<CorporateRule[]>([]);
  const [licenses, setLicenses] = useState<SoftwareLicense[]>([]);
  const [items, setItems] = useState<SoftwareItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isAiAnalyzing, setIsAiAnalyzing] = useState<boolean>(false);
  const [lastAnalyzedRawText, setLastAnalyzedRawText] = useState<string>('');

  // Filter States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedClassification, setSelectedClassification] = useState<ExactClassification | 'ALL'>('ALL');
  const [selectedOrigin, setSelectedOrigin] = useState<ClassificationOrigin | 'ALL'>('ALL');
  const [selectedVendor, setSelectedVendor] = useState<string>('ALL');
  const [selectedSoftwareType, setSelectedSoftwareType] = useState<string>('ALL');
  const [isNewOnlyActive, setIsNewOnlyActive] = useState<boolean>(false);
  const [onlyRequiredActive, setOnlyRequiredActive] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'grouped' | 'individual'>('grouped');

  // Modals
  const [isGuideModalOpen, setIsGuideModalOpen] = useState<boolean>(false);
  const [detailModalItem, setDetailModalItem] = useState<SoftwareItem | GroupedSoftwareItem | null>(null);

  // License Modals
  const [isLicenseFormOpen, setIsLicenseFormOpen] = useState<boolean>(false);
  const [isLicenseDetailOpen, setIsLicenseDetailOpen] = useState<boolean>(false);
  const [activeLicenseForEdit, setActiveLicenseForEdit] = useState<SoftwareLicense | null>(null);
  const [selectedSoftwareNameForDetail, setSelectedSoftwareNameForDetail] = useState<string | null>(null);
  const [defaultSoftwareNameForNewLicense, setDefaultSoftwareNameForNewLicense] = useState<string>('');

  // Initialize persistent database & licenses & initial sample data
  useEffect(() => {
    async function init() {
      const db = await databaseService.initDatabase();
      setDatabaseEntries(db);
      setCorporateRules(databaseService.getCorporateRules());
      const lic = await databaseService.fetchLicenses();
      setLicenses(lic);

      const initialInventory = START_WITH_SAMPLE_INVENTORY ? INITIAL_DEFAULT_OCS_DATA : '';
      const parsedEntries = parseOcsInput(initialInventory);
      const analyzed = parsedEntries.map((entry) =>
        classifySoftware(entry.name, entry.vendor, entry.version, entry.computer)
      );
      setItems(analyzed);
      setLastAnalyzedRawText(initialInventory);
    }
    init();
  }, []);

  // License Reconciliation
  const { summaries: licenseSummaries, globalStats: licenseGlobalStats } = useMemo(() => {
    return databaseService.calculateLicenseReconciliation(licenses, items);
  }, [licenses, items]);

  // Reactive active summary for detail modal (guarantees instant re-rendering on bind/unbind/update)
  const activeSummaryForDetail = useMemo(() => {
    if (!selectedSoftwareNameForDetail) return null;
    return (
      licenseSummaries.find(
        (s) => s.softwareName.toLowerCase() === selectedSoftwareNameForDetail.toLowerCase()
      ) || null
    );
  }, [licenseSummaries, selectedSoftwareNameForDetail]);

  // Process and analyze raw OCS input text
  const processAnalysis = (rawText: string) => {
    setIsAnalyzing(true);
    setLastAnalyzedRawText(rawText);

    setTimeout(() => {
      const parsedEntries = parseOcsInput(rawText);
      const analyzed = parsedEntries.map((entry) =>
        classifySoftware(entry.name, entry.vendor, entry.version, entry.computer)
      );
      setItems(analyzed);
      setIsAnalyzing(false);
    }, 120);
  };

  const handleClear = () => {
    setItems([]);
    setLastAnalyzedRawText('');
    setSearchQuery('');
    setSelectedClassification('ALL');
    setSelectedOrigin('ALL');
    setSelectedVendor('ALL');
    setSelectedSoftwareType('ALL');
    setIsNewOnlyActive(false);
    setOnlyRequiredActive(false);
  };

  // Re-run analysis on the current inventory when database changes
  const refreshCurrentInventory = () => {
    if (!lastAnalyzedRawText) return;
    const parsedEntries = parseOcsInput(lastAnalyzedRawText);
    const analyzed = parsedEntries.map((entry) =>
      classifySoftware(entry.name, entry.vendor, entry.version, entry.computer)
    );
    setItems(analyzed);
  };

  // Grouped items
  const groupedItems = useMemo(() => {
    return groupSoftwareList(items);
  }, [items]);

  // License Handlers
  const handleSaveLicense = async (
    licenseData: Omit<SoftwareLicense, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => {
    await databaseService.saveLicense(licenseData);
    const updated = databaseService.getLicenses();
    setLicenses(updated);
    setIsLicenseFormOpen(false);
    setActiveLicenseForEdit(null);
  };

  const handleDeleteLicense = async (licenseId: string) => {
    if (window.confirm('Tem certeza que deseja remover esta licença?')) {
      await databaseService.deleteLicense(licenseId);
      const updated = databaseService.getLicenses();
      setLicenses(updated);
    }
  };

  const handleBindComputer = async (
    licenseId: string,
    params: string | import('./services/databaseService').BindComputerOptions
  ) => {
    const updated = await databaseService.bindComputerToLicense(licenseId, params);
    setLicenses(updated);
  };

  const handleUpdateAssignment = async (
    licenseId: string,
    assignmentId: string,
    data: { assetTag?: string; location?: string; responsibleUser?: string; notes?: string }
  ) => {
    const updated = await databaseService.updateLicenseAssignment(licenseId, assignmentId, data);
    setLicenses(updated);
  };

  const handleUnbindComputer = async (
    licenseId: string,
    computerName: string,
    user: string = 'Gestor SAM',
    reason: string = 'Desvinculação manual'
  ) => {
    const updated = await databaseService.unbindComputerFromLicense(licenseId, computerName, user, reason);
    setLicenses(updated);
  };

  const handleAddLicenseDocument = async (
    licenseId: string,
    doc: {
      name: string;
      type?: import('./types').LicenseDocumentType;
      fileSize?: number;
      mimeType?: string;
      dataUrl?: string;
      notes?: string;
      user?: string;
    }
  ) => {
    const updated = await databaseService.addLicenseDocument(licenseId, doc);
    setLicenses(updated);
  };

  const handleDeleteLicenseDocument = async (licenseId: string, docId: string, user?: string) => {
    const updated = await databaseService.deleteLicenseDocument(licenseId, docId, user);
    setLicenses(updated);
  };

  const handleResetDefaultLicenses = async () => {
    if (window.confirm('Deseja restaurar as licenças de exemplo da empresa? As alterações personalizadas serão substituídas.')) {
      const reset = await databaseService.resetDefaultLicenses();
      setLicenses(reset);
    }
  };

  const handleOpenAddLicenseForSoftware = (softwareName?: string, vendor?: string) => {
    setDefaultSoftwareNameForNewLicense(softwareName || '');
    setActiveLicenseForEdit(null);
    setIsLicenseFormOpen(true);
  };

  const handleOpenEditLicense = (license: SoftwareLicense) => {
    setActiveLicenseForEdit(license);
    setDefaultSoftwareNameForNewLicense(license.softwareName);
    setIsLicenseFormOpen(true);
  };

  const handleOpenDetailModalForSummary = (summary: SoftwareLicenseSummary) => {
    setSelectedSoftwareNameForDetail(summary.softwareName);
    setIsLicenseDetailOpen(true);
  };

  // Compute Summary Metrics
  const summary: AuditSummary = useMemo(() => {
    let microsoft = 0;
    let softwareGratuito = 0;
    let licencaEmpresa = 0;
    let verificarLicenca = 0;
    let manualCount = 0;

    for (const item of items) {
      if (item.origin === 'MANUAL') {
        manualCount++;
      }
      switch (item.classification) {
        case 'MICROSOFT':
          microsoft++;
          break;
        case 'SOFTWARE_GRATUITO':
          softwareGratuito++;
          break;
        case 'LICENCA_EMPRESA':
          licencaEmpresa++;
          break;
        case 'VERIFICAR_LICENCA':
          verificarLicenca++;
          break;
      }
    }

    return {
      total: items.length,
      microsoft,
      softwareGratuito,
      licencaEmpresa,
      verificarLicenca,
      manualCount,
      actionRequiredCount: verificarLicenca,
    };
  }, [items]);

  // Available Vendors
  const availableVendors = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.vendor && item.vendor !== 'Desconhecido / Não informado') {
        set.add(item.vendor);
      }
    }
    return Array.from(set).sort();
  }, [items]);

  // Available Software Types
  const availableSoftwareTypes = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.softwareType) {
        set.add(item.softwareType);
      }
    }
    return Array.from(set).sort();
  }, [items]);

  // Count of new softwares
  const newSoftwaresCount = useMemo(() => {
    if (viewMode === 'grouped') {
      return groupedItems.filter((g) => g.isNewSoftware).length;
    }
    return items.filter((i) => i.isNewSoftware).length;
  }, [items, groupedItems, viewMode]);

  // Unknown count for AI analysis
  const unknownItems = useMemo(() => {
    return items.filter((i) => i.classification === 'VERIFICAR_LICENCA' && i.origin === 'AUTOMATICA');
  }, [items]);

  // Filtered Grouped Items
  const filteredGroupedItems = useMemo(() => {
    return groupedItems.filter((g) => {
      // 1. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = g.normalizedName.toLowerCase().includes(q);
        const matchRaw = g.rawNames.some((r) => r.toLowerCase().includes(q));
        const matchVendor = g.vendor.toLowerCase().includes(q);
        const matchType = (g.softwareType || '').toLowerCase().includes(q);
        const matchVer = g.distinctVersions.some((v) => v.toLowerCase().includes(q));
        if (!matchName && !matchRaw && !matchVendor && !matchType && !matchVer) return false;
      }

      // 2. Only Required (Verificar Licença)
      if (onlyRequiredActive && g.classification !== 'VERIFICAR_LICENCA') {
        return false;
      }

      // 3. New Software only
      if (isNewOnlyActive && !g.isNewSoftware) {
        return false;
      }

      // 4. Classification Filter
      if (selectedClassification !== 'ALL' && g.classification !== selectedClassification) {
        return false;
      }

      // 5. Origin Filter
      if (selectedOrigin !== 'ALL' && g.origin !== selectedOrigin) {
        return false;
      }

      // 6. Software Type Filter
      if (selectedSoftwareType !== 'ALL' && g.softwareType !== selectedSoftwareType) {
        return false;
      }

      // 7. Vendor Filter
      if (selectedVendor !== 'ALL' && g.vendor !== selectedVendor) {
        return false;
      }

      return true;
    });
  }, [
    groupedItems,
    searchQuery,
    onlyRequiredActive,
    isNewOnlyActive,
    selectedClassification,
    selectedOrigin,
    selectedSoftwareType,
    selectedVendor,
  ]);

  // Filtered Individual Items
  const filteredIndividualItems = useMemo(() => {
    return items.filter((i) => {
      // 1. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = i.normalizedName.toLowerCase().includes(q);
        const matchRaw = i.rawName.toLowerCase().includes(q);
        const matchVendor = i.vendor.toLowerCase().includes(q);
        const matchType = (i.softwareType || '').toLowerCase().includes(q);
        const matchVer = i.version.toLowerCase().includes(q);
        const matchComp = (i.rawComputer || '').toLowerCase().includes(q);
        if (!matchName && !matchRaw && !matchVendor && !matchType && !matchVer && !matchComp) return false;
      }

      // 2. Only Required (Verificar Licença)
      if (onlyRequiredActive && i.classification !== 'VERIFICAR_LICENCA') {
        return false;
      }

      // 3. New Software only
      if (isNewOnlyActive && !i.isNewSoftware) {
        return false;
      }

      // 4. Classification Filter
      if (selectedClassification !== 'ALL' && i.classification !== selectedClassification) {
        return false;
      }

      // 5. Origin Filter
      if (selectedOrigin !== 'ALL' && i.origin !== selectedOrigin) {
        return false;
      }

      // 6. Software Type Filter
      if (selectedSoftwareType !== 'ALL' && i.softwareType !== selectedSoftwareType) {
        return false;
      }

      // 7. Vendor Filter
      if (selectedVendor !== 'ALL' && i.vendor !== selectedVendor) {
        return false;
      }

      return true;
    });
  }, [
    items,
    searchQuery,
    onlyRequiredActive,
    isNewOnlyActive,
    selectedClassification,
    selectedOrigin,
    selectedSoftwareType,
    selectedVendor,
  ]);

  // Toggle "Verificar licença" filter
  const handleToggleOnlyRequired = () => {
    setOnlyRequiredActive((prev) => !prev);
    if (!onlyRequiredActive) {
      setSelectedClassification('ALL');
    }
  };

  // Toggle "Novos Softwares" filter
  const handleToggleIsNewOnly = () => {
    setIsNewOnlyActive((prev) => !prev);
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedClassification('ALL');
    setSelectedOrigin('ALL');
    setSelectedVendor('ALL');
    setSelectedSoftwareType('ALL');
    setIsNewOnlyActive(false);
    setOnlyRequiredActive(false);
  };

  // Export handlers
  const handleExportExcel = async () => {
    if (items.length === 0) return;
    const { exportToExcel } = await import('./utils/exportUtils');
    exportToExcel(filteredIndividualItems, filteredGroupedItems);
  };

  const handleExportCsv = async () => {
    if (items.length === 0) return;
    const { exportGroupedToCsv, exportToCsv } = await import('./utils/exportUtils');
    if (viewMode === 'grouped') {
      exportGroupedToCsv(filteredGroupedItems);
    } else {
      exportToCsv(filteredIndividualItems);
    }
  };

  // Update classification single item and save permanently
  const handleUpdateClassification = async (
    targetItem: SoftwareItem | GroupedSoftwareItem,
    newClassification: ExactClassification,
    notes?: string,
    user: string = 'Responsável TI'
  ) => {
    const rawPattern = 'rawNames' in targetItem ? targetItem.rawNames[0] : targetItem.rawName;

    await databaseService.saveClassification(
      targetItem.normalizedName,
      newClassification,
      notes || targetItem.licenseNotes,
      user,
      targetItem.vendor,
      targetItem.category,
      rawPattern
    );

    // Refresh database list and current inventory
    const updatedDb = databaseService.getAll();
    setDatabaseEntries(updatedDb);
    refreshCurrentInventory();
  };

  // Batch update classification
  const handleBatchClassify = async (
    targetItems: (SoftwareItem | GroupedSoftwareItem)[],
    newClassification: ExactClassification,
    notes?: string,
    user: string = 'Responsável TI'
  ) => {
    const itemsToClassify = targetItems.map((item) => ({
      normalizedName: item.normalizedName,
      classification: newClassification,
      vendor: item.vendor,
      category: item.category,
      rawNamePattern: 'rawNames' in item ? item.rawNames[0] : item.rawName,
      notes: notes || item.licenseNotes,
      user,
    }));

    await databaseService.batchClassify(itemsToClassify);
    const updatedDb = databaseService.getAll();
    setDatabaseEntries(updatedDb);
    refreshCurrentInventory();
  };

  // Database CRUD Handlers for the Database Modal
  const handleSaveDatabaseEntry = async (entry: Partial<SoftwareDatabaseEntry>) => {
    const updatedDb = await databaseService.saveEntry(entry);
    setDatabaseEntries(updatedDb);
    refreshCurrentInventory();
  };

  const handleDeleteDatabaseEntry = async (id: string) => {
    const updatedDb = await databaseService.deleteEntry(id);
    setDatabaseEntries(updatedDb);
    refreshCurrentInventory();
  };

  const handleResetDatabaseDefault = async () => {
    await databaseService.resetToDefault();
    const updatedDb = databaseService.getAll();
    setDatabaseEntries(updatedDb);
    setCorporateRules(databaseService.getCorporateRules());
    refreshCurrentInventory();
  };

  const handleImportDatabaseEntries = async (
    entries: any[],
    strategy: 'IGNORE' | 'UPDATE' | 'KEEP' = 'UPDATE',
    user?: string
  ) => {
    const result = await databaseService.importEntries(entries, strategy, user);
    const updatedDb = databaseService.getAll();
    setDatabaseEntries(updatedDb);
    refreshCurrentInventory();
    return result;
  };

  const handleSaveCorporateRule = async (rule: Partial<CorporateRule>) => {
    await databaseService.saveCorporateRule(rule);
    setCorporateRules(databaseService.getCorporateRules());
    refreshCurrentInventory();
  };

  const handleDeleteCorporateRule = async (id: string) => {
    await databaseService.deleteCorporateRule(id);
    setCorporateRules(databaseService.getCorporateRules());
    refreshCurrentInventory();
  };

  // AI Analysis with Gemini
  const handleAnalyzeWithAi = async (targetItem: SoftwareItem | GroupedSoftwareItem) => {
    setIsAiAnalyzing(true);
    try {
      const results = await analyzeWithGemini([
        {
          rawName: targetItem.normalizedName,
          vendor: targetItem.vendor,
        },
      ]);

      if (results && results[0]) {
        const res = results[0];
        // Automatically save AI determination to database if suggested
        await databaseService.saveClassification(
          res.normalizedName || targetItem.normalizedName,
          res.classification,
          `Pesquisa IA: ${res.reason}`,
          'Gemini IA',
          res.vendor || targetItem.vendor,
          res.category || targetItem.category
        );

        const updatedDb = databaseService.getAll();
        setDatabaseEntries(updatedDb);
        refreshCurrentInventory();
        alert(`Análise com Gemini IA concluída para "${targetItem.normalizedName}" e registrada na base.`);
      }
    } catch (err: any) {
      alert(`Falha na consulta com IA: ${err.message || 'Erro de conexão'}`);
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  // AI Batch Analysis for all unknown items
  const handleAnalyzeUnknownsWithAi = async () => {
    if (unknownItems.length === 0) return;
    setIsAiAnalyzing(true);
    try {
      const payload = unknownItems.slice(0, 10).map((i) => ({
        rawName: i.normalizedName,
        vendor: i.vendor,
      }));

      const results = await analyzeWithGemini(payload);
      if (results && results.length > 0) {
        for (const res of results) {
          await databaseService.saveClassification(
            res.normalizedName,
            res.classification,
            `Pesquisa IA Gemini: ${res.reason}`,
            'Gemini IA',
            res.vendor,
            res.category
          );
        }
        const updatedDb = databaseService.getAll();
        setDatabaseEntries(updatedDb);
        refreshCurrentInventory();
        alert(`${results.length} software(s) analisado(s) com sucesso pelo Gemini IA e adicionados à base.`);
      }
    } catch (err: any) {
      alert(`Falha na pesquisa com IA: ${err.message || 'Erro de conexão'}`);
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center bg-slate-100 text-slate-600">Carregando módulo…</div>}>
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans selection:bg-emerald-200">
      {/* Top Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        databaseCount={databaseEntries.length}
        licensesCount={licenses.length}
        excessCount={licenseGlobalStats?.excessLicenses ?? 0}
        hasAnalyzedItems={items.length > 0}
        onExportExcel={handleExportExcel}
        onExportCsv={handleExportCsv}
        onOpenGuideModal={() => setIsGuideModalOpen(true)}
      />

      {/* Main Content Area */}
      {activeTab === 'dashboard' ? (
        <ExecutiveDashboardView
          items={items}
          groupedItems={groupedItems}
          licenses={licenses}
          licenseSummaries={licenseSummaries}
          globalStats={licenseGlobalStats}
          onNavigateToAudit={(classFilter, query) => {
            if (classFilter && classFilter !== 'ALL') {
              setSelectedClassification(classFilter);
            } else {
              setSelectedClassification('ALL');
            }
            if (query) {
              setSearchQuery(query);
            }
            setActiveTab('audit');
          }}
          onNavigateToLicenses={() => {
            setActiveTab('licenses');
          }}
          onOpenSoftwareDetail={(item) => setDetailModalItem(item)}
          onOpenLicenseDetail={(summary) => handleOpenDetailModalForSummary(summary)}
          onOpenAddLicense={handleOpenAddLicenseForSoftware}
        />
      ) : activeTab === 'licenses' ? (
        <LicensesView
          licenses={licenses}
          summaries={licenseSummaries}
          stats={licenseGlobalStats}
          globalStats={licenseGlobalStats}
          onOpenAddLicense={handleOpenAddLicenseForSoftware}
          onOpenEditLicense={handleOpenEditLicense}
          onDeleteLicense={handleDeleteLicense}
          onOpenDetailModal={handleOpenDetailModalForSummary}
          onResetDefaultLicenses={handleResetDefaultLicenses}
        />
      ) : activeTab === 'kb' ? (
        <SoftwareDatabaseModal
          embedded
          entries={databaseEntries}
          corporateRules={corporateRules}
          onClose={() => setActiveTab('audit')}
          onSaveEntry={handleSaveDatabaseEntry}
          onDeleteEntry={handleDeleteDatabaseEntry}
          onResetDefault={handleResetDatabaseDefault}
          onImportEntries={handleImportDatabaseEntries}
          onSaveCorporateRule={handleSaveCorporateRule}
          onDeleteCorporateRule={handleDeleteCorporateRule}
        />
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Input & Upload Section */}
          <InputSection
            onAnalyze={(text) => processAnalysis(text)}
            isAnalyzing={isAnalyzing}
            onClear={handleClear}
            totalAnalyzed={items.length}
          />

          {/* Executive Summary Dashboard */}
          <SummaryDashboard
            summary={summary}
            activeClassificationFilter={selectedClassification}
            onSelectFilter={(c) => {
              setSelectedClassification(c);
              setOnlyRequiredActive(false);
              setIsNewOnlyActive(false);
            }}
            onlyRequiredActive={onlyRequiredActive}
            onToggleOnlyRequired={handleToggleOnlyRequired}
            newSoftwaresCount={newSoftwaresCount}
            isNewOnlyActive={isNewOnlyActive}
            onToggleNewOnly={handleToggleIsNewOnly}
          />

          {/* Filters & Actions Bar (shown when items are loaded) */}
          {items.length > 0 && (
            <FilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedClassification={selectedClassification}
              onClassificationChange={setSelectedClassification}
              selectedOrigin={selectedOrigin}
              onOriginChange={setSelectedOrigin}
              selectedVendor={selectedVendor}
              onVendorChange={setSelectedVendor}
              selectedSoftwareType={selectedSoftwareType}
              onSoftwareTypeChange={setSelectedSoftwareType}
              isNewOnlyActive={isNewOnlyActive}
              onToggleIsNewOnly={handleToggleIsNewOnly}
              onlyRequiredActive={onlyRequiredActive}
              onToggleOnlyRequired={handleToggleOnlyRequired}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              availableVendors={availableVendors}
              availableSoftwareTypes={availableSoftwareTypes}
              totalFilteredCount={viewMode === 'grouped' ? filteredGroupedItems.length : filteredIndividualItems.length}
              totalOriginalCount={viewMode === 'grouped' ? groupedItems.length : items.length}
              newSoftwaresCount={newSoftwaresCount}
              onResetFilters={handleResetFilters}
              onExportExcel={handleExportExcel}
              onExportCsv={handleExportCsv}
              onAnalyzeUnknownsWithAi={handleAnalyzeUnknownsWithAi}
              isAiAnalyzing={isAiAnalyzing}
              unknownCount={unknownItems.length}
            />
          )}

          {/* Softwares Table */}
          <SoftwareTable
            viewMode={viewMode}
            groupedItems={filteredGroupedItems}
            individualItems={filteredIndividualItems}
            licenseSummaries={licenseSummaries}
            onOpenDetails={(item) => setDetailModalItem(item)}
            onOpenHistory={(item) => setDetailModalItem(item)}
            onManageLicenses={(sw) => {
              setActiveTab('licenses');
            }}
            onUpdateClassification={handleUpdateClassification}
            onBatchClassify={handleBatchClassify}
            onAnalyzeItemWithAi={handleAnalyzeWithAi}
            isAiAnalyzing={isAiAnalyzing}
          />
        </main>
      )}

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-xs text-slate-500 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Sistema de Identificação, Gestão de Licenças & Auditoria de Softwares • OCS Inventory</span>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsGuideModalOpen(true)}
              className="hover:text-slate-800 font-medium transition-colors"
            >
              Regras & Metodologia
            </button>
            <button
              onClick={() => setActiveTab('licenses')}
              className="hover:text-slate-800 font-medium transition-colors"
            >
              Gestão de Licenças ({licenses.length})
            </button>
            <button
              onClick={() => setActiveTab('kb')}
              className="hover:text-slate-800 font-medium transition-colors"
            >
              Base de Softwares ({databaseEntries.length})
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <SoftwareDetailModal
        isOpen={!!detailModalItem}
        onClose={() => setDetailModalItem(null)}
        item={detailModalItem}
        onSaveClassification={handleUpdateClassification}
        onAnalyzeWithAi={handleAnalyzeWithAi}
        isAiAnalyzing={isAiAnalyzing}
      />

      <PolicyGuideModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
      />

      {/* License Management Modals */}
      <LicenseFormModal
        isOpen={isLicenseFormOpen}
        onClose={() => {
          setIsLicenseFormOpen(false);
          setActiveLicenseForEdit(null);
        }}
        licenseToEdit={activeLicenseForEdit}
        defaultSoftwareName={defaultSoftwareNameForNewLicense}
        onSave={handleSaveLicense}
      />

      <LicenseDetailModal
        isOpen={isLicenseDetailOpen}
        onClose={() => {
          setIsLicenseDetailOpen(false);
          setSelectedSoftwareNameForDetail(null);
        }}
        summary={activeSummaryForDetail}
        onAddLicense={(sw) => handleOpenAddLicenseForSoftware(sw)}
        onEditLicense={(lic) => handleOpenEditLicense(lic)}
        onDeleteLicense={(id) => handleDeleteLicense(id)}
        onBindComputer={handleBindComputer}
        onUpdateAssignment={handleUpdateAssignment}
        onUnbindComputer={handleUnbindComputer}
        onAddDocument={handleAddLicenseDocument}
        onDeleteDocument={handleDeleteLicenseDocument}
      />
    </div>
    </Suspense>
  );
}
