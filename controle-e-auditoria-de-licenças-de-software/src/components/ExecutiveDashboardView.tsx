import React, { useState, useMemo } from 'react';
import {
  Laptop,
  Package,
  Layers,
  AlertTriangle,
  Flame,
  FileText,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Building,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Download,
  Filter,
  RotateCcw,
  ExternalLink,
  ChevronRight,
  User,
  Tag,
  MapPin,
  FileSpreadsheet,
  ArrowUpRight,
  Info,
  Key,
} from 'lucide-react';
import {
  SoftwareItem,
  GroupedSoftwareItem,
  SoftwareLicense,
  SoftwareLicenseSummary,
  GlobalLicenseStats,
  ExactClassification,
  LicenseStatus,
} from '../types';
import { exportDashboardToExcel, getLicenseStatusLabel } from '../utils/exportUtils';

export interface ExecutiveDashboardViewProps {
  items: SoftwareItem[];
  groupedItems: GroupedSoftwareItem[];
  licenses: SoftwareLicense[];
  licenseSummaries: SoftwareLicenseSummary[];
  globalStats: GlobalLicenseStats;
  onNavigateToAudit: (classificationFilter?: ExactClassification | 'ALL', searchQuery?: string) => void;
  onNavigateToLicenses: (statusFilter?: LicenseStatus | 'ALL' | 'PENDING_DOCS') => void;
  onOpenSoftwareDetail?: (item: SoftwareItem | GroupedSoftwareItem) => void;
  onOpenLicenseDetail?: (summary: SoftwareLicenseSummary) => void;
  onOpenAddLicense?: (softwareName?: string, vendor?: string) => void;
}

