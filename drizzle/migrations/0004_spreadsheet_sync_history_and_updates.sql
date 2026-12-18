CREATE TABLE public.sincronizacoes_planilhas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tratamento text NOT NULL CHECK (tratamento IN ('incineracao','coprocessamento')),
  nome_arquivo text NOT NULL,
  origem text NOT NULL DEFAULT 'arquivo',
  inseridos integer NOT NULL DEFAULT 0,
  atualizados integer NOT NULL DEFAULT 0,
  ignorados integer NOT NULL DEFAULT 0,
  erros integer NOT NULL DEFAULT 0,
  usuario_id uuid NOT NULL,
  usuario_email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.sincronizacoes_planilhas TO authenticated;
GRANT ALL ON public.sincronizacoes_planilhas TO service_role;
ALTER TABLE public.sincronizacoes_planilhas ENABLE ROW LEVEL SECURITY;
CREATE POLICY role_read_sync_history ON public.sincronizacoes_planilhas FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'viewer')));
CREATE POLICY admin_insert_sync_history ON public.sincronizacoes_planilhas FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')) AND usuario_id=(select auth.uid()));
CREATE INDEX sincronizacoes_tratamento_data_idx ON public.sincronizacoes_planilhas(tratamento,created_at DESC);
CREATE INDEX sincronizacoes_usuario_idx ON public.sincronizacoes_planilhas(usuario_id);

CREATE FUNCTION public.import_destinacao(p_tratamento text,p_rows jsonb,p_substituir boolean,p_confirmacao boolean,p_nome_arquivo text,p_erros integer DEFAULT 0) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE
  r jsonb;
  registro_id uuid;
  inseridos integer:=0;
  atualizados integer:=0;
  ignorados integer:=0;
  affected integer;
  backup_id uuid;
  sync_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Somente administradores podem importar.'; END IF;
  IF p_tratamento NOT IN ('incineracao','coprocessamento') OR jsonb_typeof(p_rows)<>'array' OR jsonb_array_length(p_rows)=0 OR jsonb_array_length(p_rows)>5000 THEN RAISE EXCEPTION 'Importação inválida. Use de 1 a 5000 linhas.'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('destinacao-import'));
  IF p_substituir THEN
    IF p_tratamento<>'incineracao' OR NOT p_confirmacao THEN RAISE EXCEPTION 'Substituição exige confirmação da incineração.'; END IF;
    INSERT INTO public.destinacao_backups(tratamento,motivo,registros,pallets,user_id)
    SELECT p_tratamento,'Substituição autorizada',coalesce((SELECT jsonb_agg(to_jsonb(d)) FROM public.destinacao_registros d WHERE tratamento=p_tratamento AND NOT arquivado),'[]'::jsonb),coalesce((SELECT jsonb_agg(to_jsonb(p)) FROM public.incineracao_pallets p),'[]'::jsonb),auth.uid() RETURNING id INTO backup_id;
    UPDATE public.destinacao_registros SET arquivado=true WHERE tratamento=p_tratamento AND NOT arquivado;
  END IF;
  FOR r IN SELECT value FROM jsonb_array_elements(p_rows) LOOP
    registro_id:=nullif(r->>'id','')::uuid;
    IF registro_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.destinacao_registros d WHERE d.id=registro_id AND d.tratamento=p_tratamento) THEN
      UPDATE public.destinacao_registros SET
        data=nullif(r->>'data','')::date,
        fer=r->>'fer',mtr=r->>'mtr',residuo=r->>'residuo',descricao=r->>'descricao',destino=r->>'destino',
        peso_kg=(r->>'peso_kg')::numeric,unidades=nullif(r->>'unidades','')::numeric,
        situacao=coalesce(r->>'situacao','Salvo (não emitido)'),detalhes=coalesce(r->'detalhes','{}'::jsonb),
        origem=coalesce(r->>'origem','planilha'),arquivado=false
      WHERE id=registro_id AND tratamento=p_tratamento;
      atualizados:=atualizados+1;
    ELSE
      INSERT INTO public.destinacao_registros(id,tratamento,data,fer,mtr,residuo,descricao,destino,peso_kg,unidades,situacao,detalhes,origem,user_id,chave)
      VALUES(coalesce(registro_id,gen_random_uuid()),p_tratamento,nullif(r->>'data','')::date,r->>'fer',r->>'mtr',r->>'residuo',r->>'descricao',r->>'destino',(r->>'peso_kg')::numeric,nullif(r->>'unidades','')::numeric,coalesce(r->>'situacao','Salvo (não emitido)'),coalesce(r->'detalhes','{}'::jsonb),coalesce(r->>'origem','planilha'),auth.uid(),'')
      ON CONFLICT (tratamento,chave) WHERE NOT arquivado DO NOTHING;
      GET DIAGNOSTICS affected=ROW_COUNT;
      inseridos:=inseridos+affected;
      ignorados:=ignorados+1-affected;
    END IF;
  END LOOP;
  IF p_substituir AND inseridos+atualizados=0 THEN RAISE EXCEPTION 'Nenhum registro válido para substituir.'; END IF;
  IF p_substituir THEN
    INSERT INTO public.app_settings(key,value,updated_by) VALUES('incineracao_legacy_active','false'::jsonb,auth.uid()) ON CONFLICT(key) DO UPDATE SET value='false'::jsonb,updated_by=auth.uid(),updated_at=now();
  END IF;
  INSERT INTO public.sincronizacoes_planilhas(tratamento,nome_arquivo,origem,inseridos,atualizados,ignorados,erros,usuario_id,usuario_email)
  VALUES(p_tratamento,left(coalesce(nullif(p_nome_arquivo,''),'Planilha sem nome'),240),'arquivo',inseridos,atualizados,ignorados,greatest(coalesce(p_erros,0),0),auth.uid(),coalesce(auth.jwt()->>'email','')) RETURNING id INTO sync_id;
  RETURN jsonb_build_object('importados',inseridos,'atualizados',atualizados,'ignorados',ignorados,'backup_id',backup_id,'sincronizacao_id',sync_id);
END $$;
REVOKE ALL ON FUNCTION public.import_destinacao(text,jsonb,boolean,boolean,text,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.import_destinacao(text,jsonb,boolean,boolean,text,integer) TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='residuos_mtr') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.residuos_mtr;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='destinacao_registros') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.destinacao_registros;
  END IF;
END $$;
COMMENT ON TABLE public.sincronizacoes_planilhas IS 'Histórico de sincronizações por arquivo, usuário e destinação; não altera nem substitui os registros históricos.';