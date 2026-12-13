import {Calculator, Delete, History, RotateCcw, Sigma, Trash2} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {
  computeSummation,
  evaluateExpression,
  formatMathNumber,
} from '../utils/mathEngine';
import {EkrisviLogo} from './EkrisviLogo';

type AppTab = 'calculator' | 'summation' | 'history';

interface HistoryEntry {
  id: string;
  kind: 'calc' | 'sum';
  expression: string;
  result: string;
  timestamp: string;
}

const HISTORY_STORAGE_KEY = 'ekrisvi_calc_history_v1';

const SUMMATION_PRESETS = [
  {label: 'i', start: '1', end: '10', expr: 'i'},
  {label: 'i²', start: '1', end: '10', expr: 'i^2'},
  {label: '1/i', start: '1', end: '12', expr: '1/i'},
  {label: '1/2^i', start: '1', end: '10', expr: '1/2^i'},
];

const KEYPAD_ROWS = [
  [
    {label: 'C', action: 'clear', variant: 'muted'},
    {label: '(', value: '(', variant: 'muted'},
    {label: ')', value: ')', variant: 'muted'},
    {label: '÷', value: '÷', variant: 'op'},
  ],
  [
    {label: '7', value: '7', variant: 'num'},
    {label: '8', value: '8', variant: 'num'},
    {label: '9', value: '9', variant: 'num'},
    {label: '×', value: '×', variant: 'op'},
  ],
  [
    {label: '4', value: '4', variant: 'num'},
    {label: '5', value: '5', variant: 'num'},
    {label: '6', value: '6', variant: 'num'},
    {label: '−', value: '−', variant: 'op'},
  ],
  [
    {label: '1', value: '1', variant: 'num'},
    {label: '2', value: '2', variant: 'num'},
    {label: '3', value: '3', variant: 'num'},
    {label: '+', value: '+', variant: 'op'},
  ],
  [
    {label: '√', value: '√(', variant: 'muted'},
    {label: '0', value: '0', variant: 'num'},
    {label: '.', value: '.', variant: 'num'},
    {label: '=', action: 'equals', variant: 'accent'},
  ],
] as const;