export const ExecutiveDashboardView: React.FC<ExecutiveDashboardViewProps> = ({
  items,
  groupedItems,
  licenses,
  licenseSummaries,
  globalStats,
  onNavigateToAudit,
  onNavigateToLicenses,
  onOpenSoftwareDetail,
  onOpenLicenseDetail,
  onOpenAddLicense,
}) => {
  // Global Filters
  const [vendorFilter, setVendorFilter] = useState<string>('ALL');
  const [softwareFilter, setSoftwareFilter] = useState<string>('ALL');
  const [locationFilter, setLocationFilter] = useState<string>('ALL');
  const [licenseStatusFilter, setLicenseStatusFilter] = useState<string>('ALL');
  const [classificationFilter, setClassificationFilter] = useState<string>('ALL');
  const [periodFilter, setPeriodFilter] = useState<string>('ALL');

  // Timestamp of data update (reactive or current date formatted)
  const lastUpdateTimestamp = useMemo(() => {
    return new Date().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }, [items, licenses]);

  // Extract available distinct filter options from real data
  const availableVendors = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.vendor && item.vendor !== 'Desconhecido') set.add(item.vendor);
    }
    for (const lic of licenses) {
      if (lic.vendor && lic.vendor !== 'Desconhecido') set.add(lic.vendor);
    }
    return Array.from(set).sort();
  }, [items, licenses]);

  const availableSoftwares = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.normalizedName) set.add(item.normalizedName);
    }
    for (const lic of licenses) {
      if (lic.softwareName) set.add(lic.softwareName);
    }
    return Array.from(set).sort();
  }, [items, licenses]);

  const availableLocations = useMemo(() => {
    const set = new Set<string>();
    for (const lic of licenses) {
      for (const asgn of lic.assignments || []) {
        if (asgn.location && asgn.location.trim()) {
          set.add(asgn.location.trim());
        }
      }
    }
    for (const s of licenseSummaries) {
      for (const dc of s.detectedComputers) {
        if (dc.location && dc.location.trim()) {
          set.add(dc.location.trim());
        }
      }
    }
    return Array.from(set).sort();
  }, [licenses, licenseSummaries]);

  // Handle filter reset
  const handleResetFilters = () => {
    setVendorFilter('ALL');
    setSoftwareFilter('ALL');
    setLocationFilter('ALL');
    setLicenseStatusFilter('ALL');
    setClassificationFilter('ALL');
    setPeriodFilter('ALL');
  };

  const hasActiveFilters =
    vendorFilter !== 'ALL' ||
    softwareFilter !== 'ALL' ||
    locationFilter !== 'ALL' ||
    licenseStatusFilter !== 'ALL' ||
    classificationFilter !== 'ALL' ||
    periodFilter !== 'ALL';

  // Apply filters to items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (vendorFilter !== 'ALL' && item.vendor !== vendorFilter) return false;
      if (softwareFilter !== 'ALL' && item.normalizedName !== softwareFilter) return false;
      if (classificationFilter !== 'ALL' && item.classification !== classificationFilter) return false;
      return true;
    });
  }, [items, vendorFilter, softwareFilter, classificationFilter]);

  // Apply filters to grouped items
  const filteredGroupedItems = useMemo(() => {
    return groupedItems.filter((g) => {
      if (vendorFilter !== 'ALL' && g.vendor !== vendorFilter) return false;
      if (softwareFilter !== 'ALL' && g.normalizedName !== softwareFilter) return false;
      if (classificationFilter !== 'ALL' && g.classification !== classificationFilter) return false;
      return true;
    });
  }, [groupedItems, vendorFilter, softwareFilter, classificationFilter]);

  // Apply filters to license summaries
  const filteredSummaries = useMemo(() => {
    return licenseSummaries.filter((s) => {
      if (vendorFilter !== 'ALL' && s.vendor !== vendorFilter) return false;
      if (softwareFilter !== 'ALL' && s.softwareName !== softwareFilter) return false;
      if (licenseStatusFilter !== 'ALL' && s.status !== licenseStatusFilter) return false;
      return true;
    });
  }, [licenseSummaries, vendorFilter, softwareFilter, licenseStatusFilter]);

  // 1. KPI 1: Monitored Computers (Unique computer names)
  const monitoredComputersCount = useMemo(() => {
    const compSet = new Set<string>();
    for (const item of filteredItems) {
      if (item.computerNames && item.computerNames.length > 0) {
        item.computerNames.forEach((c) => compSet.add(c.toLowerCase().trim()));
      } else if (item.rawComputer) {
        compSet.add(item.rawComputer.toLowerCase().trim());
      }
    }
    // Also include from detected computers if items filter isn't restrictive
    if (vendorFilter === 'ALL' && classificationFilter === 'ALL') {
      for (const s of licenseSummaries) {
        for (const dc of s.detectedComputers) {
          if (dc.computerName) compSet.add(dc.computerName.toLowerCase().trim());
        }
      }
    }
    return compSet.size;
  }, [filteredItems, licenseSummaries, vendorFilter, classificationFilter]);

  // 2. KPI 2: Softwares Encontrados (Total installations)
  const totalFoundSoftware = filteredItems.length;

  // 3. KPI 3: Softwares Únicos (Distinct titles)
  const uniqueSoftwareCount = filteredGroupedItems.length;

  // 4. KPI 4: Verificar Licença
  const verificarLicencaCount = useMemo(() => {
    return filteredItems.filter((i) => i.classification === 'VERIFICAR_LICENCA').length;
  }, [filteredItems]);

  // 5. KPI 5: Licenças Excedentes (Total excess seats above acquired licenses)
  const excessLicensesCount = useMemo(() => {
    return filteredSummaries.reduce((acc, s) => acc + (s.excess > 0 ? s.excess : 0), 0);
  }, [filteredSummaries]);

  // 6. KPI 6: Documentação Pendente (Registered licenses without complete docs)
  const pendingDocsCount = useMemo(() => {
    return licenses.filter((l) => {
      if (vendorFilter !== 'ALL' && l.vendor !== vendorFilter) return false;
      if (softwareFilter !== 'ALL' && l.softwareName !== softwareFilter) return false;
      return l.documentStatus !== 'OK';
    }).length;
  }, [licenses, vendorFilter, softwareFilter]);

  // Classification Distribution Counts
  const classificationCounts = useMemo(() => {
    let verificar = 0;
    let licencaEmpresa = 0;
    let softwareGratuito = 0;
    let microsoft = 0;
    let foraEscopo = 0;

    for (const item of filteredItems) {
      if (item.classification === 'VERIFICAR_LICENCA') verificar++;
      else if (item.classification === 'LICENCA_EMPRESA') licencaEmpresa++;
      else if (item.classification === 'SOFTWARE_GRATUITO') softwareGratuito++;
      else if (item.classification === 'MICROSOFT') microsoft++;
      else if (item.classification === 'FORA_DO_ESCOPO') foraEscopo++;
    }

    const total = filteredItems.length;
    return {
      verificar,
      licencaEmpresa,
      softwareGratuito,
      microsoft,
      foraEscopo,
      pctVerificar: total > 0 ? ((verificar / total) * 100).toFixed(1) : '0',
      pctLicencaEmpresa: total > 0 ? ((licencaEmpresa / total) * 100).toFixed(1) : '0',
      pctSoftwareGratuito: total > 0 ? ((softwareGratuito / total) * 100).toFixed(1) : '0',
      pctMicrosoft: total > 0 ? ((microsoft / total) * 100).toFixed(1) : '0',
    };
  }, [filteredItems]);

  // Section 5: Exact Compliance Calculation
  const complianceData = useMemo(() => {
    // We analyze installations that legitimately require licensing
    // Free, Open Source, and covered Microsoft/Company licenses are non-problematic
    let licensedInstallations = 0;
    let unlicensedCommercial = 0;
    let excessInstallations = 0;
    let inAnalysis = 0;

    for (const s of filteredSummaries) {
      if (s.totalAcquired > 0) {
        licensedInstallations += s.totalInUse;
        if (s.excess > 0) {
          excessInstallations += s.excess;
        }
      } else if (s.status === 'SEM_LICENCA') {
        unlicensedCommercial += s.totalDetected;
      }
    }

    inAnalysis = classificationCounts.verificar;

    const totalCommercialDemand =
      licensedInstallations + unlicensedCommercial + excessInstallations + inAnalysis;

    if (totalFoundSoftware === 0 && licenses.length === 0) {
      return {
        rate: null,
        rateFormatted: 'Dados insuficientes para calcular',
        licensed: 0,
        unlicensed: 0,
        excess: 0,
        inAnalysis: 0,
        totalDemand: 0,
      };
    }

    if (totalCommercialDemand === 0) {
      return {
        rate: 100,
        rateFormatted: '100,0%',
        licensed: 0,
        unlicensed: 0,
        excess: 0,
        inAnalysis: 0,
        totalDemand: 0,
      };
    }

    const rate = Math.max(0, Math.min(100, (licensedInstallations / totalCommercialDemand) * 100));

    return {
      rate,
      rateFormatted: `${rate.toFixed(1).replace('.', ',')}%`,
      licensed: licensedInstallations,
      unlicensed: unlicensedCommercial,
      excess: excessInstallations,
      inAnalysis,
      totalDemand: totalCommercialDemand,
    };
  }, [filteredSummaries, classificationCounts.verificar, totalFoundSoftware, licenses.length]);

  // Section 7: Softwares que mais precisam de atenção
  const attentionSoftwares = useMemo(() => {
    const list = [...filteredSummaries];

    // Priority ordering: 1. Excedentes, 2. Sem licença, 3. Próximos do limite, 4. Em análise
    list.sort((a, b) => {
      const getPriority = (s: SoftwareLicenseSummary) => {
        if (s.status === 'EXCEDENTE' || s.excess > 0) return 1;
        if (s.status === 'SEM_LICENCA') return 2;
        if (s.status === 'LIMITE_ATINGIDO' || (s.totalAcquired > 0 && s.totalInUse >= s.totalAcquired * 0.8)) return 3;
        if (s.status === 'EXPIRADA') return 4;
        return 5;
      };

      const diff = getPriority(a) - getPriority(b);
      if (diff !== 0) return diff;
      return b.totalDetected - a.totalDetected;
    });

    return list.slice(0, 10);
  }, [filteredSummaries]);

  // Section 8: Licenças Próximas do Limite
  const nearingLimitLicenses = useMemo(() => {
    return filteredSummaries
      .filter((s) => s.totalAcquired > 0)
      .map((s) => {
        const utilPct = Math.round((s.totalInUse / s.totalAcquired) * 100);
        let statusBadge = 'REGULAR';
        let badgeColor = 'bg-emerald-50 text-emerald-800 border-emerald-200';

        if (s.excess > 0 || utilPct > 100) {
          statusBadge = 'EXCEDENTE';
          badgeColor = 'bg-rose-50 text-rose-800 border-rose-200';
        } else if (utilPct === 100 || s.totalAvailable === 0) {
          statusBadge = 'LIMITE ATINGIDO';
          badgeColor = 'bg-red-50 text-red-800 border-red-200';
        } else if (utilPct >= 80) {
          statusBadge = 'ATENÇÃO';
          badgeColor = 'bg-amber-50 text-amber-800 border-amber-200';
        }

        return {
          softwareName: s.softwareName,
          vendor: s.vendor,
          totalAcquired: s.totalAcquired,
          totalInUse: s.totalInUse,
          totalAvailable: s.totalAvailable,
          utilizationPct: utilPct,
          statusBadge,
          badgeColor,
          rawSummary: s,
        };
      })
      .filter((l) => l.utilizationPct >= 70 || l.statusBadge !== 'REGULAR')
      .sort((a, b) => b.utilizationPct - a.utilizationPct);
  }, [filteredSummaries]);

  // Section 9: Situação da Documentação das Licenças
  const documentationStats = useMemo(() => {
    const totalLic = licenses.length;
    let complete = 0;
    let pending = 0;
    let none = 0;

    for (const lic of licenses) {
      if (lic.documentStatus === 'OK') {
        complete++;
      } else if (lic.documentStatus === 'PENDENTE') {
        pending++;
      } else {
        none++;
      }
    }

    const pctComplete = totalLic > 0 ? Math.round((complete / totalLic) * 100) : 0;

    return {
      total: totalLic,
      complete,
      pending,
      none,
      pctComplete,
    };
  }, [licenses]);

  // Section 10: Licenças Próximas do Vencimento
  const expiringLicenses = useMemo(() => {
    const now = new Date();
    const list: Array<{
      softwareName: string;
      vendor: string;
      expirationDate: string;
      daysRemaining: number;
      totalSeats: number;
      statusBadge: 'URGENTE' | 'ATENÇÃO' | 'NORMAL' | 'EXPIRADA';
      badgeColor: string;
      license: SoftwareLicense;
    }> = [];

    for (const lic of licenses) {
      if (lic.expirationDate) {
        const expDate = new Date(lic.expirationDate);
        if (!isNaN(expDate.getTime())) {
          const diffTime = expDate.getTime() - now.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

          let statusBadge: 'URGENTE' | 'ATENÇÃO' | 'NORMAL' | 'EXPIRADA' = 'NORMAL';
          let badgeColor = 'bg-emerald-50 text-emerald-800 border-emerald-200';

          if (diffDays < 0) {
            statusBadge = 'EXPIRADA';
            badgeColor = 'bg-red-50 text-red-800 border-red-200';
          } else if (diffDays <= 30) {
            statusBadge = 'URGENTE';
            badgeColor = 'bg-rose-50 text-rose-800 border-rose-200';
          } else if (diffDays <= 90) {
            statusBadge = 'ATENÇÃO';
            badgeColor = 'bg-amber-50 text-amber-800 border-amber-200';
          }

          list.push({
            softwareName: lic.softwareName,
            vendor: lic.vendor,
            expirationDate: lic.expirationDate,
            daysRemaining: diffDays,
            totalSeats: lic.totalSeats,
            statusBadge,
            badgeColor,
            license: lic,
          });
        }
      }
    }

    list.sort((a, b) => a.daysRemaining - b.daysRemaining);
    return list;
  }, [licenses]);

  // Section 11: Computadores com Maior Risco (Pendências)
  const computerRisks = useMemo(() => {
    const compMap = new Map<
      string,
      {
        computerName: string;
        assetTag?: string;
        location?: string;
        responsibleUser?: string;
        softwareNames: Set<string>;
        pendencias: number;
        pendencyDetails: string[];
      }
    >();

    // 1. Scan from items
    for (const item of filteredItems) {
      const comps = item.computerNames && item.computerNames.length > 0 ? item.computerNames : item.rawComputer ? [item.rawComputer] : [];
      const isProblematic = item.classification === 'VERIFICAR_LICENCA';

      for (const rawC of comps) {
        const c = rawC.trim();
        if (!c) continue;
        const key = c.toLowerCase();

        if (!compMap.has(key)) {
          compMap.set(key, {
            computerName: c,
            softwareNames: new Set(),
            pendencias: 0,
            pendencyDetails: [],
          });
        }

        const entry = compMap.get(key)!;
        entry.softwareNames.add(item.normalizedName);
        if (isProblematic) {
          entry.pendencias++;
          entry.pendencyDetails.push(item.normalizedName);
        }
      }
    }

    // 2. Scan assignments & detected computers for metadata (assetTag, location, user) and unlicensed status
    for (const s of filteredSummaries) {
      for (const dc of s.detectedComputers) {
        const key = dc.computerName.toLowerCase().trim();
        if (!key) continue;

        if (!compMap.has(key)) {
          compMap.set(key, {
            computerName: dc.computerName,
            softwareNames: new Set([s.softwareName]),
            pendencias: 0,
            pendencyDetails: [],
          });
        }

        const entry = compMap.get(key)!;
        entry.softwareNames.add(s.softwareName);
        if (dc.assetTag && !entry.assetTag) entry.assetTag = dc.assetTag;
        if (dc.location && !entry.location) entry.location = dc.location;
        if (dc.responsibleUser && !entry.responsibleUser) entry.responsibleUser = dc.responsibleUser;

        // If computer is detected with unlicensed commercial software
        if (!dc.isLicensed && s.status === 'SEM_LICENCA') {
          if (!entry.pendencyDetails.includes(s.softwareName)) {
            entry.pendencias++;
            entry.pendencyDetails.push(s.softwareName);
          }
        }
      }
    }

    // Infer location from computer name prefix if missing (e.g. PC-ENG-01 -> Engenharia)
    const list = Array.from(compMap.values()).map((c) => {
      let inferredLoc = c.location;
      if (!inferredLoc) {
        const upper = c.computerName.toUpperCase();
        if (upper.includes('ENG') || upper.includes('PROJ')) inferredLoc = 'Engenharia';
        else if (upper.includes('LAB')) inferredLoc = 'Laboratório';
        else if (upper.includes('ADM') || upper.includes('DIR')) inferredLoc = 'Administrativo';
        else if (upper.includes('FIN') || upper.includes('CONT')) inferredLoc = 'Financeiro';
        else if (upper.includes('TI') || upper.includes('SRV') || upper.includes('INFRA')) inferredLoc = 'Tecnologia da Informação';
        else inferredLoc = 'Geral / Corporativo';
      }

      let riskStatus = 'REGULAR';
      let riskBadgeColor = 'bg-emerald-50 text-emerald-800 border-emerald-200';

      if (c.pendencias >= 3) {
        riskStatus = 'ALTO RISCO';
        riskBadgeColor = 'bg-rose-50 text-rose-800 border-rose-200';
      } else if (c.pendencias >= 1) {
        riskStatus = 'ATENÇÃO';
        riskBadgeColor = 'bg-amber-50 text-amber-800 border-amber-200';
      }

      return {
        computerName: c.computerName,
        assetTag: c.assetTag || '-',
        location: inferredLoc,
        responsibleUser: c.responsibleUser || '-',
        totalSoftware: c.softwareNames.size,
        pendencias: c.pendencias,
        riskStatus,
        riskBadgeColor,
        pendencyDetails: c.pendencyDetails,
      };
    });

    list.sort((a, b) => b.pendencias - a.pendencias);
    return list;
  }, [filteredItems, filteredSummaries]);

  // Section 12: Pendências por Localização
  const locationRisks = useMemo(() => {
    const locMap = new Map<string, number>();

    for (const c of computerRisks) {
      if (c.pendencias > 0) {
        const loc = c.location || 'Geral';
        locMap.set(loc, (locMap.get(loc) || 0) + c.pendencias);
      }
    }

    const arr = Array.from(locMap.entries()).map(([location, pendencias]) => ({
      location,
      pendencias,
    }));

    arr.sort((a, b) => b.pendencias - a.pendencias);

    const maxPend = arr.length > 0 ? Math.max(...arr.map((a) => a.pendencias)) : 1;
    return arr.map((item) => ({
      ...item,
      percentage: Math.round((item.pendencias / maxPend) * 100),
    }));
  }, [computerRisks]);

  // Export Dashboard summary handler
  const handleExportDashboard = () => {
    exportDashboardToExcel({
      kpis: {
        monitoredComputers: monitoredComputersCount,
        totalFoundSoftware,
        uniqueSoftwareCount,
        verificarLicencaCount,
        excessLicensesCount,
        pendingDocsCount,
        complianceRate: complianceData.rate ?? 0,
      },
      attentionSoftwares: attentionSoftwares.map((s) => ({
        softwareName: s.softwareName,
        vendor: s.vendor,
        totalDetected: s.totalDetected,
        totalAcquired: s.totalAcquired,
        totalInUse: s.totalInUse,
        totalAvailable: s.totalAvailable,
        excess: s.excess,
        status: getLicenseStatusLabel(s.status),
      })),
      nearingLimitLicenses: nearingLimitLicenses.map((l) => ({
        softwareName: l.softwareName,
        totalAcquired: l.totalAcquired,
        totalInUse: l.totalInUse,
        totalAvailable: l.totalAvailable,
        utilizationPct: l.utilizationPct,
        status: l.statusBadge,
      })),
      expiringLicenses: expiringLicenses.map((e) => ({
        softwareName: e.softwareName,
        expirationDate: e.expirationDate,
        daysRemaining: e.daysRemaining,
        totalSeats: e.totalSeats,
        status: e.statusBadge,
      })),
      computerRisks: computerRisks.map((c) => ({
        computerName: c.computerName,
        assetTag: c.assetTag,
        location: c.location,
        responsibleUser: c.responsibleUser,
        totalSoftware: c.totalSoftware,
        pendencias: c.pendencias,
        riskStatus: c.riskStatus,
      })),
      locationRisks: locationRisks.map((loc) => ({
        location: loc.location,
        pendencias: loc.pendencias,
      })),
    });
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* 1. Header do Dashboard */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0072BC] animate-pulse"></span>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Dashboard de Licenciamento
              </h1>
            </div>
            <p className="text-sm font-medium text-slate-600">
              Visão geral da conformidade, utilização de licenças e riscos de software.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-md font-medium flex items-center space-x-1.5">
              <Clock className="w-3.5 h-3.5 text-[#0072BC]" />
              <span>Última atualização: {lastUpdateTimestamp}</span>
            </div>

            <button
              id="btn-export-dashboard-report"
              onClick={handleExportDashboard}
              className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md border border-slate-300 flex items-center space-x-1.5 transition-colors shadow-2xs"
              title="Exportar dados consolidados do Dashboard para Excel"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Exportar Relatório</span>
            </button>
          </div>
        </div>

        {/* Global Filters Section (Section 14) */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {/* Fabricante */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
              Fabricante
            </label>
            <select
              value={vendorFilter}
              onChange={(e) => setVendorFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0072BC]"
            >
              <option value="ALL">Todos os fabricantes</option>
              {availableVendors.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {/* Software */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
              Software
            </label>
            <select
              value={softwareFilter}
              onChange={(e) => setSoftwareFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0072BC]"
            >
              <option value="ALL">Todos os softwares</option>
              {availableSoftwares.map((sw) => (
                <option key={sw} value={sw}>
                  {sw}
                </option>
              ))}
            </select>
          </div>

          {/* Localização */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
              Localização
            </label>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0072BC]"
            >
              <option value="ALL">Todas as localizações</option>
              {availableLocations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {/* Status Licença */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
              Status da Licença
            </label>
            <select
              value={licenseStatusFilter}
              onChange={(e) => setLicenseStatusFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0072BC]"
            >
              <option value="ALL">Todos os status</option>
              <option value="EXCEDENTE">Excedente</option>
              <option value="SEM_LICENCA">Sem Licença</option>
              <option value="LIMITE_ATINGIDO">Limite Atingido</option>
              <option value="DISPONIVEL">Disponível</option>
              <option value="EXPIRADA">Expirada</option>
            </select>
          </div>

          {/* Classificação OCS */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
              Classificação SAM
            </label>
            <select
              value={classificationFilter}
              onChange={(e) => setClassificationFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0072BC]"
            >
              <option value="ALL">Todas as classificações</option>
              <option value="VERIFICAR_LICENCA">Verificar Licença</option>
              <option value="LICENCA_EMPRESA">Licença da Empresa</option>
              <option value="SOFTWARE_GRATUITO">Software Gratuito</option>
              <option value="MICROSOFT">Microsoft</option>
              <option value="FORA_DO_ESCOPO">Fora do Escopo</option>
            </select>
          </div>

          {/* Botão Limpar Filtros */}
          <div className="flex flex-col justify-end">
            {hasActiveFilters ? (
              <button
                onClick={handleResetFilters}
                className="w-full py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-md border border-slate-300 flex items-center justify-center space-x-1 transition-colors"
                title="Limpar todos os filtros selecionados"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                <span>Limpar Filtros</span>
              </button>
            ) : (
              <div className="text-[11px] text-slate-400 font-medium py-2 text-center">
                Todos os dados
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Primeira Linha — 6 KPIs Principais (Section 4) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* KPI 1: Computadores Monitorados */}
        <div
          onClick={() => onNavigateToAudit()}
          className="bg-white rounded-lg border border-slate-200 p-4 shadow-2xs hover:border-[#0072BC] hover:shadow-xs transition-all cursor-pointer group flex flex-col justify-between"
          title="Ver computadores inventariados na Auditoria OCS"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Computadores
            </span>
            <Laptop className="w-4 h-4 text-slate-400 group-hover:text-[#0072BC] transition-colors" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {monitoredComputersCount}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-1">
              Monitorados pelo OCS
            </div>
          </div>
        </div>

        {/* KPI 2: Softwares Encontrados */}
        <div
          onClick={() => onNavigateToAudit()}
          className="bg-white rounded-lg border border-slate-200 p-4 shadow-2xs hover:border-[#0072BC] hover:shadow-xs transition-all cursor-pointer group flex flex-col justify-between"
          title="Ver total de instalações na Auditoria"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Instalações
            </span>
            <Package className="w-4 h-4 text-slate-400 group-hover:text-[#0072BC] transition-colors" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {totalFoundSoftware}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-1">
              Softwares encontrados
            </div>
          </div>
        </div>

        {/* KPI 3: Softwares Únicos */}
        <div
          onClick={() => onNavigateToAudit()}
          className="bg-white rounded-lg border border-slate-200 p-4 shadow-2xs hover:border-[#0072BC] hover:shadow-xs transition-all cursor-pointer group flex flex-col justify-between"
          title="Ver lista de softwares únicos agrupados"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Softwares Únicos
            </span>
            <Layers className="w-4 h-4 text-slate-400 group-hover:text-[#0072BC] transition-colors" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {uniqueSoftwareCount}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-1">
              Títulos distintos
            </div>
          </div>
        </div>

        {/* KPI 4: Verificar Licença */}
        <div
          onClick={() => onNavigateToAudit('VERIFICAR_LICENCA')}
          className="bg-amber-50/50 rounded-lg border border-amber-200 p-4 shadow-2xs hover:border-amber-400 hover:shadow-xs transition-all cursor-pointer group flex flex-col justify-between"
          title="Abrir Auditoria filtrando por 'Verificar Licença'"
        >
          <div className="flex items-center justify-between text-amber-700 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Verificar Licença
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-600 group-hover:scale-110 transition-transform" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-amber-900 tracking-tight">
              {verificarLicencaCount}
            </div>
            <div className="text-[11px] text-amber-700 font-medium mt-1">
              Pendentes de verificação
            </div>
          </div>
        </div>

        {/* KPI 5: Licenças Excedentes */}
        <div
          onClick={() => onNavigateToLicenses('EXCEDENTE')}
          className="bg-rose-50/50 rounded-lg border border-rose-200 p-4 shadow-2xs hover:border-rose-400 hover:shadow-xs transition-all cursor-pointer group flex flex-col justify-between"
          title="Abrir Gestão de Licenças com foco em Excedentes"
        >
          <div className="flex items-center justify-between text-rose-700 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800">
              Excedentes
            </span>
            <Flame className="w-4 h-4 text-rose-600 group-hover:scale-110 transition-transform" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-rose-900 tracking-tight">
              {excessLicensesCount}
            </div>
            <div className="text-[11px] text-rose-700 font-medium mt-1">
              Acima do limite adquirido
            </div>
          </div>
        </div>

        {/* KPI 6: Documentação Pendente */}
        <div
          onClick={() => onNavigateToLicenses('PENDING_DOCS')}
          className="bg-slate-50 rounded-lg border border-slate-200 p-4 shadow-2xs hover:border-slate-400 hover:shadow-xs transition-all cursor-pointer group flex flex-col justify-between"
          title="Ver licenças sem documentação comprobatória"
        >
          <div className="flex items-center justify-between text-slate-600 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
              Docs Pendentes
            </span>
            <FileText className="w-4 h-4 text-slate-500 group-hover:text-slate-900 transition-colors" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {pendingDocsCount}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-1">
              Licenças sem NF/Contrato
            </div>
          </div>
        </div>
      </div>

      {/* 3. Seção Principal: Conformidade + Situação dos Softwares (Sections 5 & 6) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Card de Conformidade (Section 5) */}
        <div className="lg:col-span-5 bg-white rounded-lg border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-[#0072BC]" />
                <h2 className="text-base font-bold text-slate-900">
                  Conformidade de Licenciamento
                </h2>
              </div>
              <span className="text-xs text-slate-500 font-medium">Índice SAM</span>
            </div>

            <div className="py-5 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <div
                  className={`text-4xl sm:text-5xl font-extrabold tracking-tight ${
                    complianceData.rate === null
                      ? 'text-slate-400 text-xl font-bold'
                      : complianceData.rate >= 90
                      ? 'text-emerald-700'
                      : complianceData.rate >= 75
                      ? 'text-amber-600'
                      : 'text-rose-700'
                  }`}
                >
                  {complianceData.rateFormatted}
                </div>
                <p className="text-xs text-slate-500 mt-1.5 max-w-xs leading-relaxed">
                  Calculado exclusivamente sobre instalações que demandam controle comercial.
                </p>
              </div>

              {complianceData.rate !== null && (
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-8 border-slate-100 flex items-center justify-center relative shrink-0">
                  <div
                    className={`text-sm font-bold ${
                      complianceData.rate >= 90
                        ? 'text-emerald-700'
                        : complianceData.rate >= 75
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {complianceData.rate >= 90 ? 'REGULAR' : complianceData.rate >= 75 ? 'ATENÇÃO' : 'CRÍTICO'}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Resumo de Demandas Comerciais */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 border-t border-slate-100 bg-slate-50/70 -mx-5 -mb-5 p-4 rounded-b-lg">
            <div className="text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Licenciados
              </span>
              <span className="text-base font-bold text-emerald-800">
                {complianceData.licensed}
              </span>
            </div>

            <div className="text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Sem Licença
              </span>
              <span className="text-base font-bold text-rose-800">
                {complianceData.unlicensed}
              </span>
            </div>

            <div className="text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Excedentes
              </span>
              <span className="text-base font-bold text-rose-900">
                {complianceData.excess}
              </span>
            </div>

            <div className="text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Em Análise
              </span>
              <span className="text-base font-bold text-amber-800">
                {complianceData.inAnalysis}
              </span>
            </div>
          </div>
        </div>

        {/* Situação dos Softwares (Section 6 - Gráfico de Barras Horizontais) */}
        <div className="lg:col-span-7 bg-white rounded-lg border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-[#0072BC]" />
                <h2 className="text-base font-bold text-slate-900">Situação dos Softwares</h2>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                {totalFoundSoftware} instalações no total
              </span>
            </div>

            <div className="space-y-3.5">
              {/* Verificar licença */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span className="flex items-center text-amber-900">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 mr-2 inline-block"></span>
                    Verificar licença
                  </span>
                  <span className="font-bold text-slate-900">
                    {classificationCounts.verificar} ({classificationCounts.pctVerificar}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-amber-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, Number(classificationCounts.pctVerificar)))}%` }}
                  />
                </div>
              </div>

              {/* Licença disponibilizada pela empresa */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span className="flex items-center text-[#0072BC]">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#0072BC] mr-2 inline-block"></span>
                    Licença disponibilizada pela empresa
                  </span>
                  <span className="font-bold text-slate-900">
                    {classificationCounts.licencaEmpresa} ({classificationCounts.pctLicencaEmpresa}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-[#0072BC] h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, Number(classificationCounts.pctLicencaEmpresa)))}%` }}
                  />
                </div>
              </div>

              {/* Software gratuito */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span className="flex items-center text-emerald-800">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 mr-2 inline-block"></span>
                    Software gratuito / Freeware
                  </span>
                  <span className="font-bold text-slate-900">
                    {classificationCounts.softwareGratuito} ({classificationCounts.pctSoftwareGratuito}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, Number(classificationCounts.pctSoftwareGratuito)))}%` }}
                  />
                </div>
              </div>

              {/* Microsoft */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span className="flex items-center text-indigo-900">
                    <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600 mr-2 inline-block"></span>
                    Microsoft (Contrato Corporativo)
                  </span>
                  <span className="font-bold text-slate-900">
                    {classificationCounts.microsoft} ({classificationCounts.pctMicrosoft}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, Number(classificationCounts.pctMicrosoft)))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end mt-4">
            <button
              onClick={() => onNavigateToAudit()}
              className="text-xs font-semibold text-[#0072BC] hover:text-[#005a96] flex items-center space-x-1"
            >
              <span>Ver detalhamento na Auditoria</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Tabela: Softwares que mais precisam de atenção (Section 7) */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>Softwares que mais precisam de atenção</span>
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Softwares ordenados por risco (Excedentes, Sem Licença, Próximos do Limite ou Em Análise)
            </p>
          </div>

          <button
            onClick={() => onNavigateToLicenses('ALL')}
            className="text-xs font-semibold text-[#0072BC] hover:underline flex items-center space-x-1"
          >
            <span>Ver todas as licenças</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-2.5">Software</th>
                <th className="px-3.5 py-2.5">Fabricante</th>
                <th className="px-2.5 py-2.5 text-center">Instalações</th>
                <th className="px-2.5 py-2.5 text-center">Licenças</th>
                <th className="px-2.5 py-2.5 text-center">Em Uso</th>
                <th className="px-2.5 py-2.5 text-center">Disponíveis</th>
                <th className="px-2.5 py-2.5 text-center">Excedente</th>
                <th className="px-3.5 py-2.5 text-left">Status</th>
                <th className="px-3.5 py-2.5 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white font-medium text-slate-800">
              {attentionSoftwares.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">
                      Nenhum software com pendência crítica identificado
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Todos os softwares analisados estão devidamente cobertos ou em situação regular.
                    </p>
                  </td>
                </tr>
              ) : (
                attentionSoftwares.map((s, idx) => {
                  const isExcess = s.status === 'EXCEDENTE' || s.excess > 0;
                  const isNoLicense = s.status === 'SEM_LICENCA';
                  const isLimit = s.status === 'LIMITE_ATINGIDO';

                  return (
                    <tr key={`${s.softwareName}-${idx}`} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{s.softwareName}</div>
                        <div className="text-[11px] text-slate-500 font-normal">{s.category}</div>
                      </td>
                      <td className="px-3.5 py-3 text-slate-600">{s.vendor}</td>
                      <td className="px-2.5 py-3 text-center font-bold text-slate-900">{s.totalDetected}</td>
                      <td className="px-2.5 py-3 text-center font-semibold text-slate-700">{s.totalAcquired}</td>
                      <td className="px-2.5 py-3 text-center font-semibold text-slate-700">{s.totalInUse}</td>
                      <td className="px-2.5 py-3 text-center">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded font-bold ${
                            s.totalAvailable > 0 ? 'bg-emerald-50 text-emerald-800' : 'text-slate-400'
                          }`}
                        >
                          {s.totalAvailable}
                        </span>
                      </td>
                      <td className="px-2.5 py-3 text-center">
                        {s.excess > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200">
                            +{s.excess}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-3.5 py-3">
                        {isExcess && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-900 border border-rose-300">
                            EXCEDENTE
                          </span>
                        )}
                        {isNoLicense && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200">
                            SEM LICENÇA
                          </span>
                        )}
                        {isLimit && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-red-50 text-red-800 border border-red-200">
                            LIMITE ATINGIDO
                          </span>
                        )}
                        {!isExcess && !isNoLicense && !isLimit && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                            DISPONÍVEL
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <button
                          onClick={() => {
                            if (onOpenLicenseDetail) {
                              onOpenLicenseDetail(s);
                            } else {
                              onNavigateToLicenses('ALL');
                            }
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-[#0072BC] bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md transition-colors inline-flex items-center space-x-1"
                        >
                          <span>Ver detalhes</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Licenças Próximas do Limite & Situação da Documentação (Sections 8 & 9) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Licenças Próximas do Limite (Section 8) */}
        <div className="lg:col-span-7 bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <Key className="w-4 h-4 text-[#0072BC]" />
                  <span>Licenças próximas do limite</span>
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Monitoramento de contratos com alta taxa de utilização
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-4 py-2.5">Software</th>
                    <th className="px-2.5 py-2.5 text-center">Licenças</th>
                    <th className="px-2.5 py-2.5 text-center">Em Uso</th>
                    <th className="px-2.5 py-2.5 text-center">Disponíveis</th>
                    <th className="px-3.5 py-2.5 text-center">Utilização</th>
                    <th className="px-3.5 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white font-medium text-slate-800">
                  {nearingLimitLicenses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                        Nenhuma licença com ocupação crítica no momento.
                      </td>
                    </tr>
                  ) : (
                    nearingLimitLicenses.slice(0, 6).map((l, idx) => (
                      <tr key={`${l.softwareName}-${idx}`} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-2.5">
                          <div className="font-bold text-slate-900">{l.softwareName}</div>
                          <div className="text-[11px] text-slate-500 font-normal">{l.vendor}</div>
                        </td>
                        <td className="px-2.5 py-2.5 text-center font-semibold text-slate-700">{l.totalAcquired}</td>
                        <td className="px-2.5 py-2.5 text-center font-bold text-slate-900">{l.totalInUse}</td>
                        <td className="px-2.5 py-2.5 text-center font-semibold">
                          <span className={l.totalAvailable === 0 ? 'text-rose-700 font-bold' : 'text-slate-600'}>
                            {l.totalAvailable}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-center">
                          <div className="flex items-center space-x-1.5 justify-center">
                            <div className="w-12 bg-slate-100 rounded-full h-2 overflow-hidden">
                              <div
                                className={`h-full ${
                                  l.utilizationPct >= 100
                                    ? 'bg-rose-600'
                                    : l.utilizationPct >= 80
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-600'
                                }`}
                                style={{ width: `${Math.min(100, l.utilizationPct)}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-900">{l.utilizationPct}%</span>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${l.badgeColor}`}
                          >
                            {l.statusBadge}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Situação da Documentação (Section 9) */}
        <div className="lg:col-span-5 bg-white rounded-lg border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-[#0072BC]" />
                <h2 className="text-base font-bold text-slate-900">Situação da Documentação</h2>
              </div>
              <span className="text-xs text-slate-500 font-medium">Comprovação Fiscal</span>
            </div>

            <div className="bg-sky-50/50 border border-sky-100 rounded-lg p-3.5 mb-4 text-center">
              <div className="text-2xl font-extrabold text-[#0072BC]">
                {documentationStats.total > 0
                  ? `${documentationStats.pctComplete}%`
                  : '0%'}
              </div>
              <p className="text-xs font-semibold text-slate-700 mt-1">
                {documentationStats.total > 0
                  ? `${documentationStats.pctComplete}% das licenças possuem documentação comprobatória completa.`
                  : 'Nenhuma licença cadastrada no momento.'}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between p-2.5 rounded-md bg-emerald-50/60 border border-emerald-100">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-semibold text-emerald-900">Documentação Completa</span>
                </div>
                <span className="text-sm font-bold text-emerald-900">{documentationStats.complete}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-md bg-amber-50/60 border border-amber-100">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-semibold text-amber-900">Documentação Pendente</span>
                </div>
                <span className="text-sm font-bold text-amber-900">{documentationStats.pending}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-md bg-slate-50 border border-slate-200">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-700">Sem Documentação</span>
                </div>
                <span className="text-sm font-bold text-slate-700">{documentationStats.none}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 mt-4">
            <button
              onClick={() => onNavigateToLicenses('PENDING_DOCS')}
              className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-[#0072BC] text-xs font-semibold rounded-md border border-slate-200 flex items-center justify-center space-x-1.5 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Gerenciar e Regularizar Documentação</span>
            </button>
          </div>
        </div>
      </div>

      {/* 6. Licenças Próximas do Vencimento (Section 10) */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <Clock className="w-4 h-4 text-[#0072BC]" />
              <span>Licenças próximas do vencimento</span>
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Contratos e subscrições com término de vigência nos próximos 90 dias
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-2.5">Software</th>
                <th className="px-3.5 py-2.5">Data de Vencimento</th>
                <th className="px-2.5 py-2.5 text-center">Dias Restantes</th>
                <th className="px-2.5 py-2.5 text-center">Licenças</th>
                <th className="px-3.5 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white font-medium text-slate-800">
              {expiringLicenses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                    Nenhuma licença com vencimento próximo.
                  </td>
                </tr>
              ) : (
                expiringLicenses.map((lic, idx) => (
                  <tr key={`${lic.softwareName}-${idx}`} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-2.5">
                      <div className="font-bold text-slate-900">{lic.softwareName}</div>
                      <div className="text-[11px] text-slate-500 font-normal">{lic.vendor}</div>
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-700 font-semibold">
                      {new Date(lic.expirationDate).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-2.5 py-2.5 text-center">
                      <span
                        className={`font-bold ${
                          lic.daysRemaining <= 30
                            ? 'text-rose-700'
                            : lic.daysRemaining <= 90
                            ? 'text-amber-700'
                            : 'text-slate-700'
                        }`}
                      >
                        {lic.daysRemaining < 0
                          ? `Expirou há ${Math.abs(lic.daysRemaining)} dias`
                          : `${lic.daysRemaining} dias`}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 text-center font-semibold text-slate-800">{lic.totalSeats} seats</td>
                    <td className="px-3.5 py-2.5 text-right">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${lic.badgeColor}`}
                      >
                        {lic.statusBadge}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7. Computadores com Maior Risco & Pendências por Localização (Sections 11 & 12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Computadores com maior quantidade de pendências (Section 11) */}
        <div className="lg:col-span-7 bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <Laptop className="w-4 h-4 text-[#0072BC]" />
                  <span>Computadores com maior quantidade de pendências</span>
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Estações com softwares comerciais sem licença ou não verificados
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-4 py-2.5">Computador</th>
                    <th className="px-2.5 py-2.5">Plaqueta</th>
                    <th className="px-3 py-2.5">Localização</th>
                    <th className="px-2.5 py-2.5 text-center">Softwares</th>
                    <th className="px-2.5 py-2.5 text-center">Pendências</th>
                    <th className="px-3.5 py-2.5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white font-medium text-slate-800">
                  {computerRisks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                        Nenhum computador registrado nos dados atuais.
                      </td>
                    </tr>
                  ) : (
                    computerRisks.slice(0, 6).map((c, idx) => (
                      <tr key={`${c.computerName}-${idx}`} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-2.5">
                          <div className="font-bold text-slate-900">{c.computerName}</div>
                          <div className="text-[10px] text-slate-500">{c.responsibleUser}</div>
                        </td>
                        <td className="px-2.5 py-2.5 text-slate-600 font-mono text-[11px]">{c.assetTag}</td>
                        <td className="px-3 py-2.5 text-slate-600">{c.location}</td>
                        <td className="px-2.5 py-2.5 text-center text-slate-700 font-semibold">{c.totalSoftware}</td>
                        <td className="px-2.5 py-2.5 text-center">
                          {c.pendencias > 0 ? (
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold border ${c.riskBadgeColor}`}
                            >
                              {c.pendencias}
                            </span>
                          ) : (
                            <span className="text-emerald-600 font-semibold">0</span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <button
                            onClick={() => onNavigateToAudit('ALL', c.computerName)}
                            className="px-2 py-1 text-xs font-semibold text-[#0072BC] hover:bg-sky-50 border border-transparent hover:border-sky-200 rounded transition-colors"
                            title={`Filtrar Auditoria para ${c.computerName}`}
                          >
                            Ver computador
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Pendências por Localização (Section 12 - Gráfico de Barras Horizontais) */}
        <div className="lg:col-span-5 bg-white rounded-lg border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center space-x-2">
                <Building className="w-5 h-5 text-[#0072BC]" />
                <h2 className="text-base font-bold text-slate-900">Pendências por Localização</h2>
              </div>
              <span className="text-xs text-slate-500 font-medium">Setores</span>
            </div>

            {locationRisks.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                Nenhuma pendência localizada encontrada.
              </div>
            ) : (
              <div className="space-y-3">
                {locationRisks.map((loc, idx) => (
                  <div key={`${loc.location}-${idx}`}>
                    <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1">
                      <span>{loc.location}</span>
                      <span className="font-bold text-rose-800">{loc.pendencias} pendências</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-[#0072BC] h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(5, loc.percentage))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 text-right mt-4">
            <span className="text-[11px] text-slate-400">
              Mapeado a partir dos inventários e vínculos de computadores
            </span>
          </div>
        </div>
      </div>

      {/* 8. Painel de Ações Necessárias (Section 13) */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 mb-4">
          <ShieldAlert className="w-5 h-5 text-amber-600" />
          <h2 className="text-base font-bold text-slate-900">Ações Necessárias</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Softwares acima do limite */}
          <div className="p-4 rounded-lg border border-rose-200 bg-rose-50/40 flex flex-col justify-between">
            <div>
              <div className="text-2xl font-bold text-rose-900">{excessLicensesCount}</div>
              <div className="text-xs font-bold text-rose-800 mt-1">Softwares acima do limite</div>
              <p className="text-[11px] text-rose-700 mt-1 leading-relaxed">
                Instalações excedentes demandam aquisição de seats adicionais.
              </p>
            </div>
            <button
              onClick={() => onNavigateToLicenses('EXCEDENTE')}
              className="mt-3 w-full py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-md shadow-2xs transition-colors text-center"
            >
              Ver licenças
            </button>
          </div>

          {/* Card 2: Licenças sem documentação */}
          <div className="p-4 rounded-lg border border-amber-200 bg-amber-50/40 flex flex-col justify-between">
            <div>
              <div className="text-2xl font-bold text-amber-900">{pendingDocsCount}</div>
              <div className="text-xs font-bold text-amber-800 mt-1">Licenças sem documentação</div>
              <p className="text-[11px] text-amber-700 mt-1 leading-relaxed">
                Anexe Notas Fiscais ou contratos para garantir comprovação fiscal.
              </p>
            </div>
            <button
              onClick={() => onNavigateToLicenses('PENDING_DOCS')}
              className="mt-3 w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-md shadow-2xs transition-colors text-center"
            >
              Regularizar
            </button>
          </div>

          {/* Card 3: Licenças vencendo */}
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="text-2xl font-bold text-slate-900">
                {expiringLicenses.filter((e) => e.daysRemaining <= 30 && e.daysRemaining >= 0).length}
              </div>
              <div className="text-xs font-bold text-slate-800 mt-1">Vencendo em até 30 dias</div>
              <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                Contratos próximos da data de renovação ou expiração.
              </p>
            </div>
            <button
              onClick={() => onNavigateToLicenses('ALL')}
              className="mt-3 w-full py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-md shadow-2xs transition-colors text-center"
            >
              Ver licenças
            </button>
          </div>

          {/* Card 4: Computadores com software sem licença */}
          <div className="p-4 rounded-lg border border-sky-200 bg-sky-50/40 flex flex-col justify-between">
            <div>
              <div className="text-2xl font-bold text-sky-900">
                {computerRisks.filter((c) => c.pendencias > 0).length}
              </div>
              <div className="text-xs font-bold text-sky-800 mt-1">Computadores com pendências</div>
              <p className="text-[11px] text-sky-700 mt-1 leading-relaxed">
                Estações com softwares aguardando validação ou licenciamento.
              </p>
            </div>
            <button
              onClick={() => onNavigateToAudit('VERIFICAR_LICENCA')}
              className="mt-3 w-full py-1.5 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded-md shadow-2xs transition-colors text-center"
            >
              Ver auditoria
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
