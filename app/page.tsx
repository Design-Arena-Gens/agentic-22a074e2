"use client";

import { useEffect, useMemo, useState } from "react";

// lightweight id generator
function simpleId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

type Entry = {
  id: string;
  plateNumber: string;
  yukBilan: number; // loaded weight
  yuksiz: number;   // empty weight
  sofVazin: number; // net weight (auto)
  date: string;     // ISO date
  price: number;    // 30000 | 40000
  checkNumber: string; // add-on check number
};

const STORAGE_KEY = "weighbridge_entries_v1";

export default function HomePage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [plateNumber, setPlateNumber] = useState("");
  const [yukBilan, setYukBilan] = useState<string>("");
  const [yuksiz, setYuksiz] = useState<string>("");
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [price, setPrice] = useState<number>(30000);
  const [checkNumber, setCheckNumber] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [alarmActive, setAlarmActive] = useState<boolean>(false);

  // Load from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setEntries(JSON.parse(raw));
    } catch {}
  }, []);

  // Persist
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {}
  }, [entries]);

  const sofVazin = useMemo(() => {
    const loaded = parseFloat(yukBilan || "0");
    const empty = parseFloat(yuksiz || "0");
    return loaded - empty;
  }, [yukBilan, yuksiz]);

  // Alarm: negative net weight
  useEffect(() => {
    const shouldAlarm = Number.isFinite(sofVazin) && sofVazin < 0;
    setAlarmActive(shouldAlarm);
    if (shouldAlarm) beep();
  }, [sofVazin]);

  function beep() {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(880, ctx.currentTime);
      o.connect(g);
      g.connect(ctx.destination);
      g.gain.setValueAtTime(0.001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02);
      o.start();
      o.stop(ctx.currentTime + 0.2);
    } catch {}
  }

  function resetForm() {
    setPlateNumber("");
    setYukBilan("");
    setYuksiz("");
    setDate(new Date().toISOString().slice(0, 10));
    setPrice(30000);
    setCheckNumber("");
    setEditingId(null);
  }

  function addOrUpdate() {
    const loaded = parseFloat(yukBilan || "0");
    const empty = parseFloat(yuksiz || "0");
    const net = loaded - empty;

    if (!plateNumber.trim() || !date) {
      setAlarmActive(true);
      beep();
      return;
    }

    const base: Entry = {
      id: editingId ?? simpleId(),
      plateNumber: plateNumber.trim(),
      yukBilan: Number.isFinite(loaded) ? loaded : 0,
      yuksiz: Number.isFinite(empty) ? empty : 0,
      sofVazin: Number.isFinite(net) ? net : 0,
      date,
      price,
      checkNumber: checkNumber.trim(),
    };

    setEntries((prev) => {
      if (editingId) {
        return prev.map((e) => (e.id === editingId ? base : e));
      }
      return [base, ...prev];
    });
    resetForm();
  }

  function startEdit(e: Entry) {
    setEditingId(e.id);
    setPlateNumber(e.plateNumber);
    setYukBilan(String(e.yukBilan));
    setYuksiz(String(e.yuksiz));
    setDate(e.date);
    setPrice(e.price);
    setCheckNumber(e.checkNumber);
  }

  function remove(id: string) {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  function reloadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      setEntries(raw ? JSON.parse(raw) : []);
    } catch {
      setEntries([]);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) =>
      [
        e.plateNumber,
        e.yukBilan.toString(),
        e.yuksiz.toString(),
        e.sofVazin.toString(),
        e.date,
        e.price.toString(),
        e.checkNumber,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [search, entries]);

  function highlight(text: string, q: string) {
    if (!q) return text;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark>{text.slice(idx, idx + q.length)}</mark>
        {text.slice(idx + q.length)}
      </>
    );
  }

  return (
    <div className="mx-auto max-w-7xl p-4 md:p-6 space-y-6">
      {/* Top bar */}
      <div className="table-card no-print flex flex-col md:flex-row items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-3">
          <span className="text-3xl">????</span>
          <h1 className="text-2xl font-extrabold tracking-wide">Desert Weighbridge</h1>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-80">
            <span className="absolute left-3 top-1/2 -translate-y-1/2">??</span>
            <input
              className="input pl-9"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            className={`button button-ghost ${alarmActive ? 'animate-blink text-red-400' : ''}`}
            title={alarmActive ? 'Active alarm' : 'Alarm idle'}
            onClick={() => setAlarmActive((s) => !s)}
          >
            ??
          </button>
          <button className="button button-ghost" onClick={() => window.print()}>??? Print</button>
          <button className="button button-ghost" onClick={reloadFromStorage}>?? Reload</button>
        </div>
      </div>

      {/* Form */}
      <div className="table-card p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label">Plate Number</label>
            <input className="input" value={plateNumber} onChange={(e) => setPlateNumber(e.target.value)} placeholder="e.g., 01 A 234 BC" />
          </div>
          <div>
            <label className="label">Yuk bilan (Kg)</label>
            <input className="input" type="number" inputMode="decimal" value={yukBilan} onChange={(e) => setYukBilan(e.target.value)} />
          </div>
          <div>
            <label className="label">Yuksiz (Kg)</label>
            <input className="input" type="number" inputMode="decimal" value={yuksiz} onChange={(e) => setYuksiz(e.target.value)} />
          </div>
          <div>
            <label className="label">Sof Vazin (Kg)</label>
            <input className="input" type="number" value={Number.isFinite(sofVazin) ? sofVazin : 0} readOnly />
          </div>
          <div>
            <label className="label">Sana (Date)</label>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label className="label">Price (Summa)</label>
            <div className="flex items-center gap-3 mt-2">
              <label className="flex items-center gap-2"><input type="radio" name="price" checked={price===30000} onChange={() => setPrice(30000)} /> 30,000</label>
              <label className="flex items-center gap-2"><input type="radio" name="price" checked={price===40000} onChange={() => setPrice(40000)} /> 40,000</label>
            </div>
          </div>
          <div>
            <label className="label">Check Number</label>
            <input className="input" value={checkNumber} onChange={(e) => setCheckNumber(e.target.value)} placeholder="#123456" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button className="button button-primary" onClick={addOrUpdate}>{editingId ? 'Save Changes' : 'Add'}</button>
          {editingId && (
            <button className="button button-ghost" onClick={resetForm}>Cancel Edit</button>
          )}
        </div>
        {sofVazin < 0 && (
          <div className="text-red-300 text-sm">Warning: Sof Vazin is negative. Check weights.</div>
        )}
      </div>

      {/* Table */}
      <div className="table-card overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead>
            <tr>
              <th>Plate_Number</th>
              <th>Yuk_bilan</th>
              <th>Sana (Date)</th>
              <th>Yuksiz</th>
              <th>Sof_Vazin</th>
              <th>Price</th>
              <th>Check #</th>
              <th className="no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => {
              const q = search;
              return (
                <tr key={e.id} className="border-t border-white/10">
                  <td className="font-semibold">{highlight(e.plateNumber, q)}</td>
                  <td>{highlight(e.yukBilan.toLocaleString(), q)}</td>
                  <td>{highlight(e.date, q)}</td>
                  <td>{highlight(e.yuksiz.toLocaleString(), q)}</td>
                  <td className={e.sofVazin < 0 ? 'text-red-400 font-semibold' : ''}>{highlight(e.sofVazin.toLocaleString(), q)}</td>
                  <td>{highlight(e.price.toLocaleString(), q)}</td>
                  <td>{highlight(e.checkNumber || '-', q)}</td>
                  <td className="no-print">
                    <div className="flex items-center gap-2">
                      <button className="button button-ghost" onClick={() => startEdit(e)}>?? Edit</button>
                      <button className="button button-danger" onClick={() => remove(e.id)}>??? Delete</button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center text-white/70 py-8">No entries found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="text-center text-white/60 text-xs pb-6 no-print">
        Background photo courtesy of Unsplash. All search matches shown in red.
      </div>
    </div>
  );
}
