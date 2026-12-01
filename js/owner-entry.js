(async function openOwnerDashboard() {
  "use strict";
  // Only an exact, reviewed document may execute on this origin.
  const release = "86ad87d7845ba741a1116fdf54a7ada2e6d757958601dd379184da967c8b8441";
  const status = document.getElementById("ownerStatus");
  const retry = document.getElementById("ownerRetry");
  retry.addEventListener("click", () => window.location.reload());

  function signIn(denied = false) {
    const destination = new URL("/login.html", window.location.origin);
    destination.search = window.location.search;
    destination.hash = window.location.hash;
    if (denied) destination.searchParams.set("error", "unauthorized");
    window.location.replace(destination);
  }

  try {
    if (window.location.pathname === "/owner-entry.html") {
      window.history.replaceState(null, "", "/admin.html" + location.search + location.hash);
    }
    const config = window.__APP_CONFIG__;
    if (!config || !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/i.test(config.supabaseUrl)) throw new Error("Configuration unavailable");
    const client = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
    const {data, error} = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) return signIn();
    const permission = await client.rpc("crm_is_admin");
    if (permission.error) throw permission.error;
    if (permission.data !== true) {
      await client.auth.signOut();
      return signIn(true);
    }

    const url = new URL("/rest/v1/owner_dashboard_releases", config.supabaseUrl);
    url.searchParams.set("select", "document");
    url.searchParams.set("digest", "eq." + release);
    const response = await fetch(url, {
      headers: { apikey: config.supabaseAnonKey, Authorization: "Bearer " + data.session.access_token },
      cache: "no-store", credentials: "omit", redirect: "error",
      signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) throw new Error("Release unavailable");
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length !== 1 || typeof rows[0].document !== "string") throw new Error("Release missing");
    const html = rows[0].document;
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(html));
    const actual = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
    if (actual !== release) throw new Error("Release could not be verified");
    window.ownerReleaseClient = client;
    document.open();
    document.write(html);
    document.close();
  } catch {
    status.textContent = "Your dashboard could not open. Please try again.";
    retry.hidden = false;
  }
})();
