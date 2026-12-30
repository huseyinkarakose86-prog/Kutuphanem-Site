/* Kütüphanem web client. Only the public publishable key belongs here. */
const KUTUPHANEM_SUPABASE_URL = 'https://itcmpmdmysozimrlcaym.supabase.co';
const KUTUPHANEM_SUPABASE_KEY = 'sb_publishable_ix5iUTh1D877PYt9v_CfxA_TTeT9cTb';
window.kutuphanemClient = window.supabase.createClient(KUTUPHANEM_SUPABASE_URL,KUTUPHANEM_SUPABASE_KEY,{auth:{flowType:'pkce',autoRefreshToken:true,persistSession:true,detectSessionInUrl:true}});
