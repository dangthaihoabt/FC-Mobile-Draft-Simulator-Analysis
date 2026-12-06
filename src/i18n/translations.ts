import type { PoolId } from '../engine/types';

export type Language = 'vi' | 'en';

export interface Translations {
  documentTitle: string;
  languageSelectorAria: string;
  languages: Record<Language, string>;
  topBar: {
    navAria: string;
    tabs: {
      markov: { label: string; mobileLabel: string };
      montecarlo: { label: string; mobileLabel: string };
      livedraft: { label: string; mobileLabel: string };
    };
  };
  config: {
    asideAria: string;
    mobileConfig: string;
    mobileCollapse: string;
    mobileEdit: string;
    resetDefault: string;
    paramsHeading: string;
    maxOvrLabel: string;
    budgetKLabel: string;
    pityBLabel: string;
    pityALabel: string;
    iterationsNLabel: string;
    iterationsHint: string;
    quickIterationsAria: string;
    dropRateHeading: string;
    totalLabel: string;
    sumWarningPrefix: string;
    sumWarningSuffix: string;
    normalizeButton: string;
    poolLabels: Record<PoolId, string>;
    internalShareSuffix: string;
    rateAriaPrefix: string;
  };
  markov: {
    title: string;
    subtitleStates: (states: string, steps: string) => string;
    kpiSectionAria: string;
    poolAGuarantee: (pityA: number) => string;
    poolBGuarantee: (pityB: number) => string;
    maxOvrTitle: (ovr: number) => string;
    consolidatedRate: string;
    baseRate: string;
    expectedPullsLabel: string;
    perCardUnit: string;
    pullsUnit: string;
    chartTitle: string;
    chartSubtitle: string;
    chartScopeAria: string;
    scopeAll: string;
    scopeAB: string;
    tooltipBase: string;
    tooltipConsolidated: string;
    tooltipExpected: string;
    tooltipHint: string;
    chartSvgAria: string;
    tableTitle: (maxOvr: number, minOvr: number) => string;
    tableHeaders: {
      tier: string;
      pool: string;
      baseRate: string;
      internalShare: string;
      consolidatedRate: string;
      pityImpact: string;
      expectedPulls: string;
    };
  };
  monteCarlo: {
    title: string;
    subtitle: (budgetK: string, iterations: string) => string;
    runningBtn: string;
    rerunBtn: string;
    progressLabel: string;
    kpiAria: string;
    probPoolA: string;
    probOvrX: (maxOvr: number) => string;
    withinPulls: (budgetK: string) => string;
    exactTheoretical: string;
    exactShort: string;
    meanYieldTitle: (budgetK: string) => string;
    cardsUnit: string;
    luckTitle: (maxOvr: number) => string;
    luckSubtitle: string;
    percentileLabels: {
      p10: string;
      p25: string;
      p50: string;
      p75: string;
      p90: string;
    };
    pullsWord: string;
    curveTitlePoolA: (horizon: string) => string;
    curveTitleMaxOvr: (maxOvr: number, horizon: string) => string;
    curveSubtitle: (pityA: number) => string;
    curveSubtitleMaxOvr: (pityA: number) => string;
    legendPoolA: string;
    legendMaxOvr: (maxOvr: number) => string;
    atPull: (pull: number) => string;
    budgetKTag: string;
    curveHint: string;
    curveSvgAria: string;
    initializing: string;
    safeZoneTitle: string;
    considerZoneTitle: string;
    dangerZoneTitle: string;
    xAxisLabel: string;
    yAxisLabel: string;
    milestone50: (pulls: number | null) => string;
    milestone80: (pulls: number | null) => string;
    milestone90: (pulls: number | null) => string;
  };
  liveDraft: {
    title: string;
    totalPullsLabel: string;
    pull1x: string;
    pull10x: string;
    resetSession: string;
    pitySectionAria: string;
    poolAPityTitle: string;
    poolBPityTitle: string;
    nextHardPityA: string;
    remainingPityA: (remaining: number) => string;
    hardPityAPriority: string;
    nextPityB: string;
    remainingPityB: (remaining: number) => string;
    inventoryTitle: string;
    historyTitle: string;
    showingLatest: (count: number) => string;
    emptyTitle: string;
    emptyHint: string;
    tableHeaders: {
      pullNumber: string;
      pityBefore: string;
      triggerState: string;
      pool: string;
      ovrResult: string;
    };
    normalTrigger: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  vi: {
    documentTitle: 'FC Mobile Draft Simulator',
    languageSelectorAria: 'Chọn ngôn ngữ hiển thị',
    languages: {
      vi: 'Tiếng Việt',
      en: 'English',
    },
    topBar: {
      navAria: 'Chế độ phân tích',
      tabs: {
        markov: { label: 'Phân tích Markov', mobileLabel: 'Markov' },
        montecarlo: { label: 'Mô phỏng Monte Carlo', mobileLabel: 'Monte Carlo' },
        livedraft: { label: 'Thử nghiệm Draft', mobileLabel: 'Thử nghiệm Draft' },
      },
    },
    config: {
      asideAria: 'Cấu hình tham số mô phỏng',
      mobileConfig: 'Cấu hình',
      mobileCollapse: 'Thu gọn',
      mobileEdit: 'Chỉnh sửa',
      resetDefault: 'Khôi phục mặc định',
      paramsHeading: 'Cấu hình tham số',
      maxOvrLabel: 'Max OVR (x)',
      budgetKLabel: 'Số lượt quay (K)',
      pityBLabel: 'Bảo hiểm Pool B (a)',
      pityALabel: 'Bảo hiểm Pool A (b)',
      iterationsNLabel: 'Số lượt Monte Carlo (N)',
      iterationsHint: 'Nhập tự do hoặc chọn nhanh',
      quickIterationsAria: 'Chọn nhanh số lượt Monte Carlo',
      dropRateHeading: 'Bảng tỷ lệ rơi gốc',
      totalLabel: 'Tổng:',
      sumWarningPrefix: 'Tổng tỷ lệ gốc đang là',
      sumWarningSuffix:
        '(khác 100%). Bộ giải đang tự động chuẩn hóa theo tỷ trọng tương đối.',
      normalizeButton: 'Chuẩn hóa về 100%',
      poolLabels: {
        A: 'Pool A (Hàng đầu)',
        B: 'Pool B (Trung cấp)',
        C: 'Pool C (Phổ thông)',
      },
      internalShareSuffix: 'nội bộ',
      rateAriaPrefix: 'Tỷ lệ gốc OVR',
    },
    markov: {
      title: 'Phân tích Tỷ lệ Thực tế (Markov Engine)',
      subtitleStates: (states, steps) =>
        `Phân tích xác suất thực tế trên ${states} trạng thái bảo hiểm · Giải tích ${steps} bước · Độ chính xác < 10⁻¹⁵`,
      kpiSectionAria: 'Chỉ số tổng hợp Markov',
      poolAGuarantee: (pityA) => `Pool A · Đảm bảo tại lượt ${pityA}`,
      poolBGuarantee: (pityB) => `Pool B · Đảm bảo tại lượt ${pityB}`,
      maxOvrTitle: (ovr) => `Max OVR ${ovr} · Giải thưởng cao nhất`,
      consolidatedRate: 'Tỷ lệ thực tế tính cả bảo hiểm',
      baseRate: 'Tỷ lệ gốc',
      expectedPullsLabel: 'Kỳ vọng trung bình',
      perCardUnit: '/ thẻ',
      pullsUnit: 'lượt',
      chartTitle: 'So sánh Tỷ lệ gốc vs. Tỷ lệ thực tế theo từng bậc OVR',
      chartSubtitle:
        'Cột mờ: Tỷ lệ gốc (Base Rate) · Cột sáng: Tỷ lệ thực tế tính cả bảo hiểm (Consolidated Rate)',
      chartScopeAria: 'Phạm vi biểu đồ',
      scopeAll: 'Theo OVR',
      scopeAB: 'Theo Pool A & B',
      tooltipBase: 'Gốc:',
      tooltipConsolidated: 'Thực tế:',
      tooltipExpected: 'Kỳ vọng:',
      tooltipHint:
        'Di chuột vào cột bất kỳ trên biểu đồ để xem chi tiết xác suất và kỳ vọng số lượt.',
      chartSvgAria: 'Biểu đồ so sánh tỷ lệ gốc và tỷ lệ thực tế theo OVR',
      tableTitle: (maxOvr, minOvr) =>
        `Bảng phân rã chi tiết từ OVR ${maxOvr} đến ${minOvr}`,
      tableHeaders: {
        tier: 'Bậc OVR',
        pool: 'Nhóm',
        baseRate: 'Tỷ lệ gốc',
        internalShare: 'Tỷ trọng nội bộ',
        consolidatedRate: 'Tỷ lệ thực tế tính cả bảo hiểm',
        pityImpact: 'Tác động của bảo hiểm',
        expectedPulls: 'Kỳ vọng số lượt',
      },
    },
    monteCarlo: {
      title: 'Mô phỏng Ngân sách & Rủi ro (Monte Carlo)',
      subtitle: (budgetK, iterations) =>
        `Ngân sách: ${budgetK} lượt · Số kịch bản: ${iterations} lần chạy`,
      runningBtn: 'Đang tính toán...',
      rerunBtn: 'Chạy lại mô phỏng',
      progressLabel: 'Đang mô phỏng Monte Carlo (không khóa giao diện)...',
      kpiAria: 'Kết quả dự báo ngân sách K lượt',
      probPoolA: 'Xác suất ≥ 1 thẻ Pool A',
      probOvrX: (maxOvr) => `Xác suất ≥ 1 thẻ OVR ${maxOvr}`,
      withinPulls: (budgetK) => `Trong phạm vi ${budgetK} lượt quay`,
      exactTheoretical: 'Lý thuyết chính xác',
      exactShort: 'LT',
      meanYieldTitle: (budgetK) => `Sản lượng trung bình (${budgetK} lượt)`,
      cardsUnit: 'thẻ',
      luckTitle: (maxOvr) => `Phân vị may mắn (OVR ${maxOvr} đầu tiên)`,
      luckSubtitle: 'Số lượt tối đa để người chơi đạt tỷ lệ trúng:',
      percentileLabels: {
        p10: '10% người chơi (Rất may mắn)',
        p25: '25% người chơi (May mắn)',
        p50: '50% người chơi (Trung bình)',
        p75: '75% người chơi (Khá lâu)',
        p90: '90% người chơi (Kém may mắn)',
      },
      pullsWord: 'lượt',
      curveTitlePoolA: (horizon) =>
        `Đường cong Xác suất Tích lũy — Pool A (1 → ${horizon} lượt)`,
      curveTitleMaxOvr: (maxOvr, horizon) =>
        `Đường cong Xác suất Tích lũy — OVR ${maxOvr} (1 → ${horizon} lượt)`,
      curveSubtitle: (pityA) =>
        `Biểu đồ thể hiện xác suất trúng tăng dần theo số lượt. Các đường đứt nét đứng đánh dấu mốc bảo hiểm Pool A (mỗi ${pityA} lượt), nơi xác suất tăng vọt do cơ chế đảm bảo.`,
      curveSubtitleMaxOvr: (pityA) =>
        `Biểu đồ thể hiện xác suất trúng OVR cao nhất tăng dần theo số lượt quay, kết hợp mốc bảo hiểm Pool A (mỗi ${pityA} lượt) làm mốc tham chiếu thời gian.`,
      legendPoolA: '≥ 1 Pool A',
      legendMaxOvr: (maxOvr) => `≥ 1 OVR ${maxOvr}`,
      atPull: (pull) => `Tại lượt #${pull}`,
      budgetKTag: '(Ngân sách K)',
      curveHint: 'Di chuột lên biểu đồ để tra cứu chính xác xác suất tích lũy tại từng lượt quay.',
      curveSvgAria: 'Biểu đồ đường cong xác suất thành công tích lũy Monte Carlo',
      initializing: 'Đang khởi tạo dữ liệu mô phỏng Monte Carlo...',
      safeZoneTitle: 'Vùng an toàn (80% – 90%+)',
      considerZoneTitle: 'Vùng cân nhắc (50% – 80%)',
      dangerZoneTitle: 'Vùng mạo hiểm (< 50%)',
      xAxisLabel: 'Số lượt quay (Ngân sách K)',
      yAxisLabel: 'Xác suất tích lũy (%)',
      milestone50: (pulls) => pulls !== null ? `Mốc 50% (Trung bình): Cần ~${pulls} lượt` : `Mốc 50%: > giới hạn`,
      milestone80: (pulls) => pulls !== null ? `Mốc 80% (Vùng an toàn): Cần ~${pulls} lượt` : `Mốc 80%: > giới hạn`,
      milestone90: (pulls) => pulls !== null ? `Mốc 90% (An toàn cao): Cần ~${pulls} lượt` : `Mốc 90%: > giới hạn`,
    },
    liveDraft: {
      title: 'Thử nghiệm Draft Trực tiếp',
      totalPullsLabel: 'Tổng số lượt đã quay trong phiên:',
      pull1x: 'Quay 1x',
      pull10x: 'Quay 10x',
      resetSession: 'Đặt lại phiên',
      pitySectionAria: 'Tiến độ bảo hiểm hiện tại',
      poolAPityTitle: 'Bảo hiểm Pool A',
      poolBPityTitle: 'Bảo hiểm Pool B',
      nextHardPityA:
        'Lượt tiếp theo chắc chắn kích hoạt Bảo hiểm Pool A (ưu tiên 100%, reset cả 2 bộ đếm).',
      remainingPityA: (remaining) =>
        `Còn ${remaining} lượt tới mốc bảo hiểm Pool A.`,
      hardPityAPriority: 'Bảo hiểm Pool A sẽ ưu tiên tuyệt đối ở lượt tiếp theo.',
      nextPityB:
        'Lượt tiếp theo kích hoạt Bảo hiểm Pool B (Pool C bị triệt tiêu, Pool A giữ tỷ lệ gốc).',
      remainingPityB: (remaining) =>
        `Còn ${remaining} lượt tới mốc bảo hiểm Pool B.`,
      inventoryTitle: 'Kho thẻ đã mở theo OVR',
      historyTitle: 'Nhật ký quay Draft',
      showingLatest: (count) => `Hiển thị ${count} lượt gần nhất`,
      emptyTitle: 'Chưa có lượt quay nào trong phiên hiện tại.',
      emptyHint:
        'Nhấn "Quay 1x" hoặc "Quay 10x" phía trên để kiểm chứng trực tiếp cơ chế bảo hiểm và xung đột Pool A/B.',
      tableHeaders: {
        pullNumber: 'Lượt #',
        pityBefore: 'Bảo hiểm trước (A/B)',
        triggerState: 'Trạng thái kích hoạt',
        pool: 'Pool',
        ovrResult: 'Kết quả OVR',
      },
      normalTrigger: 'Thường',
    },
  },
  en: {
    documentTitle: 'FC Mobile Draft & Pity Simulator',
    languageSelectorAria: 'Select display language',
    languages: {
      vi: 'Tiếng Việt',
      en: 'English',
    },
    topBar: {
      navAria: 'Analysis modes',
      tabs: {
        markov: { label: 'Markov Analysis', mobileLabel: 'Markov' },
        montecarlo: { label: 'Monte Carlo Sim', mobileLabel: 'Monte Carlo' },
        livedraft: { label: 'Live Draft Tester', mobileLabel: 'Live Draft' },
      },
    },
    config: {
      asideAria: 'Simulation parameter settings',
      mobileConfig: 'Config',
      mobileCollapse: 'Collapse',
      mobileEdit: 'Edit',
      resetDefault: 'Reset to Default',
      paramsHeading: 'Draft & Pity Params',
      maxOvrLabel: 'Max OVR (x)',
      budgetKLabel: 'Draw Budget (K)',
      pityBLabel: 'Pool B Pity (a)',
      pityALabel: 'Pool A Pity (b)',
      iterationsNLabel: 'Monte Carlo Runs (N)',
      iterationsHint: 'Custom input or preset',
      quickIterationsAria: 'Quick Monte Carlo run presets',
      dropRateHeading: 'Base Drop Rate Table',
      totalLabel: 'Total:',
      sumWarningPrefix: 'Base rates currently sum to',
      sumWarningSuffix:
        '(≠ 100%). The solver is normalizing probabilities proportionally.',
      normalizeButton: 'Normalize to 100%',
      poolLabels: {
        A: 'Pool A (Top Tier)',
        B: 'Pool B (Mid Tier)',
        C: 'Pool C (Standard)',
      },
      internalShareSuffix: 'share',
      rateAriaPrefix: 'Base rate OVR',
    },
    markov: {
      title: 'Consolidated Rate Analysis (Markov Engine)',
      subtitleStates: (states, steps) =>
        `Exact stationary distribution across ${states} (pity_A, pity_B) states · ${steps} recurrence steps · Precision < 10⁻¹⁵`,
      kpiSectionAria: 'Markov summary metrics',
      poolAGuarantee: (pityA) => `Pool A · Guaranteed at draw ${pityA}`,
      poolBGuarantee: (pityB) => `Pool B · Guaranteed at draw ${pityB}`,
      maxOvrTitle: (ovr) => `Max OVR ${ovr} · Top Jackpot`,
      consolidatedRate: 'Consolidated Rate',
      baseRate: 'Base Rate',
      expectedPullsLabel: 'Expected Average',
      perCardUnit: '/ card',
      pullsUnit: 'draws',
      chartTitle: 'Base Rate vs. Consolidated Rate by OVR Tier',
      chartSubtitle:
        'Dim bar: Base Rate · Bright bar: Effective Rate after Pity (Consolidated Rate)',
      chartScopeAria: 'Chart scope',
      scopeAll: 'All 11 OVR Tiers',
      scopeAB: 'Zoom Pool A & B',
      tooltipBase: 'Base:',
      tooltipConsolidated: 'Consolidated:',
      tooltipExpected: 'Expected:',
      tooltipHint:
        'Hover any column on the chart to inspect exact probabilities and expected draws.',
      chartSvgAria: 'Bar chart comparing base rate and consolidated rate by OVR',
      tableTitle: (maxOvr, minOvr) =>
        `Detailed Breakdown from OVR ${maxOvr} to ${minOvr}`,
      tableHeaders: {
        tier: 'OVR Tier',
        pool: 'Pool',
        baseRate: 'Base Rate',
        internalShare: 'Internal Share',
        consolidatedRate: 'Consolidated Rate',
        pityImpact: 'Pity Uplift',
        expectedPulls: 'Expected Draws',
      },
    },
    monteCarlo: {
      title: 'Budget & Risk Simulation (Monte Carlo)',
      subtitle: (budgetK, iterations) =>
        `Budget: ${budgetK} draws · Scenarios: ${iterations} runs`,
      runningBtn: 'Simulating...',
      rerunBtn: 'Re-run Simulation',
      progressLabel: 'Running Monte Carlo simulation (non-blocking)...',
      kpiAria: 'Budget K forecast results',
      probPoolA: 'Chance of ≥ 1 Pool A Card',
      probOvrX: (maxOvr) => `Chance of ≥ 1 OVR ${maxOvr} Card`,
      withinPulls: (budgetK) => `Within ${budgetK} draws budget`,
      exactTheoretical: 'Exact theoretical',
      exactShort: 'Exact',
      meanYieldTitle: (budgetK) => `Mean Card Yield (${budgetK} draws)`,
      cardsUnit: 'cards',
      luckTitle: (maxOvr) => `Luck Percentiles (First OVR ${maxOvr})`,
      luckSubtitle: 'Max draws for X% of players to pull it:',
      percentileLabels: {
        p10: '10% pulled (Very lucky)',
        p25: '25% pulled (Lucky)',
        p50: '50% pulled (Median)',
        p75: '75% pulled (Slow)',
        p90: '90% pulled (Unlucky)',
      },
      pullsWord: 'draws',
      curveTitlePoolA: (horizon: string) =>
        `Cumulative Success Curve — Pool A (1 → ${horizon} draws)`,
      curveTitleMaxOvr: (maxOvr: number, horizon: string) =>
        `Cumulative Success Curve — OVR ${maxOvr} (1 → ${horizon} draws)`,
      curveSubtitle: (pityA: number) =>
        `Chart showing cumulative success probability increasing with draw count. Vertical dashed lines mark Pool A guarantee milestones (every ${pityA} draws) where probability surges due to guarantee mechanics.`,
      curveSubtitleMaxOvr: (pityA: number) =>
        `Chart showing top OVR success probability increasing with draw count, using Pool A guarantee milestones (every ${pityA} draws) as timeline reference points.`,
      legendPoolA: '≥ 1 Pool A',
      legendMaxOvr: (maxOvr: number) => `≥ 1 OVR ${maxOvr}`,
      atPull: (pull: number) => `At draw #${pull}`,
      budgetKTag: '(Budget K)',
      curveHint: 'Hover over the chart to inspect exact cumulative probability at any draw.',
      curveSvgAria: 'Monte Carlo cumulative success probability curve chart',
      initializing: 'Initializing Monte Carlo simulation data...',
      safeZoneTitle: 'Safe Zone (80% – 90%+)',
      considerZoneTitle: 'Consideration Zone (50% – 80%)',
      dangerZoneTitle: 'Risk Zone (< 50%)',
      xAxisLabel: 'Draw Count (Budget K)',
      yAxisLabel: 'Cumulative Probability (%)',
      milestone50: (pulls: number | null) => pulls !== null ? `50% Milestone (Median): ~${pulls} draws` : `50%: > limit`,
      milestone80: (pulls: number | null) => pulls !== null ? `80% Milestone (Safe Zone): ~${pulls} draws` : `80%: > limit`,
      milestone90: (pulls: number | null) => pulls !== null ? `90% Milestone (High Safety): ~${pulls} draws` : `90%: > limit`,
    },
    liveDraft: {
      title: 'Live Draft Tester (Draw Simulator)',
      totalPullsLabel: 'Total draws in current session:',
      pull1x: 'Draw 1x',
      pull10x: 'Draw 10x',
      resetSession: 'Reset Session',
      pitySectionAria: 'Current Pity Progress',
      poolAPityTitle: 'Pool A Pity',
      poolBPityTitle: 'Pool B Pity',
      nextHardPityA:
        'Next draw is guaranteed Hard Pity A (100% priority, resets both counters).',
      remainingPityA: (remaining) =>
        `${remaining} ${remaining === 1 ? 'draw' : 'draws'} remaining until Pool A guarantee.`,
      hardPityAPriority: 'Hard Pity A takes absolute priority on the next draw.',
      nextPityB:
        'Next draw triggers Pity B (Pool C suppressed, Pool A keeps base rate).',
      remainingPityB: (remaining) =>
        `${remaining} ${remaining === 1 ? 'draw' : 'draws'} remaining until Pool B guarantee.`,
      inventoryTitle: 'Drawn Inventory by OVR',
      historyTitle: 'Draft Draw Log',
      showingLatest: (count) =>
        `Showing latest ${count} ${count === 1 ? 'draw' : 'draws'}`,
      emptyTitle: 'No draws recorded in the current session.',
      emptyHint:
        'Click "Draw 1x" or "Draw 10x" above to test the live Pity state machine and Pool A/B collision rules.',
      tableHeaders: {
        pullNumber: 'Draw #',
        pityBefore: 'Prior Pity (A/B)',
        triggerState: 'Trigger State',
        pool: 'Pool',
        ovrResult: 'OVR Result',
      },
      normalTrigger: 'Normal',
    },
  },
};
