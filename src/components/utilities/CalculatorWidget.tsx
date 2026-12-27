import React, { useState } from 'react';
import { Delete } from 'lucide-react';
import { evaluateMath } from '../../geometry/mathExpression';

interface HistoryEntry {
  expr: string;
  result: string;
}

export const CalculatorWidget: React.FC = () => {
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('0');
  const [degrees, setDegrees] = useState(true);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [error, setError] = useState(false);

  const append = (token: string) => {
    setError(false);
    setExpr((prev) => prev + token);
  };

  const evaluate = () => {
    if (!expr.trim()) return;
    try {
      const val = evaluateMath(expr, {}, degrees);
      if (!Number.isFinite(val)) throw new Error('Math error');
      const formatted = Number.isInteger(val)
        ? String(val)
        : Number(val.toPrecision(10)).toString();
      setResult(formatted);
      setHistory((prev) => [{ expr, result: formatted }, ...prev].slice(0, 12));
      setError(false);
    } catch {
      setError(true);
      setResult('Check formula');
    }
  };

  const buttons = [
    ['sin(', 'cos(', 'tan(', 'π'],
    ['sqrt(', '(', ')', '^'],
    ['7', '8', '9', '÷'],
    ['4', '5', '6', '×'],
    ['1', '2', '3', '−'],
    ['0', '.', 'log(', '+'],
  ];

  return (
    <div className="flex flex-col gap-2">
      {/* Screen */}
      <div className="rounded-2xl border p-2.5 text-right" style={{ background: 'var(--cb-surface-muted)', borderColor: 'var(--cb-border)' }}>
        <div className="flex items-center justify-between text-[10px] font-bold opacity-60">
          <button
            type="button"
            onClick={() => setDegrees((d) => !d)}
            className="rounded px-1.5 py-0.5 hover:bg-black/10"
          >
            {degrees ? 'DEG' : 'RAD'}
          </button>
          <span className="truncate pl-2 font-mono">{expr || ' '}</span>
        </div>
        <div className={`mt-0.5 truncate text-2xl font-bold tabular-nums ${error ? 'text-rose-500' : ''}`}>
          {result}
        </div>
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-4 gap-1">
        {buttons.flat().map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => append(b)}
            className="cb-btn h-8 rounded-lg border text-xs font-bold"
            style={{ borderColor: 'var(--cb-border)' }}
          >
            {b === 'sqrt(' ? '√' : b === 'sin(' ? 'sin' : b === 'cos(' ? 'cos' : b === 'tan(' ? 'tan' : b === 'log(' ? 'log' : b}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setExpr('');
            setResult('0');
            setError(false);
          }}
          className="cb-btn h-8 rounded-lg border text-xs font-bold text-rose-500"
          style={{ borderColor: 'var(--cb-border)' }}
        >
          AC
        </button>
        <button
          type="button"
          onClick={() => setExpr((prev) => prev.slice(0, -1))}
          className="cb-btn flex h-8 items-center justify-center rounded-lg border"
          style={{ borderColor: 'var(--cb-border)' }}
          title="Backspace"
        >
          <Delete className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={evaluate}
          className="cb-btn-solid-accent col-span-2 h-8 rounded-lg text-sm font-bold"
        >
          =
        </button>
      </div>

      {/* Compact History Tape */}
      {history.length > 0 && (
        <div className="cb-scroll max-h-24 overflow-y-auto border-t pt-1.5" style={{ borderColor: 'var(--cb-border)' }}>
          <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase opacity-50">
            <span>Recent</span>
            <button type="button" onClick={() => setHistory([])} className="hover:opacity-100">
              Clear
            </button>
          </div>
          {history.map((h, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setExpr(h.expr);
                setResult(h.result);
              }}
              className="cb-btn flex w-full justify-between rounded-lg px-1.5 py-1 text-[11px]"
            >
              <span className="truncate font-mono opacity-65">{h.expr}</span>
              <span className="pl-2 font-bold tabular-nums">{h.result}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
