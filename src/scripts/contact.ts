// Obrazac za upit: provjera u pregledniku, Cloudflare Turnstile (učitava se tek kad je obrazac blizu ekrana ili kad se u njega klikne)
// i slanje na POST /api/inquiry. Poslužitelj sve provjerava ponovno (ovo je samo ugodnije za kupca).
const form = document.getElementById('frm');

const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const FALLBACK = 'Javite nam se na info@mp-premium.com ili telefonom.';

interface ApiReply {
  ok: boolean;
  error?: string;
  field?: string;
}

if (form instanceof HTMLFormElement) {
  const siteKey = form.dataset['sitekey'] ?? '';
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
  const fields = $('frm-fields');
  const okBox = $('ok');
  const formErr = $('frm-err');
  const button = $<HTMLButtonElement>('send');
  const tsBox = $('ts');
  const buttonLabel = button?.textContent ?? 'Pošaljite upit';

  let token = '';
  let widgetId: string | undefined;
  let scriptState: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
  let sending = false;

  // Polje -> element s porukom i polje za unos
  const FIELD_MAP: Record<string, { err: string; input: string }> = {
    name: { err: 'nm-err', input: 'nm' },
    email: { err: 'ct-err', input: 'ct' },
    phone: { err: 'ct-err', input: 'ct' },
    contact: { err: 'ct-err', input: 'ct' },
    message: { err: 'msg-err', input: 'msg' },
    consent: { err: 'gdpr-err', input: 'gdpr' },
    turnstile: { err: 'ts-err', input: 'ts' },
    turnstile_token: { err: 'ts-err', input: 'ts' },
  };

  function clearErrors() {
    for (const el of form!.querySelectorAll<HTMLElement>('.ferr')) {
      el.hidden = true;
      el.textContent = '';
    }
    for (const el of form!.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
  }

  function showError(field: string | undefined, message: string): HTMLElement | null {
    const map = field ? FIELD_MAP[field] : undefined;
    const err = map ? $(map.err) : null;
    const input = map ? $(map.input) : null;
    if (err && input) {
      err.textContent = message;
      err.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      return input;
    }
    if (formErr) {
      formErr.textContent = message;
      formErr.hidden = false;
      return formErr;
    }
    return null;
  }

  // Poruka o pogrešci nestaje čim korisnik počne ispravljati polje.
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement) || !t.hasAttribute('aria-invalid')) return;
    t.removeAttribute('aria-invalid');
    const err = document.getElementById(`${t.id}-err`);
    if (err) err.hidden = true;
  });

  // --- Turnstile ---
  function renderWidget() {
    if (!window.turnstile || !tsBox || widgetId !== undefined) return;
    widgetId = window.turnstile.render(tsBox, {
      sitekey: siteKey,
      theme: 'dark',
      language: 'hr',
      callback: (t: string) => {
        token = t;
        const e = $('ts-err');
        if (e) e.hidden = true;
      },
      'expired-callback': () => {
        token = '';
      },
      'error-callback': () => {
        token = '';
      },
    });
  }

  function loadTurnstile() {
    if (scriptState !== 'idle') return;
    scriptState = 'loading';
    const s = document.createElement('script');
    s.src = TURNSTILE_SRC;
    s.async = true;
    s.onload = () => {
      scriptState = 'ready';
      renderWidget();
    };
    s.onerror = () => {
      scriptState = 'failed';
    };
    document.head.append(s);
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          loadTurnstile();
          io.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );
    io.observe(form);
  }
  form.addEventListener('focusin', loadTurnstile, { once: true });

  // --- Odabir stana iz 3D prikaza / tablice (window.ZB) ---
  const pick = $<HTMLSelectElement>('pick');
  const syncUnit = () => {
    const cur = window.ZB?.cur();
    if (pick && cur && [...pick.options].some((o) => o.value === cur)) pick.value = cur;
  };
  syncUnit();

  // --- Slanje ---
  function setSending(on: boolean) {
    sending = on;
    if (!button) return;
    button.disabled = on;
    button.setAttribute('aria-busy', String(on));
    button.textContent = on ? 'Šaljem…' : buttonLabel;
  }

  function resetWidget() {
    token = '';
    if (widgetId !== undefined) window.turnstile?.reset(widgetId);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    clearErrors();
    if (formErr) formErr.hidden = true;

    const fd = new FormData(form);
    const val = (k: string) => String(fd.get(k) ?? '').trim();
    const contact = val('contact');
    const isEmail = contact.includes('@');

    let firstBad: HTMLElement | null = null;
    const bad = (field: string, msg: string) => {
      const el = showError(field, msg);
      firstBad ??= el;
    };
    if (val('name').length < 2) bad('name', 'Upišite ime i prezime.');
    if (!contact) bad('contact', 'Upišite e-adresu ili telefonski broj.');
    else if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) bad('contact', 'Upišite ispravnu adresu e-pošte.');
    else if (!isEmail && !/^\+?[0-9 ()./-]{6,30}$/.test(contact)) bad('contact', 'Upišite ispravan telefonski broj.');
    if (!(fd.get('consent') === 'on')) bad('consent', 'Za slanje je potrebna privola za obradu podataka.');
    if (firstBad) {
      (firstBad as HTMLElement).focus();
      return;
    }

    // Turnstile: ako se još nije učitao, pokreni ga i zamoli korisnika da pokuša opet.
    if (!token) {
      loadTurnstile();
      const msg =
        scriptState === 'failed'
          ? `Provjera da niste robot se nije učitala. Osvježite stranicu ili nas kontaktirajte. ${FALLBACK}`
          : 'Potvrdite da niste robot (provjera iznad gumba), zatim ponovno pošaljite.';
      showError('turnstile', msg);
      tsBox?.scrollIntoView({ block: 'center' });
      return;
    }

    setSending(true);
    const payload = {
      name: val('name'),
      email: isEmail ? contact : '',
      phone: isEmail ? '' : contact,
      unit: val('unit'),
      preferred_time: val('time'),
      message: val('message'),
      wants_viewing_a: fd.get('viewA') === 'on',
      consent: true,
      lang: 'hr',
      website: val('website'),
      turnstile_token: token,
    };

    try {
      const res = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as ApiReply | null;
      if (res.ok && data?.ok) {
        if (fields) fields.hidden = true;
        if (okBox) {
          okBox.hidden = false;
          okBox.focus();
        }
        form.reset();
        token = '';
        return;
      }
      const field = data?.field && data.field !== 'form' ? data.field : undefined;
      const el = showError(field, data?.error ?? `Slanje nije uspjelo. ${FALLBACK}`);
      el?.focus();
      resetWidget();
    } catch {
      showError(undefined, `Slanje nije uspjelo (provjerite internetsku vezu). ${FALLBACK}`)?.focus();
      resetWidget();
    } finally {
      setSending(false);
    }
  });
}

export {};
