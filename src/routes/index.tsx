import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CollectionForm } from "@/components/CollectionForm";
import { CollectionsList } from "@/components/CollectionsList";
import { ExcelImport } from "@/components/ExcelImport";
import { Reports } from "@/components/Reports";
import { Dashboards } from "@/components/Dashboards";
import { ExcelReport } from "@/components/ExcelReport";
import { parseBISearch, useBIParam } from "@/lib/bi-search";
import { Settings } from "@/components/Settings";
import { SaidasTab } from "@/components/SaidasTab";
import { AnalyticsTab } from "@/components/AnalyticsTab";
import { fetchCollections, type Collection } from "@/lib/collections";
import { LogOut, ShieldCheck, Eye } from "lucide-react";
import { toast } from "sonner";
import { useRole } from "@/hooks/use-role";
import { useBIRealtime } from "@/hooks/use-bi-realtime";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/")({
  validateSearch: parseBISearch,
  component: Index,
  head: () => ({
    meta: [
      { title: "Central Meio Ambiente Bayer — Coletas, Saídas e Análises" },
      { name: "description", content: "Acompanhe coletas, manifestos de saída, compostagem, incineração e coprocessamento com análises e relatórios." },
      { property: "og:title", content: "Central Meio Ambiente Bayer — Coletas, Saídas e Análises" },
      { property: "og:description", content: "Coletas, saídas MTR e indicadores ambientais em uma única central." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function Index() {
  const navigate = useNavigate();
  const [mainTab,setMainTab] = useBIParam("tab","analises");
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [items, setItems] = useState<Collection[]>([]);
  const { isAdmin, loading: roleLoading } = useRole();
  useBIRealtime(authed);

  const reload = useCallback(async () => {
    try {
      setItems(await fetchCollections());
    } catch (e: any) {
      toast.error(e.message);
    }
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setAuthed(!!session);
      setEmail(session?.user?.email ?? null);
    });
    supabase.auth.getSession().then(({ data }) => {
      setAuthed(!!data.session);
      setEmail(data.session?.user?.email ?? null);
      setReady(true);
      if (data.session) reload();
      else navigate({ to: "/auth" });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate, reload]);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  if (!ready) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Carregando...</div>;
  if (!authed) return null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/icon-192.png"
              alt="Logo Meio Ambiente"
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-lg object-cover"
            />
            <div>
              <h1 className="font-semibold">Registro de Coletas</h1>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs text-muted-foreground break-all">{email}</p>
                {!roleLoading && (
                  <Badge variant={isAdmin ? "default" : "secondary"} className="text-[10px] gap-1">
                    {isAdmin ? <ShieldCheck className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {isAdmin ? "Admin" : "Visualizador"}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut className="w-4 h-4 mr-2" /> Sair
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <Tabs value={mainTab} onValueChange={setMainTab}>
          <TabsList className="mb-4 h-auto flex flex-wrap justify-start gap-1 w-full">
            <TabsTrigger value="analises">Central de análises</TabsTrigger>
            <TabsTrigger value="registros">Registros</TabsTrigger>
            <TabsTrigger value="saidas">Saídas</TabsTrigger>
            {isAdmin && <TabsTrigger value="importar">Importar Excel</TabsTrigger>}
            <TabsTrigger value="dashboards">Dashboards</TabsTrigger>
            <TabsTrigger value="relatorios">Relatórios</TabsTrigger>
            <TabsTrigger value="excel-report">Relatório Excel</TabsTrigger>
            {isAdmin && <TabsTrigger value="config">Configurações</TabsTrigger>}
          </TabsList>

          <TabsContent value="analises"><AnalyticsTab canEdit={isAdmin} /></TabsContent>
          <TabsContent value="saidas"><SaidasTab canEdit={isAdmin} /></TabsContent>

          <TabsContent value="registros" className="space-y-4">
            {isAdmin && <CollectionForm onCreated={reload} />}
            <CollectionsList items={items} onChange={reload} canDelete={isAdmin} />
          </TabsContent>


          {isAdmin && (
            <TabsContent value="importar">
              <ExcelImport onImported={reload} />
            </TabsContent>
          )}

          <TabsContent value="relatorios">
            <Reports items={items} />
          </TabsContent>

          <TabsContent value="dashboards">
            <Dashboards items={items} />
          </TabsContent>

          <TabsContent value="excel-report">
            <ExcelReport />
          </TabsContent>

          {isAdmin && (
            <TabsContent value="config">
              <Settings />
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  );
}
