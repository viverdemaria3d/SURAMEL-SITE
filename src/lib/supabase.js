import { createClient } from "@supabase/supabase-js";

/* Chaves vêm das variáveis de ambiente da Vercel (nunca do código, nunca
   da conversa): NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.
   Sem elas, o site público continua no ar e a Sala mostra aviso honesto. */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigurado = Boolean(url && anon);
export const supabase = supabaseConfigurado ? createClient(url, anon) : null;
