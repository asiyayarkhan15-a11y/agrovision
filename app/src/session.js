// Who is using the app: a Supabase account (email + password) or a guest kept only in memory.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import { isSupabaseConfigured } from "./supabaseConfig";

const SessionContext = createContext(null);

const toUser = (user) => ({
  uid: user.id,
  name: user.user_metadata?.full_name ?? null,
  email: user.email,
  isGuest: false,
});

function requireConfig() {
  if (!isSupabaseConfigured) {
    const e = new Error("Supabase config is missing");
    e.code = "app/not-configured";
    throw e;
  }
}

// Supabase returns errors instead of throwing them, so unwrap them here.
function check({ error }) {
  if (error) throw error;
}

// Supabase error code -> key in en.json / ur.json
export function authErrorKey(error) {
  switch (error?.code) {
    case "invalid_credentials":
      return "auth.errorWrongCredentials";
    case "user_already_exists":
    case "email_exists":
      return "auth.errorEmailInUse";
    case "email_address_invalid":
    case "validation_failed":
      return "auth.errorEmail";
    case "weak_password":
      return "auth.errorPassword";
    case "email_not_confirmed":
      return "auth.errorEmailNotConfirmed";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "auth.errorTooMany";
    case "app/not-configured":
      return "auth.errorNotConfigured";
    default:
      if (error?.message?.includes("Network request failed")) return "auth.errorNetwork";
      return "auth.errorGeneric";
  }
}

export function SessionProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [guest, setGuest] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setAccount(data.session ? toUser(data.session.user) : null);
      setInitializing(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setAccount(session ? toUser(session.user) : null);
      setInitializing(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      user: account ?? guest,
      initializing,
      async logIn(email, password) {
        requireConfig();
        check(await supabase.auth.signInWithPassword({ email, password }));
        setGuest(null);
      },
      // returns false when the project requires email confirmation: the account exists but cannot log in yet
      async signUp(name, email, password) {
        requireConfig();
        // full_name is stored on the account and shown on the Home screen
        const result = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } });
        check(result);
        setGuest(null);
        return Boolean(result.data.session);
      },
      async resetPassword(email) {
        requireConfig();
        check(await supabase.auth.resetPasswordForEmail(email));
      },
      continueAsGuest() {
        setGuest({ uid: null, name: null, email: null, isGuest: true });
      },
      async logOut() {
        setGuest(null);
        if (account) check(await supabase.auth.signOut());
      },
    }),
    [account, guest, initializing]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}