export function EkrisviAppView() {
  const [activeTab, setActiveTab] = useState<AppTab>('calculator');
  const [expression, setExpression] = useState<string>('24 × (8 + 4)');
  const [calcError, setCalcError] = useState<string | null>(null);

  const [sumStart, setSumStart] = useState<string>('1');
  const [sumEnd, setSumEnd] = useState<string>('10');
  const [sumExpr, setSumExpr] = useState<string>('i^2');

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 30)));
    } catch {
      // Ignore storage quota issues
    }
  }, [history]);

  const liveCalcResult = useMemo(() => {
    if (!expression.trim()) return '';
    try {
      return formatMathNumber(evaluateExpression(expression));
    } catch {
      return '';
    }
  }, [expression]);

  const summationState = useMemo(() => {
    const startNum = Number(sumStart);
    const endNum = Number(sumEnd);
    if (!sumStart.trim() || !sumEnd.trim() || !sumExpr.trim()) {
      return {ok: false as const, error: 'Enter start bound, end bound, and expression.'};
    }
    try {
      const res = computeSummation(startNum, endNum, sumExpr);
      return {ok: true as const, data: res};
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Invalid summation',
      };
    }
  }, [sumStart, sumEnd, sumExpr]);

  const pushHistory = (kind: 'calc' | 'sum', exprText: string, resultText: string) => {
    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      expression: exprText,
      result: resultText,
      timestamp: timeLabel,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 30));
  };

  const handleEvaluate = () => {
    if (!expression.trim()) return;
    try {
      const evaluated = formatMathNumber(evaluateExpression(expression));
      setCalcError(null);
      pushHistory('calc', expression, evaluated);
      setExpression(evaluated);
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : 'Invalid expression');
    }
  };

  const handleSaveSummation = () => {
    if (!summationState.ok) return;
    const formatted = formatMathNumber(summationState.data.total);
    pushHistory('sum', `∑(${sumStart}..${sumEnd}) ${sumExpr}`, formatted);
  };

  const handleAppend = (token: string) => {
    setCalcError(null);
    setExpression((prev) => (prev === '0' && /^[0-9]$/.test(token) ? token : prev + token));
  };

  const handleBackspace = () => {
    setCalcError(null);
    setExpression((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setCalcError(null);
    setExpression('');
  };

  useEffect(() => {
    if (activeTab !== 'calculator') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (/^[0-9.()^%]$/.test(e.key)) {
        handleAppend(e.key);
      } else if (e.key === '+') {
        handleAppend('+');
      } else if (e.key === '-') {
        handleAppend('−');
      } else if (e.key === '*') {
        handleAppend('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleAppend('÷');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleRecallHistory = (entry: HistoryEntry) => {
    if (entry.kind === 'calc') {
      setExpression(entry.result);
      setCalcError(null);
      setActiveTab('calculator');
    } else {
      const match = /^∑\(([^.]+)\.\.([^)]+)\)\s+(.+)$/.exec(entry.expression);
      if (match) {
        setSumStart(match[1]);
        setSumEnd(match[2]);
        setSumExpr(match[3]);
      }
      setActiveTab('summation');
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#090A0F] text-[#F4F5F7] flex flex-col">
      {/* Full-Screen Ekrisvi Header */}
      <header className="w-full border-b border-white/10 bg-[#0F1118]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 shrink-0">
            <EkrisviLogo size="sm" className="w-9 h-9" />
            <span className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
              Ekrisvi
            </span>
          </div>

          <nav
            aria-label="Ekrisvi workspace modes"
            className="hidden sm:flex items-center gap-1 p-1 bg-[#181B24] rounded-xl border border-white/5"
          >
            <button
              type="button"
              onClick={() => setActiveTab('calculator')}
              className={`min-h-[36px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'calculator'
                  ? 'bg-[#E62017] text-white'
                  : 'text-[#A1A7B5] hover:text-white'
              }`}
            >
              <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Calculator</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('summation')}
              className={`min-h-[36px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'summation'
                  ? 'bg-[#E62017] text-white'
                  : 'text-[#A1A7B5] hover:text-white'
              }`}
            >
              <Sigma className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Summation</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`min-h-[36px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-[#E62017] text-white'
                  : 'text-[#A1A7B5] hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>History</span>
            </button>
          </nav>

          <button
            type="button"
            onClick={() => {
              if (activeTab === 'history') {
                setHistory([]);
              } else if (activeTab === 'summation') {
                setSumStart('1');
                setSumEnd('10');
                setSumExpr('i^2');
              } else {
                handleClear();
              }
            }}
            className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#181B24] hover:bg-[#222633] border border-white/10 text-xs font-semibold text-[#E2E5EB] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{activeTab === 'history' ? 'Clear All' : 'Reset'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-24 sm:pb-10">
        {activeTab === 'calculator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Keypad & Live Display */}
            <div className="lg:col-span-7 bg-[#12141C] border border-white/10 rounded-3xl p-5 sm:p-6 space-y-5">
              {/* Expression Display */}
              <div className="bg-[#090A0F] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-2">
                <label htmlFor="ekrisvi-expr" className="sr-only">
                  Math expression
                </label>
                <input
                  id="ekrisvi-expr"
                  type="text"
                  value={expression}
                  onChange={(e) => {
                    setCalcError(null);
                    setExpression(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleEvaluate();
                    }
                  }}
                  placeholder="0"
                  className="w-full bg-transparent text-right font-mono text-xl sm:text-2xl text-[#C5CAD6] focus:outline-none tabular-nums"
                />
                <div className="min-h-[2.75rem] flex items-center justify-between gap-4">
                  <span className="text-xs text-[#7B8294]">
                    {calcError ? (
                      <span className="text-[#FF5A52] font-medium">{calcError}</span>
                    ) : (
                      'Live Evaluation'
                    )}
                  </span>
                  <span className="font-mono text-3xl sm:text-4xl font-bold text-white tabular-nums truncate">
                    {liveCalcResult || (expression.trim() ? '—' : '0')}
                  </span>
                </div>
              </div>

              {/* Scientific Shortcut Row */}
              <div className="grid grid-cols-5 gap-2.5">
                {[
                  {label: 'π', value: 'π'},
                  {label: 'x²', value: '^2'},
                  {label: '^', value: '^'},
                  {label: '%', value: '%'},
                ].map((fn) => (
                  <button
                    key={fn.label}
                    type="button"
                    onClick={() => handleAppend(fn.value)}
                    className="min-h-[44px] rounded-xl bg-[#1A1D28] hover:bg-[#242836] active:scale-[0.97] text-sm font-semibold text-[#D6DBE6] transition-all cursor-pointer"
                  >
                    {fn.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleBackspace}
                  aria-label="Backspace"
                  className="min-h-[44px] rounded-xl bg-[#1A1D28] hover:bg-[#242836] active:scale-[0.97] text-[#D6DBE6] flex items-center justify-center transition-all cursor-pointer"
                >
                  <Delete className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Primary 4x5 Calculator Keypad */}
              <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
                {KEYPAD_ROWS.flat().map((key) => {
                  const styleByVariant =
                    key.variant === 'accent'
                      ? 'bg-[#E62017] hover:bg-[#CC1B13] text-white shadow-[0_8px_20px_-6px_rgba(230,32,23,0.6)]'
                      : key.variant === 'op'
                        ? 'bg-[#261618] hover:bg-[#351D20] text-[#FF6B63]'
                        : key.variant === 'muted'
                          ? 'bg-[#1A1D28] hover:bg-[#242836] text-[#C5CAD6]'
                          : 'bg-[#1F2330] hover:bg-[#292E3F] text-white';

                  return (
                    <button
                      key={key.label}
                      type="button"
                      onClick={() => {
                        if ('action' in key && key.action === 'clear') {
                          handleClear();
                        } else if ('action' in key && key.action === 'equals') {
                          handleEvaluate();
                        } else if ('value' in key) {
                          handleAppend(key.value);
                        }
                      }}
                      className={`min-h-[54px] sm:min-h-[58px] rounded-2xl text-lg sm:text-xl font-semibold transition-all active:scale-[0.97] cursor-pointer ${styleByVariant}`}
                    >
                      {key.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Desktop Side Panel: Quick Sigma & Recent Log */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-[#12141C] border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-base font-bold text-white">Recent Calculations</h2>
                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHistory([])}
                      className="text-xs font-medium text-[#8C93A3] hover:text-white transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {history.length === 0 ? (
                  <p className="text-sm text-[#7B8294] py-4">
                    Press <span className="text-white font-semibold">=</span> or save a summation to
                    keep your recent results here.
                  </p>
                ) : (
                  <div className="divide-y divide-white/5 max-h-[340px] overflow-y-auto">
                    {history.slice(0, 8).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleRecallHistory(item)}
                        className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] px-2 rounded-lg transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-xs text-[#9BA1B0] truncate">
                            {item.expression}
                          </p>
                          <p className="text-[11px] text-[#666C7A] tabular-nums mt-0.5">
                            {item.kind === 'sum' ? 'Summation' : 'Expression'} · {item.timestamp}
                          </p>
                        </div>
                        <span className="font-mono text-base font-bold text-white tabular-nums shrink-0">
                          {item.result}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'summation' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-7 bg-[#12141C] border border-white/10 rounded-3xl p-5 sm:p-7 space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
                    Sigma Summation (∑)
                  </h1>
                  <p className="text-sm text-[#9BA1B5] mt-1">
                    Evaluate series terms from index <span className="font-mono">i</span> up to{' '}
                    <span className="font-mono">n</span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveSummation}
                  disabled={!summationState.ok}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#E62017] hover:bg-[#CC1B13] disabled:opacity-50 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Save Result
                </button>
              </div>

              {/* Presets */}
              <div className="flex flex-wrap items-center gap-2">
                {SUMMATION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setSumStart(preset.start);
                      setSumEnd(preset.end);
                      setSumExpr(preset.expr);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1A1D28] hover:bg-[#252A3A] text-xs font-mono text-[#D6DBE6] transition-colors cursor-pointer"
                  >
                    ∑ {preset.label}
                  </button>
                ))}
              </div>

              {/* Bounds + Formula Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="sum-start" className="text-xs font-medium text-[#9BA1B5]">
                    Start (i =)
                  </label>
                  <input
                    id="sum-start"
                    type="number"
                    value={sumStart}
                    onChange={(e) => setSumStart(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#090A0F] border border-white/10 font-mono text-base text-white tabular-nums focus:outline-none focus:border-[#E62017]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="sum-end" className="text-xs font-medium text-[#9BA1B5]">
                    End (n =)
                  </label>
                  <input
                    id="sum-end"
                    type="number"
                    value={sumEnd}
                    onChange={(e) => setSumEnd(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#090A0F] border border-white/10 font-mono text-base text-white tabular-nums focus:outline-none focus:border-[#E62017]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="sum-expr" className="text-xs font-medium text-[#9BA1B5]">
                    Term f(i)
                  </label>
                  <input
                    id="sum-expr"
                    type="text"
                    value={sumExpr}
                    onChange={(e) => setSumExpr(e.target.value)}
                    placeholder="i^2"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#090A0F] border border-white/10 font-mono text-base text-white focus:outline-none focus:border-[#E62017]"
                  />
                </div>
              </div>

              {/* Summation Output Card */}
              <div className="bg-[#090A0F] border border-white/10 rounded-2xl p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <span className="font-serif text-4xl text-[#E62017] leading-none" aria-hidden="true">
                    ∑
                  </span>
                  <div className="text-xs text-[#9BA1B5] font-mono tabular-nums">
                    <p>n = {sumEnd || '—'}</p>
                    <p>i = {sumStart || '—'}</p>
                  </div>
                </div>

                {summationState.ok ? (
                  <div className="text-right">
                    <p className="text-xs text-[#8C93A3] tabular-nums">
                      {summationState.data.count.toLocaleString()} terms
                    </p>
                    <p className="font-mono text-3xl font-bold text-white tabular-nums">
                      {formatMathNumber(summationState.data.total)}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm font-medium text-[#FF5A52] text-right">
                    {summationState.error}
                  </p>
                )}
              </div>
            </div>

            {/* Term Expansion Preview */}
            <div className="lg:col-span-5 bg-[#12141C] border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-white">Term Expansion</h2>
              {summationState.ok ? (
                <div className="divide-y divide-white/5">
                  {summationState.data.sampleTerms.map((term) => (
                    <div
                      key={term.index}
                      className="py-2.5 flex items-center justify-between text-sm font-mono tabular-nums"
                    >
                      <span className="text-[#9BA1B5]">i = {term.index}</span>
                      <span className="text-white font-semibold">
                        {formatMathNumber(term.value)}
                      </span>
                    </div>
                  ))}
                  {summationState.data.count > summationState.data.sampleTerms.length && (
                    <p className="pt-3 text-xs text-[#7B8294] tabular-nums">
                      Showing first {summationState.data.sampleTerms.length} of{' '}
                      {summationState.data.count.toLocaleString()} evaluated terms.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#7B8294]">
                  Enter valid integer bounds and a formula using <span className="font-mono">i</span>.
                </p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="bg-[#12141C] border border-white/10 rounded-3xl p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-display text-xl font-bold text-white">Calculation History</h1>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#1A1D28] hover:bg-[#252A3A] text-xs font-semibold text-[#D6DBE6] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear History</span>
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="text-sm text-[#7B8294] py-8 text-center">
                No saved calculations yet. Evaluate an expression or summation to see it here.
              </p>
            ) : (
              <div className="divide-y divide-white/5">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleRecallHistory(item)}
                    className="w-full py-3.5 px-3 rounded-xl hover:bg-white/[0.03] flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-sm text-[#C5CAD6] truncate">{item.expression}</p>
                      <p className="text-xs text-[#7B8294] tabular-nums mt-0.5">
                        {item.kind === 'sum' ? 'Summation' : 'Calculator'} · {item.timestamp}
                      </p>
                    </div>
                    <span className="font-mono text-lg font-bold text-white tabular-nums shrink-0">
                      {item.result}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0F1118]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-3 h-16"
      >
        {[
          {id: 'calculator' as const, label: 'Calculator', icon: Calculator},
          {id: 'summation' as const, label: 'Summation', icon: Sigma},
          {id: 'history' as const, label: 'History', icon: History},
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#E62017]' : 'text-[#8C93A3]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
