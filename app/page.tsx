"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";

const STORAGE_KEY = "drying-log-single-job-v1";
const uid = () => Math.random().toString(36).slice(2, 9);

// Calculate GPP (grains per pound) from temp F + RH
function calcGPP(tempF?: number, rh?: number): number | "" {
  if (tempF == null || rh == null || isNaN(tempF) || isNaN(rh)) return "";
  const tC = (tempF - 32) / 1.8; // °C
  const pws = 0.61078 * Math.exp((17.2694 * tC) / (tC + 237.3)); // kPa
  const vp = (rh / 100) * pws; // vapor pressure
  const P = 101.325; // kPa
  const mixingRatio = 0.62198 * (vp / (P - vp)); // kg/kg
  const lbWaterPerLbDryAir = mixingRatio * 2.20462;
  const grainsPerLb = lbWaterPerLbDryAir * 7000;
  return Math.round(grainsPerLb);
}
function toNumber(v: any): number | undefined {
  const n = Number(v);
  return isNaN(n) ? undefined : n;
}

interface JobInfo {
  insuredName?: string;
  claim?: string;
  dateOfLoss?: string;
  address?: string;
  technician?: string;
  source?: string;
  category?: string;
  klass?: string;
  notes?: string;
}
interface ReadingRow {
  id: string;
  date?: string;
  room?: string;
  dryStd?: number;
  moisture?: number;
  tempF?: number;
  rh?: number;
  airMovers?: number;
  dehus?: number;
  notes?: string;
}
interface JobState {
  info: JobInfo;
  readings: ReadingRow[];
}

