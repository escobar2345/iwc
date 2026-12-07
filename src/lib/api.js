import { supabaseConfigured } from './env.js'
import { createDemoApi } from './demo.js'
import { createSupabaseApi } from './supabaseApi.js'

export const api = supabaseConfigured() ? createSupabaseApi() : createDemoApi()
