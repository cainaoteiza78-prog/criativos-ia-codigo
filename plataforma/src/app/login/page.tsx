"use client";
import { useState } from "react";
import { LayoutGrid } from "lucide-react";

export default function Login() {
  const [usuario, setUsuario] = useState(""); const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(""); const [indo, setIndo] = useState(false);
  async function entrar(e: React.FormEvent) {
    e.preventDefault(); setIndo(true); setErro("");
    const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ usuario, senha }) });
    if (r.ok) location.href = "/"; else { setErro((await r.json().catch(() => ({}))).erro ?? "Não deu certo"); setIndo(false); }
  }
  return (
    <div className="min-h-[80vh] grid place-items-center">
      <form onSubmit={entrar} className="w-full max-w-xs rounded-2xl border border-line bg-panel p-6 space-y-4">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-acc/20 border border-acc/40 grid place-items-center"><LayoutGrid size={16} className="text-acc2" /></div>
          <div className="text-sm font-semibold">Criativos Demo</div>
        </div>
        <label className="block text-xs text-mute">Usuário
          <input autoFocus value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username"
            className="mt-1 w-full rounded-lg bg-bg border border-line px-3 py-2 text-sm text-ink" /></label>
        <label className="block text-xs text-mute">Senha
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password"
            className="mt-1 w-full rounded-lg bg-bg border border-line px-3 py-2 text-sm text-ink" /></label>
        {erro && <p className="text-xs text-bad">{erro}</p>}
        <button disabled={indo} className="w-full rounded-lg bg-acc text-bg font-medium py-2 text-sm disabled:opacity-60">{indo ? "Entrando…" : "Entrar"}</button>
      </form>
    </div>
  );
}
