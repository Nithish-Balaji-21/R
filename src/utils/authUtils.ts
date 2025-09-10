import { supabase } from "@/integrations/supabase/client";

export const clearAuthData = async () => {
  try {
    // Sign out from Supabase
    await supabase.auth.signOut();
    
    // Clear all localStorage items related to Supabase
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('sb-')) {
        keysToRemove.push(key);
      }
    }
    
    keysToRemove.forEach(key => localStorage.removeItem(key));
    
    console.log('Auth data cleared successfully');
  } catch (error) {
    console.error('Error clearing auth data:', error);
  }
};

export const handleAuthError = async (error: any) => {
  console.error('Auth error:', error);
  
  // Handle specific auth errors
  if (error?.message?.includes('Invalid Refresh Token') || 
      error?.message?.includes('Refresh Token Not Found')) {
    console.log('Clearing corrupted auth data');
    await clearAuthData();
    // Optionally redirect to login
    window.location.href = '/auth';
  }
};