export default function DryingLogApp() {
  // ----- Load from localStorage on first render
  const [state, setState] = useState<JobState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return {
      info: {},
      readings: [{ id: uid(), date: new Date().toISOString().slice(0, 10) }],
    };
  });

  // ----- Save to localStorage whenever state changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  const { info, readings } = state;

  // Helpers to update parts of state
  function setInfo(patch: Partial<JobInfo>) {
    setState((s) => ({ ...s, info: { ...s.info, ...patch } }));
  }
  function updateReading(idx: number, patch: Partial<ReadingRow>) {
    const next = [...readings];
    next[idx] = { ...next[idx], ...patch };
    setState((s) => ({ ...s, readings: next }));
  }
  function addRow() {
    setState((s) => ({
      ...s,
      readings: [...s.readings, { id: uid(), date: new Date().toISOString().slice(0, 10) }],
    }));
  }
  function removeRow(idx: number) {
    const next = readings.filter((_, i) => i !== idx);
    setState((s) => ({
      ...s,
      readings: next.length ? next : [{ id: uid(), date: new Date().toISOString().slice(0, 10) }],
    }));
  }

  // ----- Export / Import / Clear
  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `drying-log-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  function onImportJSON(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.readings || !Array.isArray(parsed.readings)) throw new Error("Invalid file");
        setState(parsed);
      } catch {
        alert("Import failed. Please select a JSON file previously exported from this app.");
      }
    };
    reader.readAsText(file);
    e.currentTarget.value = ""; // allow re-importing the same file
  }
  function clearAll() {
    if (!confirm("Clear all saved data for this job?")) return;
    const fresh: JobState = {
      info: {},
      readings: [{ id: uid(), date: new Date().toISOString().slice(0, 10) }],
    };
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {}
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      {/* Top actions */}
      <div className="flex flex-wrap gap-2 justify-between items-center">
        <h1 className="text-2xl font-semibold">Drying Log</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportJSON}>Export JSON</Button>
          <label className="inline-flex items-center gap-2 border rounded px-3 py-2 text-sm cursor-pointer">
            Import JSON
            <input type="file" accept="application/json" className="hidden" onChange={onImportJSON}/>
          </label>
          <Button variant="destructive" onClick={clearAll}>Clear</Button>
        </div>
      </div>

      <Tabs defaultValue="info" className="w-full">
        <TabsList>
          <TabsTrigger value="info">Job Info</TabsTrigger>
          <TabsTrigger value="readings">Daily Readings</TabsTrigger>
          <TabsTrigger value="reference">Reference</TabsTrigger>
        </TabsList>

        {/* Job Info */}
        <TabsContent value="info">
          <Card>
            <CardHeader><CardTitle>Job Information</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input placeholder="Insured Name" value={info.insuredName || ""} onChange={(e)=>setInfo({insuredName: e.target.value})}/>
              <Input placeholder="Claim #" value={info.claim || ""} onChange={(e)=>setInfo({claim: e.target.value})}/>
              <Input type="date" placeholder="Date of Loss" value={info.dateOfLoss || ""} onChange={(e)=>setInfo({dateOfLoss: e.target.value})}/>
              <Input placeholder="Address" value={info.address || ""} onChange={(e)=>setInfo({address: e.target.value})}/>
              <Input placeholder="Technician" value={info.technician || ""} onChange={(e)=>setInfo({technician: e.target.value})}/>
              <Input placeholder="Source of Loss" value={info.source || ""} onChange={(e)=>setInfo({source: e.target.value})}/>
              <Select value={info.category} onValueChange={(v)=>setInfo({category: v})}>
                <SelectTrigger><SelectValue placeholder="Category (1–3)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Category 1</SelectItem>
                  <SelectItem value="2">Category 2</SelectItem>
                  <SelectItem value="3">Category 3</SelectItem>
                </SelectContent>
              </Select>
              <Select value={info.klass} onValueChange={(v)=>setInfo({klass: v})}>
                <SelectTrigger><SelectValue placeholder="Class (1–4)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Class 1</SelectItem>
                  <SelectItem value="2">Class 2</SelectItem>
                  <SelectItem value="3">Class 3</SelectItem>
                  <SelectItem value="4">Class 4</SelectItem>
                </SelectContent>
              </Select>
              <Textarea placeholder="Notes" value={info.notes || ""} onChange={(e)=>setInfo({notes: e.target.value})} className="md:col-span-2"/>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Daily Readings */}
        <TabsContent value="readings">
          <Card>
            <CardHeader><CardTitle>Daily Readings</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="overflow-x-auto">
                <table className="w-full text-sm border">
                  <thead>
                    <tr className="text-left border-b">
                      <th className="p-2">Date</th>
                      <th className="p-2">Room/Material</th>
                      <th className="p-2">Dry Std</th>
                      <th className="p-2">Moisture</th>
                      <th className="p-2">Temp °F</th>
                      <th className="p-2">RH %</th>
                      <th className="p-2">GPP</th>
                      <th className="p-2">Air Movers</th>
                      <th className="p-2">Dehus</th>
                      <th className="p-2">Notes</th>
                      <th className="p-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {readings.map((r, idx) => {
                      const gpp = calcGPP(r.tempF, r.rh);
                      const meets =
                        r.dryStd != null && r.moisture != null
                          ? r.moisture <= r.dryStd
                          : undefined;
                      return (
                        <tr key={r.id} className={`border-b ${meets === false ? "bg-red-50" : ""}`}>
                          <td className="p-2"><Input type="date" value={r.date || ""} onChange={(e)=>updateReading(idx,{date: e.target.value})}/></td>
                          <td className="p-2"><Input value={r.room || ""} onChange={(e)=>updateReading(idx,{room: e.target.value})} placeholder="e.g., Living – Drywall"/></td>
                          <td className="p-2"><Input type="number" value={r.dryStd ?? ""} onChange={(e)=>updateReading(idx,{dryStd: toNumber(e.target.value)})}/></td>
                          <td className="p-2"><Input type="number" value={r.moisture ?? ""} onChange={(e)=>updateReading(idx,{moisture: toNumber(e.target.value)})}/></td>
                          <td className="p-2"><Input type="number" value={r.tempF ?? ""} onChange={(e)=>updateReading(idx,{tempF: toNumber(e.target.value)})}/></td>
                          <td className="p-2"><Input type="number" value={r.rh ?? ""} onChange={(e)=>updateReading(idx,{rh: toNumber(e.target.value)})}/></td>
                          <td className="p-2"><Badge>{gpp || ""}</Badge></td>
                          <td className="p-2"><Input type="number" value={r.airMovers ?? ""} onChange={(e)=>updateReading(idx,{airMovers: toNumber(e.target.value)})}/></td>
                          <td className="p-2"><Input type="number" value={r.dehus ?? ""} onChange={(e)=>updateReading(idx,{dehus: toNumber(e.target.value)})}/></td>
                          <td className="p-2"><Input value={r.notes || ""} onChange={(e)=>updateReading(idx,{notes: e.target.value})}/></td>
                          <td className="p-2">
                            <Button variant="ghost" size="sm" onClick={()=>removeRow(idx)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Button onClick={addRow}><Plus className="w-4 h-4 mr-1" /> Add Row</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reference */}
        <TabsContent value="reference">
          <Card>
            <CardHeader><CardTitle>Reference</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div>
                <h3 className="font-semibold">Water Loss Categories</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li><b>Category 1</b>: Clean water (supply lines, rainwater).</li>
                  <li><b>Category 2</b>: Gray water (appliances, urine-only toilet).</li>
                  <li><b>Category 3</b>: Black water (sewage, flood).</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mt-2">Water Loss Classes</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li><b>Class 1</b>: Small area, minimal absorption.</li>
                  <li><b>Class 2</b>: Entire room, carpet/pad wet, walls ≤ 2 ft.</li>
                  <li><b>Class 3</b>: Ceilings/walls saturated, often from above.</li>
                  <li><b>Class 4</b>: Hard/low-permeance materials (plaster, brick, concrete) saturated.</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mt-2">GPP Cheat Sheet</h3>
                <table className="border">
                  <thead><tr><th className="px-2 py-1 text-left">Temp °F</th><th className="px-2 py-1 text-left">RH %</th><th className="px-2 py-1 text-left">Approx GPP</th></tr></thead>
                  <tbody>
                    <tr><td className="px-2 py-1">70</td><td className="px-2 py-1">50</td><td className="px-2 py-1">58</td></tr>
                    <tr><td className="px-2 py-1">75</td><td className="px-2 py-1">50</td><td className="px-2 py-1">65</td></tr>
                    <tr><td className="px-2 py-1">85</td><td className="px-2 py-1">60</td><td className="px-2 py-1">105</td></tr>
                    <tr><td className="px-2 py-1">90</td><td className="px-2 py-1">70</td><td className="px-2 py-1">150</td></tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
